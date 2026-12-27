import type { RouteRecordRaw } from 'vue-router';
import { UNSUPPORTED_SHELL_ROUTE, ACCESS_DENIED_ROUTE_RECORD } from './paths';

export const screenRoute: RouteRecordRaw = {
    path: '/screen/command',
    name: 'screen-command',
    component: () => import('../../pages/screen/index.vue'),
    meta: {
      title: '态势指挥大屏',
      shell: 'screen',
      ai: {
        summary: '双模式大屏壳层，支持 scale 与 fluid-hud 切换及暗色弹层挂载'
      }
    }
  };

export const blankRoute: RouteRecordRaw = {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: () => import('../../pages/not-found/index.vue'),
    meta: {
      title: '页面未找到',
      shell: 'blank',
      hidden: true
    }
  };

export const unsupportedShellRoute: RouteRecordRaw = {
  ...UNSUPPORTED_SHELL_ROUTE,
  component: () => import('../../pages/unsupported-shell/index.vue'),
  meta: { title: '不支持的页面壳', shell: 'blank', hidden: true }
};

export const accessDeniedRoute: RouteRecordRaw = {
  ...ACCESS_DENIED_ROUTE_RECORD,
  component: () => import('../../pages/access-denied.vue'),
  meta: { title: '访问受限', shell: 'blank', hidden: true }
};
