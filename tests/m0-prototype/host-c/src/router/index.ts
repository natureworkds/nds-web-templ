import { defineRouter } from '#q-app';
import { createMemoryHistory, createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router';

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'host-home',
    component: () => import('../pages/HomePage.vue'),
    meta: { title: 'Host C M0 Workbench', shell: 'admin' }
  }
];

export default defineRouter(() => {
  const createHistory = process.env.SERVER ? createMemoryHistory : createWebHistory;
  return createRouter({
    history: createHistory(process.env.VUE_ROUTER_BASE),
    routes
  });
});
