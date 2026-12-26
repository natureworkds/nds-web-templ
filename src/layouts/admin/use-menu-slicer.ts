import { LAYOUT_REGISTRY, type AdminLayoutMode } from './layout-registry';

export interface NavMenuItem {
  key: string;
  label: string;
  path?: string;
  shortLabel?: string;
  icon?: string;
  children?: NavMenuItem[];
}

export interface SlicedMenuState {
  topItems: NavMenuItem[];
  railItems: NavMenuItem[];
  sideItems: NavMenuItem[];
  activeRootKey: string;
  activeRootLabel: string;
  activeLeafKey: string;
  showSubSider: boolean;
}

interface MenuEntry {
  key: string;
  path: string;
  label: string;
  parents: NavMenuItem[];
}

export function menuEntries(items: readonly NavMenuItem[], parents: NavMenuItem[] = []): MenuEntry[] {
  return items.flatMap(item => {
    if (item.children?.length) return menuEntries(item.children, [...parents, item]);
    return item.path ? [{ key: item.key, path: item.path, label: item.label, parents }] : [];
  });
}

function findMatchingRoot(items: readonly NavMenuItem[], activePath: string, routeName?: string) {
  const entries = menuEntries(items);
  const match =
    entries.find(entry => entry.key === routeName) ??
    entries.find(entry => entry.path === activePath) ??
    entries.filter(entry => activePath.startsWith(entry.path + '/')).sort((a, b) => b.path.length - a.path.length)[0] ??
    entries[0];
  return {
    rootKey: match?.parents[0]?.key ?? match?.key ?? '',
    leafKey: match?.key ?? ''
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
        ? items.map(i => ({ key: i.key, label: i.label, icon: i.icon, path: i.path ?? menuEntries([i])[0]?.path }))
        : [...items];

  const railItems =
    cap.sideNav === 'dual-rail'
      ? items.map(i => ({
          key: i.key,
          label: i.label,
          shortLabel: i.shortLabel,
          icon: i.icon,
          path: i.path ?? menuEntries([i])[0]?.path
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
    activeRootLabel: activeRoot?.label ?? '',
    activeLeafKey: leafKey,
    showSubSider
  };
}
