import type { RouteRecordRaw } from 'vue-router';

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
