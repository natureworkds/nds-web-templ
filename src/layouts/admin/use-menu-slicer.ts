import { LAYOUT_REGISTRY, type AdminLayoutMode } from './layout-registry';

export interface NavMenuItem {
  key: string;
  label: string;
  path?: string;
  shortLabel?: string;
  children?: NavMenuItem[];
}

export interface SlicedMenuState {
  topItems: NavMenuItem[];
  railItems: NavMenuItem[];
  sideItems: NavMenuItem[];
  activeRootKey: string;
  activeLeafKey: string;
  showSubSider: boolean;
}

function findMatchingRoot(items: readonly NavMenuItem[], activePath: string, routeName?: string) {
  // Dynamic routes share a menu key across all parameter values.
  if (routeName) {
    for (const root of items) {
      if (root.children?.some(child => child.key === routeName)) {
        return { rootKey: root.key, leafKey: routeName };
      }
      if (root.path && root.key === routeName) return { rootKey: root.key, leafKey: routeName };
    }
  }
  for (const root of items) {
    if (root.path && (activePath === root.path || activePath.startsWith(`${root.path}/`))) {
      return { rootKey: root.key, leafKey: root.key };
    }
    for (const child of root.children ?? []) {
      if (child.path && (activePath === child.path || activePath.startsWith(`${child.path}/`))) {
        return { rootKey: root.key, leafKey: child.key };
      }
    }
  }
  const fallbackRoot = items[0];
  return {
    rootKey: fallbackRoot?.key ?? '',
    leafKey: fallbackRoot?.children?.[0]?.key ?? fallbackRoot?.key ?? ''
  };
}

/**
 * 纯函数菜单切片器：不依赖 TDesign，天然兼容热插拔动态路由增删（R14）。
 */
export function sliceMenuTree(
  items: readonly NavMenuItem[],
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
    effectiveTopNav === 'none'
      ? []
      : effectiveTopNav === 'first-level'
        ? items.map(i => ({ key: i.key, label: i.label, path: i.path ?? i.children?.[0]?.path }))
        : [...items];

  const railItems =
    cap.sideNav === 'dual-rail'
      ? items.map(i => ({
          key: i.key,
          label: i.label,
          shortLabel: i.shortLabel ?? i.label.slice(0, 2),
          path: i.path ?? i.children?.[0]?.path
        }))
      : [];

  let sideItems: NavMenuItem[] = [];
  if (cap.sideNav !== 'none') {
    sideItems = effectiveMenuSplit === 'none' ? [...items] : [...activeChildren];
  }

  const showSubSider =
    cap.sideNav !== 'none' && (effectiveMenuSplit === 'none' || !hideSubWhenEmpty || sideItems.length > 0);

  return {
    topItems,
    railItems,
    sideItems,
    activeRootKey: rootKey,
    activeLeafKey: leafKey,
    showSubSider
  };
}
