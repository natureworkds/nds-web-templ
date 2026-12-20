import { defineRouter } from '#q-app';
import { createMemoryHistory, createRouter, createWebHashHistory, createWebHistory } from 'vue-router';
import { baseRoutes } from './modules/base';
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
  return router;
});
