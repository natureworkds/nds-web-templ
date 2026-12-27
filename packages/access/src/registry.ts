import type { RouteGrant, TrustedPageRegistry, TrustedTarget } from './contracts.js';
import { fail, grant, grantKey, id, list, record } from './validation.js';

/** Frontend registers only its own known route names and trusted resource IDs. */
export function createTrustedPageRegistry(entries: readonly TrustedTarget[]): TrustedPageRegistry {
  const targets = new Map<string, TrustedTarget>();
  const routes = new Map<string, string>();
  for (const entry of list(entries, 10000, 'registry')) {
    if (!entry || typeof entry !== 'object') fail('registry entry');
    let target: TrustedTarget;
    if (Object.getOwnPropertyDescriptor(entry, 'kind')?.value === 'page') {
      const v = record(entry, ['kind', 'pageKey', 'routeName'], ['pluginId']);
      const pageKey = id(v.pageKey, 'pageKey');
      const routeName = id(v.routeName, 'routeName');
      if (routes.has(routeName)) fail('duplicate routeName');
      routes.set(routeName, pageKey);
      target = Object.freeze({
        kind: 'page', pageKey, routeName,
        ...(Object.hasOwn(v, 'pluginId') ? { pluginId: id(v.pluginId, 'pluginId') } : {})
      });
    } else {
      const resource = grant(entry);
      if (resource.kind === 'page') fail('missing routeName');
      target = resource;
    }
    const key = grantKey(target);
    if (targets.has(key)) fail('duplicate registry target');
    targets.set(key, target);
  }
  return Object.freeze({
    resolve(value: RouteGrant) {
      try { return targets.get(grantKey(grant(value))); }
      catch { return undefined; }
    },
    pageKeyForRoute(routeName: string) { return routes.get(routeName); }
  });
}
