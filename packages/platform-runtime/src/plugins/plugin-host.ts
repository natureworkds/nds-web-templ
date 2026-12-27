import { computed, markRaw, reactive, ref, toRaw, shallowReactive, type App, type Component } from 'vue';
import type { Pinia } from 'pinia';
import { isNavigationFailure, NavigationFailureType, type Router, type RouteLocationRaw, type RouteRecordRaw } from 'vue-router';
import type { AiContextProvider, NdsPlugin, NdsPluginContext, RemotePluginManifest, ShellType } from '@nds/plugin-sdk';
import { assertAuthorizationCurrent, capabilityAllowed, captureAuthorization, type AuthorizationProvider } from '../ai/authorization.js';
import { createActionDispatcher, type ActionDispatcher } from '../ai/action-dispatcher.js';
import { createBlockRegistry, type BlockRegistry } from '../ai/block-registry.js';
import { createContextHub, type ContextHub } from '../ai/context-hub.js';
import { assertAcyclicActiveGraph, resolvePluginOrder } from './dependency-graph.js';
import { runPluginPreflight } from './preflight.js';
import { assertAllowedRemoteOrigin, loadFederatedRemotePlugin, resolveRemoteManifestUrls, validateRemoteManifestMeta } from './remote-loader.js';
import { mountPluginStyles } from './style-loader.js';
import { extractPluginRouteInfo, registerVisiblePluginRoutes, visiblePluginRoutes } from './route-access.js';

interface ActivePluginInstance {
  pluginId: string;
  remotePrincipal?: string;
  instanceId: string;
  version: string;
  plugin: NdsPlugin;
  normalizedRoutes: RouteRecordRaw[];
  routeNames: string[];
  routePaths: string[];
  actionNames: string[];
  blockTypes: string[];
  slotNames: string[];
  removeRoutes: Array<() => void>;
  registeredRoutes: RouteRecordRaw[];
  routeAccessSignature: string;
  styleEls: HTMLLinkElement[];
  disposers: Array<() => void>;
  readShell: () => { current: 'admin' | 'screen' | 'blank'; themeMode: 'light' | 'dark' };
}

export interface PluginHostDeps {
  app: App;
  router: Router;
  pinia: Pinia;
  getShell?: () => ShellType;
  getFallbackRoute?: () => RouteLocationRaw;
  openAssistant?: (presetPrompt?: string) => void;
  getThemeMode?: () => 'light' | 'dark';
  getServiceClient?: (serviceName: string) => unknown;
  getPermissions?: () => readonly string[];
  getCurrentUserId?: () => string | undefined;
  getAuthorization?: AuthorizationProvider;
  /** Optional host-provided route admission. Undefined keeps standalone runtime behavior. */
  canRegisterRoute?: (routeName:string) => boolean;
  validateRouteDefinitions?: (pluginId:string,routes:readonly RouteRecordRaw[])=>void;
  allowedOrigins?: readonly string[];
  hostCapabilities?: readonly string[];
}

export interface InstallOptions {
  assetsBase?: string;
  styleEls?: HTMLLinkElement[];
  requiredCapabilities?: readonly string[];
  /** Internal admission check before committing an asynchronously fetched plugin. */
  admit?: ()=>void;
  remotePrincipal?: string;
}

export function createPluginHost(deps: PluginHostDeps) {
  const activeMap = reactive(new Map<string, ActivePluginInstance>());
  const slots = shallowReactive<Record<string, Component>>({});
  const degradedWarnings = ref<string[]>([]);
  const cleanupErrors = ref<string[]>([]);

  const routeNameOwners = new Map<string, string>();
  const routePathOwners = new Map<string, string>();
  const actionOwners = new Map<string, string>();
  const blockOwners = new Map<string, string>();
  const slotPluginOwners = new Map<string, string>();
  const slotInstanceOwners = new Map<string, string>();
  const listeners = new Map<string, Set<(payload: unknown) => void>>();

  const isInstanceActive = (ownerId: string, instanceId: string) =>
    activeMap.get(ownerId)?.instanceId === instanceId;

  const actions: ActionDispatcher = createActionDispatcher({
    isInstanceActive,
    getPermissions: deps.getPermissions,
    getCurrentUserId: deps.getCurrentUserId,
    getAuthorization:deps.getAuthorization
  });
  const blocks: BlockRegistry = createBlockRegistry(deps.getAuthorization);
  const contextHub: ContextHub = createContextHub(deps.getAuthorization);

  function getActiveVersionMap(): Map<string, string> {
    const map = new Map<string, string>();
    for (const [id, inst] of activeMap.entries()) map.set(id, inst.version);
    return map;
  }

  async function cleanupInstance(inst: ActivePluginInstance, preserveSamePluginOwnership: boolean) {
    for (let i = inst.disposers.length - 1; i >= 0; i -= 1) {
      try {
        inst.disposers[i]();
      } catch (err) {
        cleanupErrors.value.push(`dispose(${inst.pluginId}): ${(err as Error).message}`);
      }
    }
    actions.unregisterByInstance(inst.instanceId);
    blocks.unregisterByInstance(inst.instanceId);
    contextHub.unregisterByInstance(inst.instanceId);
    for (const act of inst.actionNames) {
      if (!actions.hasAction(act) && actionOwners.get(act) === inst.pluginId) actionOwners.delete(act);
    }
    for (const blk of inst.blockTypes) {
      if (!blocks.getBlock(blk) && blockOwners.get(blk) === inst.pluginId) blockOwners.delete(blk);
    }

    if (!preserveSamePluginOwnership) {
      for (const remove of inst.removeRoutes) remove();
      for (const name of inst.routeNames) if (routeNameOwners.get(name) === inst.pluginId) routeNameOwners.delete(name);
      for (const p of inst.routePaths) if (routePathOwners.get(p) === inst.pluginId) routePathOwners.delete(p);
    }
    for (const slotName of inst.slotNames) {
      if (slotInstanceOwners.get(slotName) === inst.instanceId) {
        delete slots[slotName];
        slotInstanceOwners.delete(slotName);
        if (slotPluginOwners.get(slotName) === inst.pluginId) slotPluginOwners.delete(slotName);
      }
    }
    for (const el of inst.styleEls) el.remove();
    if (inst.plugin.deactivate) {
      try {
        await inst.plugin.deactivate();
      } catch (err) {
        cleanupErrors.value.push(`deactivate(${inst.pluginId}): ${(err as Error).message}`);
      }
    }
  }

  /** Reconcile registered routes after a host Access epoch, retaining definition ownership. */
  function syncRouteAccess(){
    if(!deps.canRegisterRoute)return;
    for(const inst of activeMap.values()){
      const next=visiblePluginRoutes(toRaw(inst.normalizedRoutes),deps.canRegisterRoute);
      if(next.signature===inst.routeAccessSignature)continue;
      inst.removeRoutes.forEach(remove=>remove());
      inst.removeRoutes=[];
      inst.registeredRoutes=[];
      inst.routeAccessSignature='';
      try{
        inst.removeRoutes=registerVisiblePluginRoutes(deps.router,next.routes);
        inst.registeredRoutes=next.routes;
        inst.routeAccessSignature=next.signature;
      }catch{
        // A failed admission leaves no routes registered, never restores a denied prior view.
        cleanupErrors.value.push('route access reconciliation failed: '+inst.pluginId);
      }
    }
  }

  async function installPlugin(plugin: NdsPlugin, opts: InstallOptions = {}) {
    const styleEls = opts.styleEls ?? [];
    const { depCheck, normalizedRoutes } = (() => {
      try {
        opts.admit?.();
        assertAcyclicActiveGraph([plugin], [...activeMap.values()].map(instance => instance.plugin));
        const depCheck = resolvePluginOrder([plugin], getActiveVersionMap());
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
        deps.validateRouteDefinitions?.(plugin.id,normalizedRoutes);
        return { depCheck, normalizedRoutes };
      } catch (error) {
        styleEls.forEach(el => el.remove());
        throw error;
      }
    })();

    const instanceId = `${plugin.id}#${plugin.version}#${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const disposers: Array<() => void> = [];
    const stagedProviders: AiContextProvider[] = [...(plugin.contextProviders ?? [])];
    let staging=true,remoteContextValid=true;
    if(opts.remotePrincipal!==undefined)disposers.push(()=>{remoteContextValid=false;});
    function assertRemoteContext(){
      if(opts.remotePrincipal===undefined)return;
      if(!remoteContextValid||(!staging&&!isInstanceActive(plugin.id,instanceId)))throw new Error('Remote plugin instance is inactive');
      if(staging)opts.admit?.();
      const scope=deps.getAuthorization?.();
      const principal=scope?JSON.stringify([scope.userId,scope.tenantId??null]):null;
      if(principal!==opts.remotePrincipal||!capabilityAllowed(deps.getAuthorization,'plugin:load')||
        !capabilityAllowed(deps.getAuthorization,'plugin:load:'+plugin.id))throw new Error('Remote plugin authorization changed');
    }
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
        assertRemoteContext();
        if (!deps.getServiceClient) throw new Error(`No service client resolver configured for "${serviceName}"`);
        return deps.getServiceClient(serviceName) as never;
      },
      actions: {
        dispatch: (name, input) => {assertRemoteContext();return actions.dispatch(name, input, { caller: 'plugin' });},
        dispatchDynamic: (name, input, schema) => {assertRemoteContext();return actions.dispatchDynamic(name, input, schema, { caller: 'plugin' });}
      },
      events: {
        emit(event, payload) {
          assertRemoteContext();
          listeners.get(event)?.forEach(fn => fn(payload));
        },
        on(event, handler) {
          assertRemoteContext();
          const set = listeners.get(event) ?? new Set();
          set.add(handler);
          listeners.set(event, set);
          const off = () => set.delete(handler);
          disposers.push(off);
          return off;
        }
      },
      ai: {
        openAssistant: presetPrompt => {assertRemoteContext();deps.openAssistant?.(presetPrompt);},
        provideContext: provider => stagedProviders.push(provider)
      },
      onDispose(fn) {
        disposers.push(fn);
      }
    };

    try {
      if (plugin.install) await plugin.install(ctx);
      opts.admit?.();
    } catch (err) {
      for (let i = disposers.length - 1; i >= 0; i -= 1) {
        try { disposers[i](); } catch { /* ignore */ }
      }
      styleEls.forEach(el => el.remove());
      throw err;
    }

    // Reversible Atomic Commit: if ANY step (e.g. invalid route regex) throws, rollback new & restore prev
    const prev = activeMap.get(plugin.id);
    const commitRollback: Array<() => void> = [];
    const addedRemoveRoutes: Array<() => void> = [];

    try {
      if (prev) {
        prev.removeRoutes.forEach(rm => rm());
        prev.routeNames.forEach(n => routeNameOwners.delete(n));
        prev.routePaths.forEach(p => routePathOwners.delete(p));
        commitRollback.push(() => {
          prev.removeRoutes = registerVisiblePluginRoutes(deps.router,toRaw(prev.registeredRoutes));
          prev.routeNames.forEach(n => routeNameOwners.set(n, prev.pluginId));
          prev.routePaths.forEach(p => routePathOwners.set(p, prev.pluginId));
        });
      }

      const visible=visiblePluginRoutes(normalizedRoutes,deps.canRegisterRoute);
      for (const route of visible.routes) {
        const rm = deps.router.addRoute(route);
        addedRemoveRoutes.push(rm);
        commitRollback.push(rm);
      }
      const routeInfo=extractPluginRouteInfo(normalizedRoutes);
      const routeNames=routeInfo.flatMap(r=>r.name?[r.name]:[]);
      const routePaths=routeInfo.map(r=>r.path);
      routeNames.forEach(n => routeNameOwners.set(n, plugin.id));
      routePaths.forEach(p => routePathOwners.set(p, plugin.id));
      commitRollback.push(() => {
        routeNames.forEach(n => { if (routeNameOwners.get(n) === plugin.id) routeNameOwners.delete(n); });
        routePaths.forEach(p => { if (routePathOwners.get(p) === plugin.id) routePathOwners.delete(p); });
      });

      const actionNames: string[] = [];
      for (const spec of plugin.actions ?? []) {
        const prevOwner = actionOwners.get(spec.name);
        const undoAction = actions.registerAction(spec, plugin.id, instanceId, ctx);
        actionOwners.set(spec.name, plugin.id);
        actionNames.push(spec.name);
        commitRollback.push(() => {
          undoAction();
          if (prevOwner !== undefined) actionOwners.set(spec.name, prevOwner);
          else if (actionOwners.get(spec.name) === plugin.id) actionOwners.delete(spec.name);
        });
      }

      const blockTypes: string[] = [];
      for (const spec of plugin.aiBlocks ?? []) {
        const prevOwner = blockOwners.get(spec.type);
        const undoBlock = blocks.registerBlock(spec, plugin.id, instanceId);
        blockOwners.set(spec.type, plugin.id);
        blockTypes.push(spec.type);
        commitRollback.push(() => {
          undoBlock();
          if (prevOwner !== undefined) blockOwners.set(spec.type, prevOwner);
          else if (blockOwners.get(spec.type) === plugin.id) blockOwners.delete(spec.type);
        });
      }

      for (const provider of stagedProviders) {
        const undoProvider = contextHub.registerProvider(provider, plugin.id, instanceId, ctx);
        commitRollback.push(undoProvider);
      }

      const slotNames: string[] = [];
      for (const [slotName, comp] of Object.entries(plugin.slots ?? {})) {
        const prevSlotComp = slots[slotName];
        const prevSlotOwner = slotPluginOwners.get(slotName);
        const prevSlotInst = slotInstanceOwners.get(slotName);
        slots[slotName] = markRaw(comp);
        slotPluginOwners.set(slotName, plugin.id);
        slotInstanceOwners.set(slotName, instanceId);
        slotNames.push(slotName);
        commitRollback.push(() => {
          if (prevSlotComp !== undefined && prevSlotOwner && prevSlotInst) {
            slots[slotName] = prevSlotComp;
            slotPluginOwners.set(slotName, prevSlotOwner);
            slotInstanceOwners.set(slotName, prevSlotInst);
          } else {
            delete slots[slotName];
            slotPluginOwners.delete(slotName);
            slotInstanceOwners.delete(slotName);
          }
        });
      }

      const next: ActivePluginInstance = {
        pluginId: plugin.id,
        remotePrincipal:opts.remotePrincipal,
        instanceId,
        version: plugin.version,
        plugin,
        normalizedRoutes,
        routeNames,
        routePaths,
        actionNames,
        blockTypes,
        slotNames,
        removeRoutes: addedRemoveRoutes,
        registeredRoutes:visible.routes,
        routeAccessSignature:visible.signature,
        styleEls,
        disposers,
        readShell: () => ({ current: ctx.shell.current.value, themeMode: ctx.shell.themeMode.value })
      };
      staging=false;
      activeMap.set(plugin.id, next);
      degradedWarnings.value.push(...depCheck.degradedWarnings);

      // Post-commit cleanup of prev is strictly isolated: prev.deactivate() errors never roll back next
      if (prev) await cleanupInstance(prev, true);
      return { instance: next, degradedWarnings: depCheck.degradedWarnings };
    } catch (err) {
      for (let i = commitRollback.length - 1; i >= 0; i -= 1) {
        try { commitRollback[i](); } catch { /* ignore */ }
      }
      for (let i = disposers.length - 1; i >= 0; i -= 1) {
        try { disposers[i](); } catch { /* ignore */ }
      }
      styleEls.forEach(el => el.remove());
      throw err;
    }
  }

  async function installBatch(plugins: readonly NdsPlugin[]) {
    assertAcyclicActiveGraph(plugins, [...activeMap.values()].map(instance => instance.plugin));
    const { ordered, degradedWarnings: warnings } = resolvePluginOrder(plugins, getActiveVersionMap());
    const installed: ActivePluginInstance[] = [];
    for (const plugin of ordered) {
      const { instance } = await installPlugin(plugin);
      installed.push(instance);
    }
    return { installed, degradedWarnings: warnings };
  }

  async function loadRemoteManifest(manifestUrl: string) {
    const scope=captureAuthorization(deps.getAuthorization,undefined,()=>undefined,()=>[]);
    const admit=(id?:string)=>{
      assertAuthorizationCurrent(scope,deps.getAuthorization);
      if(!capabilityAllowed(deps.getAuthorization,'plugin:load')||
        (id&&!capabilityAllowed(deps.getAuthorization,'plugin:load:'+id)))throw new Error('Missing plugin load permission');
    };
    admit();
    const allowed = deps.allowedOrigins ?? [];
    const caps = deps.hostCapabilities ?? [];
    const location = assertAllowedRemoteOrigin(manifestUrl, allowed);
    const res = await fetch(location.href, { cache: 'no-store', redirect: 'error', signal:scope.session?.signal });
    if (!res.ok) throw new Error(`Failed to fetch manifest (${res.status}): ${manifestUrl}`);
    const manifest = resolveRemoteManifestUrls((await res.json()) as RemotePluginManifest, location.href);

    admit(manifest.id);
    // Pre-load admission gate BEFORE executing remote script or mounting CSS
    validateRemoteManifestMeta(manifest, allowed, caps);
    resolvePluginOrder([manifest], getActiveVersionMap());
    assertAcyclicActiveGraph([manifest], [...activeMap.values()].map(instance => instance.plugin));

    const tempId = `${manifest.id}#${manifest.version}#${Date.now()}`;
    const plugin = await loadFederatedRemotePlugin(manifest, allowed, caps,{signal:scope.session?.signal,check:()=>admit(manifest.id)});
    admit(manifest.id);
    const styleEls = await mountPluginStyles(manifest, tempId, allowed,scope.session?.signal);
    return installPlugin(
      {
        ...plugin,
        requires: plugin.requires ?? manifest.requires,
        optionalRequires: plugin.optionalRequires ?? manifest.optionalRequires
      },
      { assetsBase: manifest.assetsBase, styleEls, requiredCapabilities: manifest.requiredHostCapabilities,
        admit:()=>admit(manifest.id),
        remotePrincipal:scope.session&&!scope.session.allowUnclassified?JSON.stringify([scope.session.userId,scope.session.tenantId??null]):undefined }
    );
  }

  async function unloadInternal(pluginId: string, fallbackPath?: string): Promise<{ unloaded: boolean; reason?: string }> {
    const prev = activeMap.get(pluginId);
    if (!prev) return { unloaded: false, reason: 'not_found' };

    const currentRoute = deps.router.currentRoute.value;
    const currentName = currentRoute?.name ? String(currentRoute.name) : '';
    const isActiveOnPlugin =
      (currentName && prev.routeNames.includes(currentName)) ||
      prev.routePaths.some(p => currentRoute?.path === p || currentRoute?.path?.startsWith(`${p}/`));

    if (isActiveOnPlugin) {
      const target =
        fallbackPath ?? deps.getFallbackRoute?.() ?? '/';
      const navFailure = await deps.router.push(target);
      const afterRoute = deps.router.currentRoute.value;
      const afterName = afterRoute?.name ? String(afterRoute.name) : '';
      const stillOnPlugin =
        (afterName && prev.routeNames.includes(afterName)) ||
        prev.routePaths.some(p => afterRoute?.path === p || afterRoute?.path?.startsWith(`${p}/`));
      if (isNavigationFailure(navFailure, NavigationFailureType.aborted) || stillOnPlugin) {
        return { unloaded: false, reason: 'navigation_cancelled' };
      }
    }

    if(activeMap.get(pluginId)?.instanceId!==prev.instanceId)return {unloaded:false,reason:'instance_changed'};
    activeMap.delete(pluginId);
    await cleanupInstance(prev, false);
    return { unloaded: true };
  }

  async function unloadPlugin(pluginId:string,fallbackPath?:string){
    if(!capabilityAllowed(deps.getAuthorization,'plugin:unload:'+pluginId))
      return {unloaded:false,reason:'permission_denied'};
    return unloadInternal(pluginId,fallbackPath);
  }

  /** Session change or load-grant revocation removes managed remote instances immediately. */
  function reconcileRemoteAuthorization(){
    if(!deps.getAuthorization)return;
    const scope=deps.getAuthorization();
    const principal=scope?JSON.stringify([scope.userId,scope.tenantId??null]):null;
    const allowed=(code:string)=>!!scope&&!scope.signal?.aborted&&(scope.allowUnclassified||scope.permissions.includes(code));
    const revoked=[...activeMap].filter(([id,inst])=>inst.remotePrincipal!==undefined&&
      (inst.remotePrincipal!==principal||!allowed('plugin:load')||!allowed('plugin:load:'+id)));
    for(const [id,inst] of revoked){
      // Cleanup unregisters all capabilities synchronously before awaiting deactivate.
      void cleanupInstance(inst,false);
      activeMap.delete(id);
    }
  }

  async function disposeAll() {
    for (const id of [...activeMap.keys()]) await unloadInternal(id);
  }

  return {
    activeMap,
    slots,
    degradedWarnings,
    cleanupErrors,
    actions,
    blocks,
    contextHub,
    installPlugin,
    installBatch,
    syncRouteAccess,
    reconcileRemoteAuthorization,
    loadRemoteManifest,
    unloadPlugin,
    disposeAll
  };
}

export type PluginHost = ReturnType<typeof createPluginHost>;
