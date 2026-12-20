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

function findMatchingRoot(items: readonly NavMenuItem[], activePath: string): { rootKey: string; leafKey: string } {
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
  hideSubWhenEmpty = true
): SlicedMenuState {
  const cap = LAYOUT_REGISTRY[mode];
  const { rootKey, leafKey } = findMatchingRoot(items, activePath);
  const activeRoot = items.find(i => i.key === rootKey);
  const activeChildren = activeRoot?.children ?? [];

  const topItems =
    cap.topNav === 'none'
      ? []
      : cap.topNav === 'first-level'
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
    sideItems = cap.menuSplit === 'none' ? [...items] : [...activeChildren];
  }

  const showSubSider =
    cap.sideNav !== 'none' && (cap.menuSplit === 'none' || !hideSubWhenEmpty || sideItems.length > 0);

  return {
    topItems,
    railItems,
    sideItems,
    activeRootKey: rootKey,
    activeLeafKey: leafKey,
    showSubSider
  };
}
