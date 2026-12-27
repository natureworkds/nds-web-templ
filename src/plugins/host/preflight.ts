import type { Router, RouteRecordRaw } from 'vue-router';
import type { NdsPlugin } from '@nds/plugin-sdk';
import { RESERVED_HOST_ROUTE_PREFIX } from '../../router/modules/paths';

export interface ResourceOwnershipSnapshot {
  routeNameOwners: ReadonlyMap<string, string>;
  routePathOwners: ReadonlyMap<string, string>;
  actionOwners: ReadonlyMap<string, string>;
  blockOwners: ReadonlyMap<string, string>;
  slotOwners: ReadonlyMap<string, string>;
  hostCapabilities: readonly string[];
}

export function normalizePluginRoutes(routes: readonly RouteRecordRaw[], mountPrefix?: string): RouteRecordRaw[] {
  if (!mountPrefix) return [...routes];
  const prefix = `/${mountPrefix.replace(/^\/+|\/+$/g, '')}`;
  return routes.map(route => {
    const normalizedPath = route.path.startsWith('/')
      ? route.path
      : `${prefix}/${route.path.replace(/^\/+/, '')}`.replace(/\/+$/, '') || prefix;
    return { ...route, path: normalizedPath };
  });
}

function flattenRouteInfo(routes: readonly RouteRecordRaw[], parentPath = ''): Array<{ name?: string; path: string }> {
  const list: Array<{ name?: string; path: string }> = [];
  for (const r of routes) {
    const full = r.path.startsWith('/') ? r.path : `${parentPath.replace(/\/+$/, '')}/${r.path}`;
    for (const candidate of [full, ...(Array.isArray(r.alias) ? r.alias : r.alias ? [r.alias] : [])]) {
      const absolute = (candidate.startsWith('/') ? candidate : parentPath.replace(/\/+$/, '') + '/' + candidate).toLowerCase();
      if (absolute === RESERVED_HOST_ROUTE_PREFIX || absolute.startsWith(RESERVED_HOST_ROUTE_PREFIX + '/'))
        throw new Error('Plugin cannot register a reserved host navigation namespace');
    }
    list.push({ name: r.name ? String(r.name) : undefined, path: full });
    if (r.children?.length) list.push(...flattenRouteInfo(r.children, full));
  }
  return list;
}

/**
 * R08: 跨插件冲突预检。仅拒绝与其他 pluginId（或宿主静态资源）的冲突；
 * 允许同一 pluginId 的新版本进入 Shadow Staging。
 */
export function runPluginPreflight(
  plugin: NdsPlugin,
  router: Router,
  ownership: ResourceOwnershipSnapshot,
  requiredCapabilities: readonly string[] = []
): RouteRecordRaw[] {
  for (const cap of requiredCapabilities) {
    if (!ownership.hostCapabilities.includes(cap)) {
      throw new Error(`Missing required host capability: "${cap}"`);
    }
  }

  const normalizedRoutes = normalizePluginRoutes(plugin.routes ?? [], plugin.mountPrefix);
  const existingRouterRoutes = router.getRoutes();
  const staticNames = new Set(existingRouterRoutes.map(r => (r.name ? String(r.name) : '')).filter(Boolean));
  const staticPaths = new Set(existingRouterRoutes.map(r => r.path));
  const seenNames = new Set<string>();
  const seenPaths = new Set<string>();

  for (const item of flattenRouteInfo(normalizedRoutes)) {
    if (item.name) {
      if (seenNames.has(item.name)) throw new Error(`Duplicate route name inside plugin "${plugin.id}": "${item.name}"`);
      seenNames.add(item.name);
      const owner = ownership.routeNameOwners.get(item.name);
      if (owner && owner !== plugin.id) {
        throw new Error(`Route name conflict: "${item.name}" is already owned by "${owner}"`);
      }
      if (!owner && staticNames.has(item.name)) {
        throw new Error(`Route name conflict with host static route: "${item.name}"`);
      }
    }
    if (seenPaths.has(item.path)) throw new Error(`Duplicate route path inside plugin "${plugin.id}": "${item.path}"`);
    seenPaths.add(item.path);
    const pathOwner = ownership.routePathOwners.get(item.path);
    if (pathOwner && pathOwner !== plugin.id) {
      throw new Error(`Route path conflict: "${item.path}" is already owned by "${pathOwner}"`);
    }
    if (!pathOwner && staticPaths.has(item.path)) {
      throw new Error(`Route path conflict with host static route: "${item.path}"`);
    }
  }

  for (const spec of plugin.actions ?? []) {
    const owner = ownership.actionOwners.get(spec.name);
    if (owner && owner !== plugin.id) {
      throw new Error(`Action conflict: "${spec.name}" is already owned by "${owner}"`);
    }
  }

  for (const spec of plugin.aiBlocks ?? []) {
    const owner = ownership.blockOwners.get(spec.type);
    if (owner && owner !== plugin.id) {
      throw new Error(`AI block conflict: "${spec.type}" is already owned by "${owner}"`);
    }
  }

  for (const slotName of Object.keys(plugin.slots ?? {})) {
    const owner = ownership.slotOwners.get(slotName);
    if (owner && owner !== plugin.id) {
      throw new Error(`Slot conflict: "${slotName}" is already owned by "${owner}"`);
    }
  }

  return normalizedRoutes;
}
