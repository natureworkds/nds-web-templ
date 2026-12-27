import { defineRouter } from '#q-app';
import { createMemoryHistory, createRouter, createWebHashHistory, createWebHistory } from 'vue-router';
import { productKind } from '../config/product';
import { baseRoutes } from './modules/base';
import { selectShell } from '../config/shell-selection';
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
    const decision = selectShell(to.meta, productKind);
    if (decision.kind === 'redirect') return { name: decision.routeName, query: to.query, hash: to.hash };
    if (decision.kind === 'reject') return { name: 'unsupported-shell' };
    return true;
  });
  return router;
});
