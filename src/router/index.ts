import { defineRouter } from '#q-app';
import { createMemoryHistory, createRouter, createWebHashHistory, createWebHistory } from 'vue-router';
import { productKind } from '../config/product';
import { baseRoutes, DEFAULT_HOME_ROUTE_NAME } from './modules/base';
import { registerNdsRoutes } from './register';

export default defineRouter(() => {
  const createHistory = import.meta.env.SSR
    ? createMemoryHistory
    : import.meta.env.VITE_ROUTER_HISTORY_MODE === 'hash'
      ? createWebHashHistory
      : createWebHistory;

  const router = createRouter({
    history: createHistory(import.meta.env.BASE_URL),
    routes: []
  });

  registerNdsRoutes(router, baseRoutes);
  // Product capability is a build choice, not an authorization substitute.
  router.beforeEach(to => {
    if (productKind === 'screen' && (to.meta.shell === 'admin' || to.path === '/')) return { name: 'screen-command' };
    if (productKind === 'admin' && to.meta.shell === 'screen') return { name: DEFAULT_HOME_ROUTE_NAME };
    return true;
  });
  return router;
});
