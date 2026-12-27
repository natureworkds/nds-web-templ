export type AdminLayoutMode =
  | 'side'
  | 'top'
  | 'mix'
  | 'dual-column'
  | 'mix-vertical'
  | 'mix-horizontal';

export interface LayoutCapabilities {
  readonly mode: AdminLayoutMode;
  readonly label: string;
  readonly headerScope: 'full-width' | 'content-only';
  readonly topNav: 'none' | 'full' | 'first-level';
  readonly sideNav: 'none' | 'single' | 'dual-rail';
  readonly menuSplit: 'none' | 'top-to-side' | 'rail-to-sub';
}

export const LAYOUT_REGISTRY: Record<AdminLayoutMode, LayoutCapabilities> = {
  side: {
    mode: 'side',
    label: '左侧菜单',
    headerScope: 'content-only',
    topNav: 'none',
    sideNav: 'single',
    menuSplit: 'none'
  },
  top: {
    mode: 'top',
    label: '顶部菜单',
    headerScope: 'full-width',
    topNav: 'full',
    sideNav: 'none',
    menuSplit: 'none'
  },
  mix: {
    mode: 'mix',
    label: '经典混合',
    headerScope: 'full-width',
    topNav: 'first-level',
    sideNav: 'single',
    menuSplit: 'top-to-side'
  },
  'dual-column': {
    mode: 'dual-column',
    label: '双列菜单',
    headerScope: 'content-only',
    topNav: 'none',
    sideNav: 'dual-rail',
    menuSplit: 'rail-to-sub'
  },
  'mix-vertical': {
    mode: 'mix-vertical',
    label: '混合垂直',
    headerScope: 'content-only',
    topNav: 'first-level',
    sideNav: 'single',
    menuSplit: 'top-to-side'
  },
  'mix-horizontal': {
    mode: 'mix-horizontal',
    label: '混合水平',
    headerScope: 'full-width',
    topNav: 'full',
    sideNav: 'dual-rail',
    menuSplit: 'rail-to-sub'
  }
};

export const ADMIN_LAYOUT_LIST: readonly LayoutCapabilities[] = Object.values(LAYOUT_REGISTRY);

/** Only layout preferences, not theme colors, profiles or runtime tab state. */
export interface LayoutSettings {
  showFooter: boolean;
  isSidebarCompact: boolean;
  showBreadcrumb: boolean;
  menuAutoCollapsed: boolean;
  isFooterAside: boolean;
  layout: AdminLayoutMode;
  splitMenu: boolean;
  showRailTitle: boolean;
  isSidebarFixed: boolean;
  isHeaderFixed: boolean;
  isUseTabsRouter: boolean;
  showHeader: boolean;
}
export const DEFAULT_LAYOUT_SETTINGS: Readonly<LayoutSettings> = {
  showFooter: true,
  isSidebarCompact: false,
  showBreadcrumb: false,
  menuAutoCollapsed: false,
  isFooterAside: false,
  layout: 'side',
  splitMenu: false,
  showRailTitle: false,
  isSidebarFixed: true,
  isHeaderFixed: true,
  isUseTabsRouter: false,
  showHeader: true
};

/** Pure sanitization of the layout fields within a shared host settings record. */
export function sanitizeLayoutSettings(raw: unknown): LayoutSettings {
  const src = raw && typeof raw === 'object' ? raw as Record<string, unknown> : {};
  const bool = (key: Exclude<keyof LayoutSettings, 'layout'>) =>
    typeof src[key] === 'boolean' ? src[key] : DEFAULT_LAYOUT_SETTINGS[key];
  const layout = typeof src.layout === 'string' && Object.hasOwn(LAYOUT_REGISTRY, src.layout)
    ? src.layout as AdminLayoutMode : DEFAULT_LAYOUT_SETTINGS.layout;
  return {
    showFooter: bool('showFooter'),
    isSidebarCompact: bool('isSidebarCompact'),
    showBreadcrumb: bool('showBreadcrumb'),
    menuAutoCollapsed: bool('menuAutoCollapsed'),
    isFooterAside: bool('isFooterAside'),
    layout,
    splitMenu: bool('splitMenu'),
    showRailTitle: bool('showRailTitle'),
    isSidebarFixed: bool('isSidebarFixed'),
    isHeaderFixed: bool('isHeaderFixed'),
    isUseTabsRouter: bool('isUseTabsRouter'),
    showHeader: bool('showHeader')
  };
}
