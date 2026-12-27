import type { ShellType } from '@nds/plugin-sdk';
import type { ProductKind } from './product';

/** Trusted local implementation IDs. Backends/plugins can select, never register components. */
const trusted = Object.freeze({ admin: 'admin', screen: 'screen', blank: 'blank', portal: 'blank' } as const);
export type LocalShellId = keyof typeof trusted;
export type ShellSelection =
  | { kind: 'render'; id: LocalShellId; capability: ShellType }
  | { kind: 'redirect'; routeName: 'screen-command' | 'dashboard-base' }
  | { kind: 'reject' };

export function selectShell(meta: { shell?: unknown; shellId?: unknown }, product: ProductKind): ShellSelection {
  const capability = meta.shell === undefined ? (product === 'screen' ? 'screen' : 'admin') : meta.shell;
  if (capability !== 'admin' && capability !== 'screen' && capability !== 'blank') return { kind: 'reject' };
  const id = meta.shellId === undefined ? capability : meta.shellId;
  if (typeof id !== 'string' || !Object.hasOwn(trusted, id) || trusted[id as LocalShellId] !== capability) return { kind: 'reject' };
  // Existing built-in cross-product routes maintain their published redirect behavior.
  if (product === 'screen' && id === 'admin') return { kind: 'redirect', routeName: 'screen-command' };
  if (product === 'admin' && id === 'screen') return { kind: 'redirect', routeName: 'dashboard-base' };
  // The Screen-only entry explicitly does not include the local portal implementation.
  if (product === 'screen' && id === 'portal') return { kind: 'reject' };
  return { kind: 'render', id: id as LocalShellId, capability };
}
