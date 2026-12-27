import { LAYOUT_REGISTRY, type AdminLayoutMode } from './layout.js';

export type NavTarget =
  | { readonly type: 'route'; readonly path: string }
  | { readonly type: 'iframe'; readonly resourceId: string }
  | { readonly type: 'external'; readonly linkId: string; readonly open: 'same-tab' | 'new-tab' };

interface NavMeta {
  readonly key: string;
  readonly label: string;
  readonly shortLabel?: string;
  readonly icon?: string;
}
export type NavLeaf = NavMeta & { readonly target: NavTarget; readonly children?: never };
export type NavGroup = NavMeta & { readonly children: readonly NavItem[]; readonly target?: never };
export type NavItem = NavLeaf | NavGroup;
export type NavTree = readonly NavItem[];

/** Derived UI projection may contain a non-navigable root for an empty group. */
export type NavViewItem = NavItem | (NavMeta & { readonly target?: never; readonly children?: never });
export interface NavigationView {
  readonly items: NavTree;
  readonly current: { readonly path: string; readonly routeName?: string; readonly title?: string };
  navigate(target: NavTarget): Promise<boolean>;
}

export interface SlicedMenuState {
  topItems: NavViewItem[];
  railItems: NavViewItem[];
  sideItems: NavViewItem[];
  activeRootKey: string;
  activeRootLabel: string;
  activeLeafKey: string;
  showSubSider: boolean;
}
export interface MenuEntry {
  key: string;
  target: NavTarget;
  label: string;
  parents: NavViewItem[];
}

const idPattern = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/;
const isId = (v: unknown): v is string => typeof v === 'string' && idPattern.test(v);
const isRoutePath = (v: unknown): v is string =>
  typeof v === 'string' && v.startsWith('/') && !v.startsWith('//') && !/[\\\x00-\x20\x7f]/.test(v);

/** Structural target validation only; trusted resource lookup/permission is the host's job. */
export function isNavTarget(value: unknown): value is NavTarget {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const v = value as Record<string, unknown>;
  const keys = Object.keys(v);
  if (v.type === 'route') return keys.length === 2 && isRoutePath(v.path);
  if (v.type === 'iframe') return keys.length === 2 && isId(v.resourceId);
  if (v.type === 'external') return keys.length === 3 && isId(v.linkId) && (v.open === 'same-tab' || v.open === 'new-tab');
  return false;
}
export function routeTargetPath(target?: NavTarget): string | undefined {
  return isNavTarget(target) && target.type === 'route' ? target.path : undefined;
}

export function menuEntries(items: readonly NavViewItem[], parents: NavViewItem[] = []): MenuEntry[] {
  return items.flatMap(item => {
    if (item.children?.length) return menuEntries(item.children, [...parents, item]);
    return isNavTarget(item.target) ? [{ key: item.key, target: item.target, label: item.label, parents }] : [];
  });
}

function findMatchingRoot(items: NavTree, activePath: string, routeName?: string) {
  const entries = menuEntries(items);
  const routes = entries.flatMap(entry => {
    const path = routeTargetPath(entry.target);
    return path ? [{ entry, path }] : [];
  });
  const match =
    entries.find(entry => entry.key === routeName) ??
    routes.find(route => route.path === activePath)?.entry ??
    routes.filter(route => activePath.startsWith(route.path + '/')).sort((a, b) => b.path.length - a.path.length)[0]?.entry ??
    entries[0];
  return {
    rootKey: match?.parents[0]?.key ?? match?.key ?? '',
    leafKey: match?.key ?? ''
  };
}

function projectRoot(item: NavItem, rail: boolean): NavViewItem {
  const meta = { key: item.key, label: item.label, icon: item.icon, ...(rail ? { shortLabel: item.shortLabel } : {}) };
  // Legacy group default entry stays a derived first navigable leaf, not a second source of truth.
  const target = menuEntries([item])[0]?.target;
  return target ? { ...meta, target } : meta;
}

/** Pure navigation slicing, shared by all six layouts; no router, UI framework or host imports. */
export function sliceMenuTree(
  items: NavTree,
  mode: AdminLayoutMode,
  activePath: string,
  hideSubWhenEmpty = true,
  splitMenu = true,
  routeName?: string
): SlicedMenuState {
  const cap = LAYOUT_REGISTRY[mode];
  const { rootKey, leafKey } = findMatchingRoot(items, activePath, routeName);
  const activeRoot = items.find(i => i.key === rootKey);
  const activeChildren = activeRoot?.children ?? [];
  const effectiveMenuSplit = cap.menuSplit === 'top-to-side' && !splitMenu ? 'none' : cap.menuSplit;
  const effectiveTopNav = cap.menuSplit === 'top-to-side' && !splitMenu ? 'none' : cap.topNav;
  const topItems =
    effectiveTopNav === 'none' ? [] :
      effectiveTopNav === 'first-level' ? items.map(i => projectRoot(i, false)) : [...items];
  const railItems = cap.sideNav === 'dual-rail' ? items.map(i => projectRoot(i, true)) : [];

  let sideItems: NavViewItem[] = [];
  if (cap.sideNav !== 'none') sideItems = effectiveMenuSplit === 'none' ? [...items] : [...activeChildren];
  const showSubSider =
    cap.sideNav !== 'none' && (effectiveMenuSplit === 'none' || !hideSubWhenEmpty || sideItems.length > 0);
  return { topItems, railItems, sideItems, activeRootKey: rootKey, activeRootLabel: activeRoot?.label ?? '', activeLeafKey: leafKey, showSubSider };
}
