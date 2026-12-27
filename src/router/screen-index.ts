import { defineRouter } from '#q-app';
import { createMemoryHistory, createRouter, createWebHashHistory, createWebHistory, type RouteRecordRaw } from 'vue-router';
import { ADMIN_BASE_ROUTES, EMBEDDED_ROUTE } from './modules/paths';
import { screenRoute, blankRoute } from './modules/screen-routes';
import { registerNdsRoutes } from './register';

export default defineRouter(() => {
  const createHistory = import.meta.env.SSR ? createMemoryHistory
    : import.meta.env.VITE_ROUTER_HISTORY_MODE === 'hash' ? createWebHashHistory : createWebHistory;
  const router = createRouter({ history: createHistory(import.meta.env.BASE_URL), routes: [] });
  const redirects: RouteRecordRaw[] = [
    { path: '/', redirect: to => ({ name: 'screen-command', query: to.query, hash: to.hash }) },
    ...[...ADMIN_BASE_ROUTES, EMBEDDED_ROUTE].map(route => ({ ...route, redirect: { name: 'screen-command' } }))
  ];
  registerNdsRoutes(router, [...redirects, screenRoute, blankRoute]);
  // Plugins can register Admin routes; product capability remains distinct from permission.
  router.beforeEach(to => to.meta.shell === 'admin' ? { name: 'screen-command', query: to.query, hash: to.hash } : true);
  return router;
});
