export const DEFAULT_HOME_ROUTE_NAME = 'dashboard-base';
export const DEFAULT_HOME_PATH = '/dashboard/base';
export const WORKBENCH_ROUTE_NAME = 'workspace-workbench';
export const ADMIN_BASE_ROUTES = [
  { path: DEFAULT_HOME_PATH, name: DEFAULT_HOME_ROUTE_NAME },
  { path: '/workspace/workbench', name: WORKBENCH_ROUTE_NAME },
  { path: '/workspace/detail/:id', name: 'workspace-detail' },
  { path: '/workspace/menu/level-3', name: 'workspace-level-3' },
  { path: '/workspace/menu/level-4', name: 'workspace-level-4' }
] as const;
