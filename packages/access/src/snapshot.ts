import type { AccessSnapshot, MenuNode, TrustedPageRegistry } from './contracts.js';
import { code, fail, grant, grantKey, id, label, list, record } from './validation.js';

function unique(values: readonly string[], field: string): Set<string> {
  const keys = new Set(values);
  if (keys.size !== values.length) fail(field);
  return keys;
}

/** Validate untrusted JSON, reject conflicting or unknown grants, and detach all mutable input. */
export function normalizeAccessSnapshot(input: unknown, registry: TrustedPageRegistry): AccessSnapshot {
  const v = record(input, ['userId', 'permissions', 'menus', 'routeGrants', 'revision'], ['tenantId']);
  const permissions = list(v.permissions, 10000, 'permissions').map(code);
  unique(permissions, 'duplicate permission');
  const routeGrants = list(v.routeGrants, 10000, 'routeGrants').map(grant);
  const granted = unique(routeGrants.map(grantKey), 'duplicate grant');
  for (const g of routeGrants) if (!registry.resolve(g)) fail('unknown grant');

  let count = 0;
  const menuKeys = new Set<string>();
  function walk(nodes: unknown, depth: number): readonly MenuNode[] {
    if (depth > 32) fail('menu depth');
    return Object.freeze(list(nodes, 10000, 'menus').map((node): MenuNode => {
      if (++count > 10000 || !node || typeof node !== 'object') fail('menu node');
      const kind = Object.getOwnPropertyDescriptor(node, 'kind')?.value;
      if (kind !== 'group' && kind !== 'leaf') fail('menu kind');
      const n = record(node, ['kind', 'key', 'label', kind === 'group' ? 'children' : 'target'], ['icon']);
      const key = id(n.key, 'menu key');
      if (menuKeys.has(key)) fail('duplicate menu key');
      menuKeys.add(key);
      const meta = { key, label: label(n.label), ...(Object.hasOwn(n, 'icon') ? { icon: id(n.icon, 'icon') } : {}) };
      if (kind === 'group') return Object.freeze({ ...meta, kind, children: walk(n.children, depth + 1) });
      const target = grant(n.target);
      if (!granted.has(grantKey(target))) fail('menu target without grant');
      return Object.freeze({ ...meta, kind, target });
    }));
  }

  return Object.freeze({
    userId: id(v.userId, 'userId'),
    ...(Object.hasOwn(v, 'tenantId') ? { tenantId: id(v.tenantId, 'tenantId') } : {}),
    permissions: Object.freeze(permissions),
    routeGrants: Object.freeze(routeGrants),
    menus: walk(v.menus, 0),
    revision: id(v.revision, 'revision')
  });
}
