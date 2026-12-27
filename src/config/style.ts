import type { AdminLayoutMode } from '../layouts/admin/layout-registry';
import { DEFAULT_BRAND_COLOR, type ResolvedThemeMode, type ThemeModePreference } from '@nds/theme-core/model';
export { type ResolvedThemeMode, type ThemeModePreference, HEX_COLOR_RE } from '@nds/theme-core/model';

export interface StyleConfig {
  showFooter: boolean;
  isSidebarCompact: boolean;
  showBreadcrumb: boolean;
  menuAutoCollapsed: boolean;
  sideMode: ResolvedThemeMode;
  isFooterAside: boolean;
  mode: ThemeModePreference;
  layout: AdminLayoutMode;
  splitMenu: boolean;
  showRailTitle: boolean;
  isSidebarFixed: boolean;
  isHeaderFixed: boolean;
  isUseTabsRouter: boolean;
  showHeader: boolean;
  brandTheme: string;
}

export const DEFAULT_STYLE_CONFIG: Readonly<StyleConfig> = {
  showFooter: true,
  isSidebarCompact: false,
  showBreadcrumb: false,
  menuAutoCollapsed: false,
  sideMode: 'light',
  isFooterAside: false,
  mode: 'light',
  layout: 'side',
  splitMenu: false,
  showRailTitle: false,
  isSidebarFixed: true,
  isHeaderFixed: true,
  isUseTabsRouter: false,
  showHeader: true,
  brandTheme: DEFAULT_BRAND_COLOR
};

export interface ThemePresetItem {
  id: string;
  label: string;
  color: string;
  mode: ThemeModePreference;
}

/** 官方 TDesign Starter 推荐主题 */
export const OFFICIAL_RECOMMENDED_THEMES: readonly ThemePresetItem[] = [
  { id: 'tdesign-default', label: '默认主题', color: '#0052D9', mode: 'light' },
  { id: 'tencent-cloud', label: '腾讯云蓝', color: '#006EFF', mode: 'light' }
];

/** NDS 增强：8 色官方预设色板 */
export const NDS_BRAND_COLOR_PRESETS: readonly string[] = [
  '#0052D9',
  '#0594FA',
  '#00A870',
  '#EBB105',
  '#ED7B2F',
  '#E34D59',
  '#ED49B4',
  '#834EC2'
];
