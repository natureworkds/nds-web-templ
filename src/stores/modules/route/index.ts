import { computed, nextTick, ref, shallowRef } from 'vue';
import { defineStore } from 'pinia';
import type { LastLevelRouteKey, RouteKey, RouteMap } from '@elegant-router/types';
import { router } from '@/router';
import { SetupStoreId } from '@/enum';
import { createStaticRoutes, getVueRoutes } from '@/router/routes';
import { getRouteName } from '@/router/elegant/transform';
import { useTabStore } from '../tab';
import {
  getBreadcrumbsByRoute,
  getCacheRouteNames,
  getGlobalMenusByRoutes,
  getSelectedMenuKeyPathByKey,
  isRouteExistByRouteName,
  sortRoutesByOrder,
  transformMenuToSearchMenus,
  updateLocaleOfGlobalMenus
} from './shared';

/** V1 仅消费静态路由，不包含用户、角色、远端菜单或登录判断。 */
export const useRouteStore = defineStore(SetupStoreId.Route, () => {
  const routeHome = ref<LastLevelRouteKey>('home');
  const isInitialized = ref(false);
  const menus = ref<App.Global.Menu[]>([]);
  const cacheRoutes = ref<RouteKey[]>([]);
  const excludeCacheRoutes = ref<RouteKey[]>([]);
  const routes = shallowRef<ReturnType<typeof createStaticRoutes>>([]);
  const removers: (() => void)[] = [];
  const searchMenus = computed(() => transformMenuToSearchMenus(menus.value));
  const breadcrumbs = computed(() => getBreadcrumbsByRoute(router.currentRoute.value, menus.value));

  async function initConstantRoute() {
    if (isInitialized.value) return;
    routes.value = sortRoutesByOrder(createStaticRoutes());
    const vueRoutes = getVueRoutes(routes.value);
    vueRoutes.forEach(route => removers.push(router.addRoute(route)));
    menus.value = getGlobalMenusByRoutes(routes.value);
    cacheRoutes.value = getCacheRouteNames(vueRoutes);
    isInitialized.value = true;
    useTabStore().initHomeTab();
  }

  async function resetRouteCache(key?: RouteKey) {
    excludeCacheRoutes.value = [key ?? (router.currentRoute.value.name as RouteKey)];
    await nextTick();
    excludeCacheRoutes.value = [];
  }

  async function resetStore() {
    removers.splice(0).forEach(remove => remove());
    isInitialized.value = false;
    await initConstantRoute();
  }

  function updateGlobalMenusByLocale() {
    menus.value = updateLocaleOfGlobalMenus(menus.value);
  }

  function getSelectedMenuKeyPath(key: string) {
    return getSelectedMenuKeyPathByKey(key, menus.value);
  }

  async function getIsRouteExist(routePath: RouteMap[RouteKey]) {
    const key = getRouteName(routePath);
    return Boolean(key && isRouteExistByRouteName(key, routes.value));
  }

  return {
    routeHome,
    isInitialized,
    menus,
    searchMenus,
    breadcrumbs,
    cacheRoutes,
    excludeCacheRoutes,
    initConstantRoute,
    resetRouteCache,
    resetStore,
    updateGlobalMenusByLocale,
    getSelectedMenuKeyPath,
    getIsRouteExist
  };
});
