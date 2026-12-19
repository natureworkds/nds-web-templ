import * as VueModule from 'vue';
import * as PiniaModule from 'pinia';
import * as VueRouterModule from 'vue-router';
import * as TDesignModule from 'tdesign-vue-next';
import {
  SDK_RUNTIME_IDENTITY,
  type AiActionSpec,
  type NdsPlugin,
  type NdsPluginContext,
  type RemotePluginManifest,
  type RequestClientLike,
  type SharedRuntimeSnapshot
} from '@nds/plugin-sdk';
import { getM0RuntimeConfig } from '../../config/runtime';
import { assertAllowedOrigin, loadFederatedPlugin } from './remote-loader';

interface ActiveInstance {
  pluginId: string;
  instanceId: string;
  version: string;
  plugin: NdsPlugin;
  styleEls: HTMLLinkElement[];
  removeRoutes: Array<() => void>;
  actionNames: string[];
  slotNames: string[];
  disposers: Array<() => void>;
}

export interface HostDeps {
  app: VueModule.App;
  router: VueRouterModule.Router;
  pinia: PiniaModule.Pinia;
}

export function createM0PluginHost(deps: HostDeps) {
  const activeMap = VueModule.reactive(new Map<string, ActiveInstance>());
  const slots = VueModule.shallowReactive<Record<string, VueModule.Component>>({});
  const slotOwners = new Map<string, string>();
  const actions = new Map<string, { spec: AiActionSpec; ownerId: string; instanceId: string; ctx: NdsPluginContext }>();
  const listeners = new Map<string, Set<(payload: unknown) => void>>();
  const logs = VueModule.ref<string[]>([]);
  const disposeCounts = VueModule.reactive<Record<string, number>>({});

  const log = (msg: string) => {
    logs.value.push(`[${new Date().toISOString()}] ${msg}`);
  };

  function createServiceClient(serviceName: string): RequestClientLike {
    const cfg = getM0RuntimeConfig();
    const origin = cfg.origins.find(o => o.tag === serviceName);
    if (!origin) throw new Error(`Unknown service origin: ${serviceName}`);
    return {
      async get<T = unknown>(path: string, init?: RequestInit): Promise<T> {
        const headers = new Headers(init?.headers);
        if (origin.authDomain === 'host-sso') {
          const token = sessionStorage.getItem('nds-m0-sso-token')?.trim();
          if (token) headers.set('Authorization', `Bearer ${token}`);
        }
        const url = new URL(path, origin.baseURL).toString();
        const res = await fetch(url, { ...init, headers });
        if (!res.ok) throw new Error(`HTTP ${res.status} on ${serviceName}${path}`);
        return (await res.json()) as T;
      }
    };
  }

  async function mountStyles(manifest: RemotePluginManifest, instanceId: string): Promise<HTMLLinkElement[]> {
    const cfg = getM0RuntimeConfig();
    const created: HTMLLinkElement[] = [];
    for (const href of manifest.styles ?? []) {
      assertAllowedOrigin(href, cfg.allowedPluginOrigins);
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = `${href}${href.includes('?') ? '&' : '?'}v=${encodeURIComponent(instanceId)}`;
      link.dataset.ndsPluginId = manifest.id;
      link.dataset.ndsInstanceId = instanceId;
      await new Promise<void>((resolve, reject) => {
        link.onload = () => resolve();
        link.onerror = () => reject(new Error(`Failed to load plugin style: ${href}`));
        document.head.appendChild(link);
      });
      created.push(link);
    }
    return created;
  }

  async function cleanupInstance(inst: ActiveInstance) {
    for (let i = inst.disposers.length - 1; i >= 0; i -= 1) {
      try {
        inst.disposers[i]();
      } catch {
        // isolate cleanup error
      }
    }
    if (inst.plugin.deactivate) {
      await inst.plugin.deactivate();
    }
    for (const remove of inst.removeRoutes) remove();
    for (const name of inst.actionNames) {
      const entry = actions.get(name);
      if (entry?.instanceId === inst.instanceId) actions.delete(name);
    }
    for (const slotName of inst.slotNames) {
      if (slotOwners.get(slotName) === inst.instanceId) {
        delete slots[slotName];
        slotOwners.delete(slotName);
      }
    }
    for (const el of inst.styleEls) el.remove();
    disposeCounts[inst.pluginId] = (disposeCounts[inst.pluginId] ?? 0) + 1;
    log(`disposed ${inst.pluginId}@${inst.version} (${inst.instanceId})`);
  }

  async function loadFromManifestUrl(manifestUrl: string) {
    const cfg = getM0RuntimeConfig();
    assertAllowedOrigin(manifestUrl, cfg.allowedPluginOrigins);
    const res = await fetch(manifestUrl, { cache: 'no-store' });
    if (!res.ok) throw new Error(`Failed to fetch manifest (${res.status}): ${manifestUrl}`);
    const manifest = (await res.json()) as RemotePluginManifest;

    // 1. Capability pre-check (R15)
    for (const cap of manifest.requiredHostCapabilities ?? []) {
      if (!cfg.hostCapabilities.includes(cap)) {
        throw new Error(`Missing required host capability: ${cap}`);
      }
    }
    if (!manifest.sdkRange.startsWith('^3.0.0')) {
      throw new Error(`Incompatible sdkRange: ${manifest.sdkRange}`);
    }

    const instanceId = `${manifest.id}#${manifest.version}#${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const rollbackStack: Array<() => void> = [];

    try {
      const plugin = await loadFederatedPlugin(manifest, cfg.allowedPluginOrigins, instanceId);
      const styleEls = await mountStyles(manifest, instanceId);
      rollbackStack.push(() => styleEls.forEach(el => el.remove()));

      const disposers: Array<() => void> = [];
      const ctx: NdsPluginContext = {
        instanceId,
        app: deps.app,
        pinia: deps.pinia,
        assetsBase: manifest.assetsBase,
        shell: {
          current: VueModule.computed(() => 'admin'),
          themeMode: VueModule.computed(() => 'light')
        },
        getRequestClient: createServiceClient,
        actions: {
          async dispatch(name, input) {
            const target = actions.get(name);
            if (!target) throw new Error(`Action not found: ${name}`);
            return target.spec.handler(input, target.ctx, {
              callId: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              caller: 'plugin',
              instanceId: target.instanceId
            });
          }
        },
        events: {
          emit(event, payload) {
            listeners.get(event)?.forEach(fn => fn(payload));
          },
          on(event, handler) {
            const set = listeners.get(event) ?? new Set();
            set.add(handler);
            listeners.set(event, set);
            const off = () => set.delete(handler);
            disposers.push(off);
            return off;
          }
        },
        onDispose(fn) {
          disposers.push(fn);
        }
      };

      const removeRoutes: Array<() => void> = [];
      for (const route of plugin.routes ?? []) {
        const remove = deps.router.addRoute(route);
        removeRoutes.push(remove);
        rollbackStack.push(remove);
      }

      const actionNames: string[] = [];
      for (const spec of plugin.actions ?? []) {
        const existing = actions.get(spec.name);
        if (existing && existing.ownerId !== plugin.id) {
          throw new Error(`Action conflict: ${spec.name} owned by ${existing.ownerId}`);
        }
        actions.set(spec.name, { spec, ownerId: plugin.id, instanceId, ctx });
        actionNames.push(spec.name);
        rollbackStack.push(() => {
          if (actions.get(spec.name)?.instanceId === instanceId) actions.delete(spec.name);
        });
      }

      if (plugin.install) await plugin.install(ctx);

      const slotNames: string[] = [];
      for (const [slotName, comp] of Object.entries(plugin.slots ?? {})) {
        slots[slotName] = VueModule.markRaw(comp);
        slotOwners.set(slotName, instanceId);
        slotNames.push(slotName);
      }

      const prev = activeMap.get(plugin.id);
      const next: ActiveInstance = {
        pluginId: plugin.id,
        instanceId,
        version: plugin.version,
        plugin,
        styleEls,
        removeRoutes,
        actionNames,
        slotNames,
        disposers
      };
      // Atomic pointer swap (R08)
      activeMap.set(plugin.id, next);
      log(`activated ${plugin.id}@${plugin.version} (${instanceId})`);

      if (prev) {
        await cleanupInstance(prev);
      }
      return next;
    } catch (err) {
      for (let i = rollbackStack.length - 1; i >= 0; i -= 1) {
        try {
          rollbackStack[i]();
        } catch {
          // ignore rollback error
        }
      }
      log(`rejected/rolled back ${manifest.id}: ${(err as Error).message}`);
      throw err;
    }
  }

  async function unloadPlugin(pluginId: string) {
    const prev = activeMap.get(pluginId);
    if (!prev) return;
    activeMap.delete(pluginId);
    await cleanupInstance(prev);
  }

  async function disposeAll() {
    for (const id of [...activeMap.keys()]) {
      await unloadPlugin(id);
    }
  }

  function verifySingleton(pluginId: string) {
    const inst = activeMap.get(pluginId);
    if (!inst?.plugin.inspectSharedRuntime) {
      return { ok: false, reason: 'No inspectSharedRuntime hook' };
    }
    const snap: SharedRuntimeSnapshot = inst.plugin.inspectSharedRuntime();
    const checks = {
      vue: snap.vueRef === VueModule.ref,
      pinia: snap.piniaCreate === PiniaModule.createPinia,
      vueRouter: snap.routerCreate === VueRouterModule.createRouter,
      tdesign: snap.tdesignButton === TDesignModule.Button,
      sdkIdentity: snap.sdkIdentity === SDK_RUNTIME_IDENTITY
    };
    return {
      ok: Object.values(checks).every(Boolean),
      pluginVersion: snap.pluginVersion,
      checks
    };
  }

  return {
    activeMap,
    slots,
    logs,
    disposeCounts,
    loadFromManifestUrl,
    unloadPlugin,
    disposeAll,
    verifySingleton,
    dispatchAction: (name: string, input: unknown) => {
      const target = actions.get(name);
      if (!target) return Promise.reject(new Error(`Action not found: ${name}`));
      return Promise.resolve(
        target.spec.handler(input, target.ctx, {
          callId: `host-${Date.now()}`,
          caller: 'user',
          instanceId: target.instanceId
        })
      );
    }
  };
}

export type M0PluginHost = ReturnType<typeof createM0PluginHost>;
