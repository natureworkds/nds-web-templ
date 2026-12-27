import { defineRouter } from '#q-app';
import { createMemoryHistory, createRouter, createWebHashHistory, createWebHistory, type RouteRecordRaw } from 'vue-router';
import { ADMIN_BASE_ROUTES, EMBEDDED_ROUTE, CUSTOM_PORTAL_ROUTE } from './modules/paths';
import { screenRoute, blankRoute, unsupportedShellRoute, accessDeniedRoute } from './modules/screen-routes';
import { selectShell } from '../config/shell-selection';
import { registerNdsRoutes } from './register';

export default defineRouter(() => {
  const createHistory = import.meta.env.SSR ? createMemoryHistory
    : import.meta.env.VITE_ROUTER_HISTORY_MODE === 'hash' ? createWebHashHistory : createWebHistory;
  const router = createRouter({ history: createHistory(import.meta.env.BASE_URL), routes: [] });
  const redirects: RouteRecordRaw[] = [
    { path: '/', redirect: to => ({ name: 'screen-command', query: to.query, hash: to.hash }) },
    ...[...ADMIN_BASE_ROUTES, EMBEDDED_ROUTE].map(route => ({ ...route, redirect: { name: 'screen-command' } }))
  ];
  registerNdsRoutes(router, [
    ...redirects,
    { ...CUSTOM_PORTAL_ROUTE, component: unsupportedShellRoute.component!, meta: { shell: 'blank', shellId: 'portal', hidden: true } },
    unsupportedShellRoute, accessDeniedRoute, screenRoute, blankRoute
  ]);
  // Plugins can register Admin routes; product capability remains distinct from permission.
  router.beforeEach(to => {
    const decision = selectShell(to.meta, 'screen');
    if (decision.kind === 'redirect') return { name: decision.routeName, query: to.query, hash: to.hash };
    if (decision.kind === 'reject') return { name: 'unsupported-shell' };
    return true;
  });
  return router;
});
