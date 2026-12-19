import type { Router, RouteRecordRaw } from 'vue-router';

function collectNamesAndPaths(routes: readonly RouteRecordRaw[], prefix = ''): Array<{ name?: string; path: string }> {
  const result: Array<{ name?: string; path: string }> = [];
  for (const route of routes) {
    const fullPath = route.path.startsWith('/') ? route.path : `${prefix.replace(/\/+$/, '')}/${route.path}`;
    result.push({ name: route.name ? String(route.name) : undefined, path: fullPath });
    if (route.children?.length) {
      result.push(...collectNamesAndPaths(route.children, fullPath));
    }
  }
  return result;
}

/**
 * 显式装配路由并校验重名 name 与冲突 path（放弃隐式路由生成）。
 */
export function registerNdsRoutes(router: Router, routes: readonly RouteRecordRaw[]): Array<() => void> {
  const existing = router.getRoutes();
  const existingNames = new Set(existing.map(r => (r.name ? String(r.name) : '')).filter(Boolean));
  const existingPaths = new Set(existing.map(r => r.path));
  const incomingNames = new Set<string>();
  const incomingPaths = new Set<string>();

  for (const item of collectNamesAndPaths(routes)) {
    if (item.name) {
      if (existingNames.has(item.name) || incomingNames.has(item.name)) {
        throw new Error(`Duplicate route name detected: "${item.name}"`);
      }
      incomingNames.add(item.name);
    }
    if (existingPaths.has(item.path) || incomingPaths.has(item.path)) {
      throw new Error(`Conflicting route path detected: "${item.path}"`);
    }
    incomingPaths.add(item.path);
  }

  return routes.map(route => router.addRoute(route));
}
