import { defineBoot } from '#q-app';
import { watch } from 'vue';
import { getActivePinia } from 'pinia';
import TDesign from 'tdesign-vue-next';
import '../styles/index.less';
import { setupCorePlugins } from '../plugins/core';
import { useAuthStore } from '../stores/auth';
import { useLayoutStore } from '../stores/layout';
import { getRuntimeConfig } from '../config/runtime';
import { isTabAuthorized } from '../router/access-navigation';
import { installFrameOriginPolicy } from '../router/host-navigation';

export default defineBoot(({ app, router }) => {
  setupCorePlugins();
  app.use(TDesign);
  if (typeof document !== 'undefined') installFrameOriginPolicy(getRuntimeConfig().navigationResources);

  const pinia = getActivePinia();
  if (pinia) {
    const authStore = useAuthStore(pinia);
    authStore.prepare(getRuntimeConfig().access);
    const layoutStore = useLayoutStore(pinia);
    // 挂载前同步应用初始主题，避免首屏明暗闪烁（FOUC）
    const stopHydration = watch(() => authStore.sessionRevision, () => layoutStore.hydrateForUser(authStore.profileUserId), { immediate: true, flush: 'sync' });
    const stopTabs=watch(()=>authStore.sessionIdentity,()=>{layoutStore.openTabs=[];},{flush:'sync'});
    const stopTabGrants=watch(()=>authStore.accessState,state=>{
      if(state.status!=='loading')
        layoutStore.openTabs=layoutStore.openTabs.filter(tab=>isTabAuthorized(tab,router,authStore.routeAllowed,authStore.resolve));
    },{flush:'post'});
    app.onUnmount(() => {
      stopHydration();stopTabs();stopTabGrants();
      layoutStore.$dispose();
      if (typeof window !== 'undefined') {
        const root = window as unknown as Record<string, unknown>;
        if (root.__NDS_LAYOUT_STORE__ === layoutStore) delete root.__NDS_LAYOUT_STORE__;
      }
    });
    if (typeof window !== 'undefined'&&authStore.mode==='demo') {
      (window as unknown as Record<string, unknown>).__NDS_LAYOUT_STORE__ = layoutStore;
    }
  }
});
