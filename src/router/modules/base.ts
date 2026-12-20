import type { RouteRecordRaw } from 'vue-router';

export const baseRoutes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'host-home',
    component: () => import('../../pages/home/index.vue'),
    meta: {
      title: '工作台',
      shell: 'admin',
      ai: {
        summary: 'NDS 3.0 宿主首页，展示请求运行时状态与插件扩展概览'
      }
    }
  },
  {
    path: '/workspace/detail/:id',
    name: 'workspace-detail',
    component: () => import('../../pages/workspace/detail.vue'),
    meta: {
      title: '深链接详情页',
      shell: 'admin',
      ai: {
        summary: '用于验证显式路由参数与直接刷新恢复的详情页'
      }
    }
  },
  {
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
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: () => import('../../pages/not-found/index.vue'),
    meta: {
      title: '页面未找到',
      shell: 'blank',
      hidden: true
    }
  }
];
