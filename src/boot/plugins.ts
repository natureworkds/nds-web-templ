import { defineBoot } from '#q-app';
import { getActivePinia } from 'pinia';
import { watch } from 'vue';
import { createHttp, getNdsRequest } from 'quasar-app-extension-nds-request-api';
import { getRuntimeConfig } from '../config/runtime';
import { createPluginHost } from '@nds/platform-runtime';
import { staticPlugins } from '../plugins/registry';
import { useAuthStore } from '../stores/auth';
import { useShellStateStore } from '../stores/shell';
import { aiDrawerMounted, aiDrawerOpen, openAiAssistant } from '../ai/entry';
import { createAccessCatalog } from '../router/access-catalog';
import { deniedLocation, resolvePage } from '../router/access-navigation';
import { productKind } from '../config/product';

/**
 * 通过 nds-request-api-ae 受管运行时创建逻辑服务客户端（R07），
 * 统一复用 AE 的同域 SSO 认证、独立域隔离、超时与错误模型。
 */
function createAeManagedServiceClient(serviceName: string) {
  const deployment = getRuntimeConfig();
  const origin = deployment.origins.find(o => o.tag === serviceName);
  if (!origin) throw new Error(`Unknown logical service origin: "${serviceName}"`);
  const authOption = origin.allowAnonymous ? { auth: 'none' as const } : {};
  return {
    origin,
    get<T = unknown>(path: string): Promise<T> {
      const normalized = path.startsWith('/') ? path : `/${path}`;
      const client = createHttp(getNdsRequest());
      return client.get<T>(normalized, { origin: serviceName, ...authOption });
    },
    post<T = unknown>(path: string, body?: unknown): Promise<T> {
      const normalized = path.startsWith('/') ? path : `/${path}`;
      const client = createHttp(getNdsRequest());
      return client.post<T>(normalized, { origin: serviceName, json: body, ...authOption });
    }
  };
}

export default defineBoot(async ({ app, router }) => {
  const cfg = getRuntimeConfig();
  const pinia = getActivePinia();
  if (!pinia) throw new Error('Pinia instance must be initialized before plugins boot');
  const authStore = useAuthStore(pinia);
  const shellState = useShellStateStore(pinia);
  const catalog=createAccessCatalog(router,cfg.navigationResources);
  app.provide('nds-access-catalog',catalog);

  const resolveActiveShell = (): 'admin' | 'screen' | 'blank' => {
    const shell = router.currentRoute.value?.meta?.shell;
    if (shell === 'screen') return 'screen';
    if (shell === 'blank') return 'blank';
    return 'admin';
  };

  const host = createPluginHost({
    app,
    router,
    pinia,
    allowedOrigins: cfg.allowedPluginOrigins,
    hostCapabilities: cfg.hostCapabilities,
    getServiceClient: createAeManagedServiceClient,
    getFallbackRoute: () => fallback(),
    canRegisterRoute: name=>!!resolvePage(name,catalog,authStore.resolve),
    validateRouteDefinitions:(pluginId,normalizedRoutes)=>catalog.validate([
      ...[...host.activeMap.values()].filter(i=>i.pluginId!==pluginId),{pluginId,normalizedRoutes}
    ]),
    openAssistant: openAiAssistant,
    getPermissions: () => authStore.permissions,
    getCurrentUserId: () => authStore.userId,
    getShell: resolveActiveShell,
    getThemeMode: () => (resolveActiveShell() === 'screen' ? 'dark' : shellState.themeMode)
  });
  function fallback(){
    const home=productKind==='screen'?'screen-command':'dashboard-base';
    return resolvePage(home,catalog,authStore.resolve)?{name:home}:deniedLocation;
  }
  app.provide('nds-plugin-host', host);
  // Synthetic debug surfaces are not application authorization interfaces.
  if(cfg.access.mode==='demo'){
    (window as unknown as Record<string, unknown>).__NDS_PLUGIN_HOST__ = host;
    (window as unknown as Record<string, unknown>).__NDS_AUTH_STORE__ = authStore;
  }

  const remoteOnly =
    typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('mode') === 'remote-only';

  if (!remoteOnly && staticPlugins.length > 0) {
    await host.installBatch(staticPlugins);
  }

  catalog.update([...host.activeMap.values()]);
  const authorizationGuard = (to: Parameters<typeof authStore.routeAllowed>[0]) =>
    authStore.routeAllowed(to)?true:deniedLocation;
  const removeGuard=router.beforeEach(authorizationGuard);
  const removeResolveGuard=router.beforeResolve(authorizationGuard);
  const stopState=watch(()=>authStore.accessState,(state,prior)=>{
    if(state.epoch!==prior.epoch)host.actions.revokeConfirmations();
    host.syncRouteAccess();
    if(state.status!=='ready'&&authStore.mode!=='demo')aiDrawerOpen.value=false;
    const current=router.currentRoute.value;
    if(state.status!=='loading'&&current.name!=null&&!authStore.routeAllowed(current))
      void router.replace(fallback()).catch(()=>{});
  },{flush:'sync'});
  await authStore.initialize(cfg.access,catalog,cfg.navigationResources);
  host.syncRouteAccess();
  const stopIdentity=watch(()=>authStore.sessionIdentity,()=>{aiDrawerOpen.value=false;aiDrawerMounted.value=false;},{flush:'sync'});
  const stopTopology=watch(
    ()=>[...host.activeMap.values()].map(i=>i.instanceId).join('|'),
    ()=>{
      catalog.update([...host.activeMap.values()]);
      void authStore.refresh();
    },{flush:'sync'}
  );
  const cleanup = () => {
    stopTopology();stopState();stopIdentity();removeGuard();removeResolveGuard();
    authStore.dispose();
    void host.disposeAll();
  };
  app.onUnmount(cleanup);
  if (import.meta.hot) import.meta.hot.dispose(cleanup);
});
