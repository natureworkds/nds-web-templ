import { RESERVED_HOST_ROUTE_PREFIX } from '@nds/platform-runtime/routing';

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

// Stable host-owned resource container; plugins cannot register this namespace.
export { RESERVED_HOST_ROUTE_PREFIX };
export const EMBEDDED_PATH_PREFIX = RESERVED_HOST_ROUTE_PREFIX + '/embedded';
export const EMBEDDED_ROUTE_NAME = 'nds-embedded-resource';
export const EMBEDDED_ROUTE = { path: EMBEDDED_PATH_PREFIX + '/:resourceId', name: EMBEDDED_ROUTE_NAME } as const;

export const CUSTOM_PORTAL_ROUTE = { path: RESERVED_HOST_ROUTE_PREFIX + '/custom/portal', name: 'local-portal-demo' } as const;
export const UNSUPPORTED_SHELL_ROUTE = { path: RESERVED_HOST_ROUTE_PREFIX + '/unsupported-shell', name: 'unsupported-shell' } as const;

export const ACCESS_DENIED_ROUTE_RECORD = { path: RESERVED_HOST_ROUTE_PREFIX + '/access-denied', name: 'nds-access-denied' } as const;
