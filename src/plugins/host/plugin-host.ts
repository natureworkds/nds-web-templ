import { computed, markRaw, reactive, ref, shallowReactive, type App, type Component } from 'vue';
import type { Pinia } from 'pinia';
import { isNavigationFailure, NavigationFailureType, type Router, type RouteRecordRaw } from 'vue-router';
import type { AiContextProvider, NdsPlugin, NdsPluginContext, RemotePluginManifest, ShellType } from '@nds/plugin-sdk';
import { createActionDispatcher } from '../../ai/action-dispatcher';
import { createBlockRegistry } from '../../ai/block-registry';
import { createContextHub } from '../../ai/context-hub';
import { openAiAssistant } from '../../ai/entry';
import { resolvePluginOrder } from './dependency-graph';
import { runPluginPreflight } from './preflight';
import { assertAllowedRemoteOrigin, loadFederatedRemotePlugin } from './remote-loader';

interface ActivePluginInstance {
  pluginId: string;
  instanceId: string;
  version: string;
  plugin: NdsPlugin;
  routeNames: string[];
  routePaths: string[];
  actionNames: string[];
  blockTypes: string[];
  slotNames: string[];
  removeRoutes: Array<() => void>;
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

export interface InstallOptions {
  assetsBase?: string;
  styleEls?: HTMLLinkElement[];
  requiredCapabilities?: readonly string[];
}

export function createPluginHost(deps: PluginHostDeps) {
  const activeMap = reactive(new Map<string, ActivePluginInstance>());
  const slots = shallowReactive<Record<string, Component>>({});
  const degradedWarnings = ref<string[]>([]);

  const routeNameOwners = new Map<string, string>();
  const routePathOwners = new Map<string, string>();
  const actionOwners = new Map<string, string>();
  const blockOwners = new Map<string, string>();
  const slotPluginOwners = new Map<string, string>();
  const slotInstanceOwners = new Map<string, string>();
  const listeners = new Map<string, Set<(payload: unknown) => void>>();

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

  async function cleanupInstance(inst: ActivePluginInstance, preserveSamePluginOwnership: boolean) {
    for (let i = inst.disposers.length - 1; i >= 0; i -= 1) {
      try {
        inst.disposers[i]();
      } catch {
        // isolate cleanup failure
      }
    }
    if (inst.plugin.deactivate) await inst.plugin.deactivate();
    actions.unregisterByInstance(inst.instanceId);
    blocks.unregisterByInstance(inst.instanceId);
    contextHub.unregisterByInstance(inst.instanceId);

    if (!preserveSamePluginOwnership) {
      for (const remove of inst.removeRoutes) remove();
      for (const name of inst.routeNames) if (routeNameOwners.get(name) === inst.pluginId) routeNameOwners.delete(name);
      for (const p of inst.routePaths) if (routePathOwners.get(p) === inst.pluginId) routePathOwners.delete(p);
      for (const act of inst.actionNames) if (actionOwners.get(act) === inst.pluginId) actionOwners.delete(act);
      for (const blk of inst.blockTypes) if (blockOwners.get(blk) === inst.pluginId) blockOwners.delete(blk);
    }
    for (const slotName of inst.slotNames) {
      if (slotInstanceOwners.get(slotName) === inst.instanceId) {
        delete slots[slotName];
        slotInstanceOwners.delete(slotName);
        if (slotPluginOwners.get(slotName) === inst.pluginId) slotPluginOwners.delete(slotName);
      }
    }
    for (const el of inst.styleEls) el.remove();
  }

  function extractRouteMeta(routes: readonly RouteRecordRaw[]) {
    const names: string[] = [];
    const paths: string[] = [];
    for (const r of routes) {
      if (r.name) names.push(String(r.name));
      paths.push(r.path);
    }
    return { names, paths };
  }

  async function installPlugin(plugin: NdsPlugin, opts: InstallOptions = {}) {
    // 1. Dependency & preflight checks (atomic reject before touching host state)
    const activeIds = new Set(activeMap.keys());
    const depCheck = resolvePluginOrder([plugin], activeIds);
    const normalizedRoutes = runPluginPreflight(
      plugin,
      deps.router,
      {
        routeNameOwners,
        routePathOwners,
        actionOwners,
        blockOwners,
        slotOwners: slotPluginOwners,
        hostCapabilities: deps.hostCapabilities ?? []
      },
      opts.requiredCapabilities
    );

    // 2. Shadow Staging: prepare candidate context & run plugin.install(ctx) without mutating active tables
    const instanceId = `${plugin.id}#${plugin.version}#${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const disposers: Array<() => void> = [];
    const stagedProviders: AiContextProvider[] = [...(plugin.contextProviders ?? [])];
    const styleEls = opts.styleEls ?? [];

    const ctx: NdsPluginContext = {
      instanceId,
      app: deps.app,
      pinia: deps.pinia,
      assetsBase: opts.assetsBase,
      shell: {
        current: computed(() => deps.getShell?.() ?? 'admin'),
        themeMode: computed(() => deps.getThemeMode?.() ?? 'light')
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
        provideContext: provider => stagedProviders.push(provider)
      },
      onDispose(fn) {
        disposers.push(fn);
      }
    };

    try {
      if (plugin.install) await plugin.install(ctx);
    } catch (err) {
      // R08/R12: LIFO rollback of candidate only; existing active instance remains untouched
      for (let i = disposers.length - 1; i >= 0; i -= 1) {
        try {
          disposers[i]();
        } catch {
          // ignore rollback error
        }
      }
      styleEls.forEach(el => el.remove());
      throw err;
    }

    // 3. Atomic Commit & pointer swap
    const prev = activeMap.get(plugin.id);
    if (prev) {
      for (const remove of prev.removeRoutes) remove();
      for (const n of prev.routeNames) if (routeNameOwners.get(n) === plugin.id) routeNameOwners.delete(n);
      for (const p of prev.routePaths) if (routePathOwners.get(p) === plugin.id) routePathOwners.delete(p);
    }

    const removeRoutes = normalizedRoutes.map(r => deps.router.addRoute(r));
    const { names: routeNames, paths: routePaths } = extractRouteMeta(normalizedRoutes);
    routeNames.forEach(n => routeNameOwners.set(n, plugin.id));
    routePaths.forEach(p => routePathOwners.set(p, plugin.id));

    const actionNames: string[] = [];
    for (const spec of plugin.actions ?? []) {
      actions.registerAction(spec, plugin.id, instanceId, ctx);
      actionOwners.set(spec.name, plugin.id);
      actionNames.push(spec.name);
    }

    const blockTypes: string[] = [];
    for (const spec of plugin.aiBlocks ?? []) {
      blocks.registerBlock(spec, plugin.id, instanceId);
      blockOwners.set(spec.type, plugin.id);
      blockTypes.push(spec.type);
    }

    for (const provider of stagedProviders) {
      contextHub.registerProvider(provider, plugin.id, instanceId, ctx);
    }

    const slotNames: string[] = [];
    for (const [slotName, comp] of Object.entries(plugin.slots ?? {})) {
      slots[slotName] = markRaw(comp);
      slotPluginOwners.set(slotName, plugin.id);
      slotInstanceOwners.set(slotName, instanceId);
      slotNames.push(slotName);
    }

    degradedWarnings.value.push(...depCheck.degradedWarnings);
    const next: ActivePluginInstance = {
      pluginId: plugin.id,
      instanceId,
      version: plugin.version,
      plugin,
      routeNames,
      routePaths,
      actionNames,
      blockTypes,
      slotNames,
      removeRoutes,
      styleEls,
      disposers
    };
    activeMap.set(plugin.id, next);

    // 4. Async cleanup of previous instance (double-key ownership protected)
    if (prev) await cleanupInstance(prev, true);
    return { instance: next, degradedWarnings: depCheck.degradedWarnings };
  }

  async function installBatch(plugins: readonly NdsPlugin[]) {
    const { ordered, degradedWarnings: warnings } = resolvePluginOrder(plugins, new Set(activeMap.keys()));
    const installed: ActivePluginInstance[] = [];
    for (const plugin of ordered) {
      const { instance } = await installPlugin(plugin);
      installed.push(instance);
    }
    return { installed, degradedWarnings: warnings };
  }

  async function loadRemoteManifest(manifestUrl: string) {
    const allowed = deps.allowedOrigins ?? [];
    assertAllowedRemoteOrigin(manifestUrl, allowed);
    const res = await fetch(manifestUrl, { cache: 'no-store' });
    if (!res.ok) throw new Error(`Failed to fetch manifest (${res.status}): ${manifestUrl}`);
    const manifest = (await res.json()) as RemotePluginManifest;
    const tempId = `${manifest.id}#${manifest.version}#${Date.now()}`;
    const plugin = await loadFederatedRemotePlugin(manifest, allowed, tempId);
    const styleEls = await mountStyles(manifest, tempId);
    try {
      return await installPlugin(
        {
          ...plugin,
          requires: plugin.requires ?? manifest.requires,
          optionalRequires: plugin.optionalRequires ?? manifest.optionalRequires
        },
        {
          assetsBase: manifest.assetsBase,
          styleEls,
          requiredCapabilities: manifest.requiredHostCapabilities
        }
      );
    } catch (err) {
      styleEls.forEach(el => el.remove());
      throw err;
    }
  }

  async function unloadPlugin(
    pluginId: string,
    fallbackPath = '/'
  ): Promise<{ unloaded: boolean; reason?: string }> {
    const prev = activeMap.get(pluginId);
    if (!prev) return { unloaded: false, reason: 'not_found' };

    // R18: 活跃页面卸载安全防护 — 先安全导航至兜底路由，若 beforeRouteLeave 取消则中止卸载
    const currentRoute = deps.router.currentRoute.value;
    const currentName = currentRoute?.name ? String(currentRoute.name) : '';
    const isActiveOnPlugin =
      (currentName && prev.routeNames.includes(currentName)) ||
      prev.routePaths.some(p => currentRoute?.path === p || currentRoute?.path?.startsWith(`${p}/`));

    if (isActiveOnPlugin) {
      const navFailure = await deps.router.push(fallbackPath);
      const afterRoute = deps.router.currentRoute.value;
      const afterName = afterRoute?.name ? String(afterRoute.name) : '';
      const stillOnPlugin =
        (afterName && prev.routeNames.includes(afterName)) ||
        prev.routePaths.some(p => afterRoute?.path === p || afterRoute?.path?.startsWith(`${p}/`));
      if (isNavigationFailure(navFailure, NavigationFailureType.aborted) || stillOnPlugin) {
        return { unloaded: false, reason: 'navigation_cancelled' };
      }
    }

    activeMap.delete(pluginId);
    await cleanupInstance(prev, false);
    return { unloaded: true };
  }

  async function disposeAll() {
    for (const id of [...activeMap.keys()]) await unloadPlugin(id);
  }

  return {
    activeMap,
    slots,
    degradedWarnings,
    actions,
    blocks,
    contextHub,
    installPlugin,
    installBatch,
    loadRemoteManifest,
    unloadPlugin,
    disposeAll
  };
}

export type PluginHost = ReturnType<typeof createPluginHost>;
