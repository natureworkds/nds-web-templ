import { computed, markRaw, reactive, ref, shallowReactive, type App, type Component } from 'vue';
import type { Pinia } from 'pinia';
import type { Router } from 'vue-router';
import type { NdsPlugin, NdsPluginContext, RemotePluginManifest, ShellType } from '@nds/plugin-sdk';
import { createActionDispatcher } from '../../ai/action-dispatcher';
import { createBlockRegistry } from '../../ai/block-registry';
import { createContextHub } from '../../ai/context-hub';
import { openAiAssistant } from '../../ai/entry';
import { registerNdsRoutes } from '../../router/register';
import { assertAllowedRemoteOrigin, loadFederatedRemotePlugin } from './remote-loader';

interface ActivePluginInstance {
  pluginId: string;
  instanceId: string;
  version: string;
  plugin: NdsPlugin;
  removeRoutes: Array<() => void>;
  slotNames: string[];
  styleEls: HTMLLinkElement[];
  disposers: Array<() => void>;
}

export interface PluginHostDeps {
  app: App;
  router: Router;
  pinia: Pinia;
  getShell?: () => ShellType;
  getThemeMode?: () => 'light' | 'dark';
  getServiceClient?: (serviceName: string) => unknown;
  allowedOrigins?: readonly string[];
  hostCapabilities?: readonly string[];
}

export function createPluginHost(deps: PluginHostDeps) {
  const activeMap = reactive(new Map<string, ActivePluginInstance>());
  const slots = shallowReactive<Record<string, Component>>({});
  const slotOwners = new Map<string, string>();
  const listeners = new Map<string, Set<(payload: unknown) => void>>();
  const currentShell = ref<ShellType>('admin');
  const currentTheme = ref<'light' | 'dark'>('light');

  const isInstanceActive = (ownerId: string, instanceId: string) =>
    activeMap.get(ownerId)?.instanceId === instanceId;

  const actions = createActionDispatcher({ isInstanceActive });
  const blocks = createBlockRegistry();
  const contextHub = createContextHub();

  async function mountStyles(manifest: RemotePluginManifest, instanceId: string): Promise<HTMLLinkElement[]> {
    const created: HTMLLinkElement[] = [];
    for (const href of manifest.styles ?? []) {
      assertAllowedRemoteOrigin(href, deps.allowedOrigins ?? []);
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

  async function cleanupInstance(inst: ActivePluginInstance) {
    for (let i = inst.disposers.length - 1; i >= 0; i -= 1) {
      try {
        inst.disposers[i]();
      } catch {
        // isolate cleanup error
      }
    }
    if (inst.plugin.deactivate) await inst.plugin.deactivate();
    for (const remove of inst.removeRoutes) remove();
    actions.unregisterByInstance(inst.instanceId);
    blocks.unregisterByInstance(inst.instanceId);
    contextHub.unregisterByInstance(inst.instanceId);
    for (const slotName of inst.slotNames) {
      if (slotOwners.get(slotName) === inst.instanceId) {
        delete slots[slotName];
        slotOwners.delete(slotName);
      }
    }
    for (const el of inst.styleEls) el.remove();
  }

  async function installPlugin(plugin: NdsPlugin, opts?: { assetsBase?: string; styleEls?: HTMLLinkElement[] }) {
    const instanceId = `${plugin.id}#${plugin.version}#${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const rollback: Array<() => void> = [];
    const disposers: Array<() => void> = [];
    const styleEls = opts?.styleEls ?? [];

    const ctx: NdsPluginContext = {
      instanceId,
      app: deps.app,
      pinia: deps.pinia,
      assetsBase: opts?.assetsBase,
      shell: {
        current: computed(() => (deps.getShell ? deps.getShell() : currentShell.value)),
        themeMode: computed(() => (deps.getThemeMode ? deps.getThemeMode() : currentTheme.value))
      },
      getRequestClient(serviceName: string) {
        if (!deps.getServiceClient) throw new Error(`No service client resolver configured for "${serviceName}"`);
        return deps.getServiceClient(serviceName) as never;
      },
      actions: {
        dispatch: (name, input) => actions.dispatch(name, input, { caller: 'plugin' }),
        dispatchDynamic: (name, input, schema) => actions.dispatchDynamic(name, input, schema, { caller: 'plugin' })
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
      ai: {
        openAssistant: openAiAssistant,
        provideContext: provider => contextHub.registerProvider(provider, plugin.id, instanceId, ctx)
      },
      onDispose(fn) {
        disposers.push(fn);
      }
    };

    try {
      const removeRoutes = plugin.routes?.length ? registerNdsRoutes(deps.router, plugin.routes) : [];
      rollback.push(() => removeRoutes.forEach(rm => rm()));

      for (const spec of plugin.actions ?? []) actions.registerAction(spec, plugin.id, instanceId, ctx);
      rollback.push(() => actions.unregisterByInstance(instanceId));

      for (const spec of plugin.aiBlocks ?? []) blocks.registerBlock(spec, plugin.id, instanceId);
      rollback.push(() => blocks.unregisterByInstance(instanceId));

      for (const provider of plugin.contextProviders ?? []) {
        contextHub.registerProvider(provider, plugin.id, instanceId, ctx);
      }
      rollback.push(() => contextHub.unregisterByInstance(instanceId));

      if (plugin.install) await plugin.install(ctx);

      const slotNames: string[] = [];
      for (const [slotName, comp] of Object.entries(plugin.slots ?? {})) {
        slots[slotName] = markRaw(comp);
        slotOwners.set(slotName, instanceId);
        slotNames.push(slotName);
      }

      const prev = activeMap.get(plugin.id);
      const next: ActivePluginInstance = {
        pluginId: plugin.id,
        instanceId,
        version: plugin.version,
        plugin,
        removeRoutes,
        slotNames,
        styleEls,
        disposers
      };
      activeMap.set(plugin.id, next);
      if (prev) await cleanupInstance(prev);
      return next;
    } catch (err) {
      for (let i = rollback.length - 1; i >= 0; i -= 1) rollback[i]();
      styleEls.forEach(el => el.remove());
      throw err;
    }
  }

  async function loadRemoteManifest(manifestUrl: string) {
    const allowed = deps.allowedOrigins ?? [];
    assertAllowedRemoteOrigin(manifestUrl, allowed);
    const res = await fetch(manifestUrl, { cache: 'no-store' });
    if (!res.ok) throw new Error(`Failed to fetch manifest (${res.status}): ${manifestUrl}`);
    const manifest = (await res.json()) as RemotePluginManifest;
    const caps = deps.hostCapabilities ?? [];
    for (const cap of manifest.requiredHostCapabilities ?? []) {
      if (!caps.includes(cap)) throw new Error(`Missing required host capability: ${cap}`);
    }
    const tempId = `${manifest.id}#${manifest.version}#${Date.now()}`;
    const plugin = await loadFederatedRemotePlugin(manifest, allowed, tempId);
    const styleEls = await mountStyles(manifest, tempId);
    return installPlugin(plugin, { assetsBase: manifest.assetsBase, styleEls });
  }

  async function unloadPlugin(pluginId: string) {
    const prev = activeMap.get(pluginId);
    if (!prev) return;
    activeMap.delete(pluginId);
    await cleanupInstance(prev);
  }

  async function disposeAll() {
    for (const id of [...activeMap.keys()]) await unloadPlugin(id);
  }

  return {
    activeMap,
    slots,
    actions,
    blocks,
    contextHub,
    installPlugin,
    loadRemoteManifest,
    unloadPlugin,
    disposeAll
  };
}

export type PluginHost = ReturnType<typeof createPluginHost>;
