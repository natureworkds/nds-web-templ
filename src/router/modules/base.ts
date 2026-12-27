import type { RouteRecordRaw } from 'vue-router';

import { ADMIN_BASE_ROUTES, DEFAULT_HOME_ROUTE_NAME, EMBEDDED_ROUTE, CUSTOM_PORTAL_ROUTE } from './paths';
import { screenRoute, blankRoute, unsupportedShellRoute, accessDeniedRoute } from './screen-routes';
export { DEFAULT_HOME_PATH, DEFAULT_HOME_ROUTE_NAME, WORKBENCH_ROUTE_NAME } from './paths';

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
    ...ADMIN_BASE_ROUTES[0],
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
    ...ADMIN_BASE_ROUTES[1],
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
    ...ADMIN_BASE_ROUTES[2],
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
    ...ADMIN_BASE_ROUTES[3],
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
    ...ADMIN_BASE_ROUTES[4],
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
    ...EMBEDDED_ROUTE,
    component: () => import('../../pages/embedded/index.vue'),
    meta: { title: '嵌入资源', shell: 'admin', hidden: true }
  },
  {
    ...CUSTOM_PORTAL_ROUTE,
    component: () => import('../../pages/custom-portal/index.vue'),
    meta: { title: '独立门户', shell: 'blank', shellId: 'portal', hidden: true }
  },
  unsupportedShellRoute,
  accessDeniedRoute,
  screenRoute,
  blankRoute
];
