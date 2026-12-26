import type { RouteRecordRaw } from 'vue-router';

export const DEFAULT_HOME_ROUTE_NAME = 'dashboard-base';
export const DEFAULT_HOME_PATH = '/dashboard/base';
export const WORKBENCH_ROUTE_NAME = 'workspace-workbench';

const multiLevel = { key: 'workspace-multi', label: '多级菜单', icon: 'folder' };
const thirdGroup = { key: 'workspace-third', label: '三级菜单', icon: 'layers' };

export const baseRoutes: RouteRecordRaw[] = [
  {
    path: '/',
    redirect: to => ({
      name: DEFAULT_HOME_ROUTE_NAME,
      query: to.query,
      hash: to.hash
    }),
    meta: {
      hidden: true
    }
  },
  {
    path: DEFAULT_HOME_PATH,
    name: DEFAULT_HOME_ROUTE_NAME,
    component: () => import('../../pages/dashboard/base/index.vue'),
    meta: {
      title: '概览仪表盘',
      icon: 'dashboard',
      group: 'dashboard',
      groupTitle: '仪表盘',
      shell: 'admin',
      ai: {
        summary: 'NDS 3.0 默认概览仪表盘，展示核心 KPI、趋势统计、订单排名与出入库概览'
      }
    }
  },
  {
    path: '/workspace/workbench',
    name: WORKBENCH_ROUTE_NAME,
    component: () => import('../../pages/home/index.vue'),
    meta: {
      title: '插件工作台',
      icon: 'work',
      group: 'workspace',
      groupTitle: '工作台',
      shell: 'admin',
      ai: {
        summary: 'NDS 3.0 宿主插件与热插拔工作台，展示请求运行时状态与插件扩展概览'
      }
    }
  },
  {
    path: '/workspace/detail/:id',
    name: 'workspace-detail',
    component: () => import('../../pages/workspace/detail.vue'),
    meta: {
      title: '深链接详情页',
      icon: 'file',
      group: 'workspace',
      groupTitle: '工作台',
      shell: 'admin',
      ai: {
        summary: '用于验证显式路由参数与直接刷新恢复的详情页'
      }
    }
  },
  {
    path: '/workspace/menu/level-3',
    name: 'workspace-level-3',
    component: () => import('../../pages/workspace/menu-demo.vue'),
    meta: {
      title: '三级页面',
      group: 'workspace',
      groupTitle: '工作台',
      menuGroups: [multiLevel],
      shell: 'admin',
      ai: { summary: '验证三级菜单导航与选中状态' }
    }
  },
  {
    path: '/workspace/menu/level-4',
    name: 'workspace-level-4',
    component: () => import('../../pages/workspace/menu-demo.vue'),
    meta: {
      title: '四级页面',
      group: 'workspace',
      groupTitle: '工作台',
      menuGroups: [multiLevel, thirdGroup],
      shell: 'admin',
      ai: { summary: '验证四级菜单导航与选中状态' }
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
