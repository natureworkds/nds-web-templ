import { DEFAULT_STYLE_CONFIG, HEX_COLOR_RE, type StyleConfig, type ThemeModePreference } from '../config/style';
import { LAYOUT_REGISTRY, type AdminLayoutMode } from '../layouts/admin/layout-registry';

export interface ThemeStorageAdapter {
  load(userId?: string | null): StyleConfig;
  save(config: StyleConfig, userId?: string | null): void;
  clear(userId?: string | null): void;
}

const VALID_MODES: ReadonlySet<ThemeModePreference> = new Set(['light', 'dark', 'auto']);

export function sanitizeStyleConfig(raw: unknown): StyleConfig {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_STYLE_CONFIG };
  }
  const src = raw as Record<string, unknown>;
  const mode: ThemeModePreference =
    typeof src.mode === 'string' && VALID_MODES.has(src.mode as ThemeModePreference)
      ? (src.mode as ThemeModePreference)
      : DEFAULT_STYLE_CONFIG.mode;
  const layout: AdminLayoutMode =
    typeof src.layout === 'string' && Object.hasOwn(LAYOUT_REGISTRY, src.layout)
      ? (src.layout as AdminLayoutMode)
      : DEFAULT_STYLE_CONFIG.layout;
  const brandTheme =
    typeof src.brandTheme === 'string' && HEX_COLOR_RE.test(src.brandTheme.trim())
      ? src.brandTheme.trim().toUpperCase()
      : DEFAULT_STYLE_CONFIG.brandTheme;

  return {
    showFooter: typeof src.showFooter === 'boolean' ? src.showFooter : DEFAULT_STYLE_CONFIG.showFooter,
    isSidebarCompact:
      typeof src.isSidebarCompact === 'boolean' ? src.isSidebarCompact : DEFAULT_STYLE_CONFIG.isSidebarCompact,
    showBreadcrumb: typeof src.showBreadcrumb === 'boolean' ? src.showBreadcrumb : DEFAULT_STYLE_CONFIG.showBreadcrumb,
    menuAutoCollapsed:
      typeof src.menuAutoCollapsed === 'boolean' ? src.menuAutoCollapsed : DEFAULT_STYLE_CONFIG.menuAutoCollapsed,
    sideMode: src.sideMode === 'light' || src.sideMode === 'dark' ? src.sideMode : DEFAULT_STYLE_CONFIG.sideMode,
    isFooterAside: typeof src.isFooterAside === 'boolean' ? src.isFooterAside : DEFAULT_STYLE_CONFIG.isFooterAside,
    mode,
    layout,
    splitMenu: typeof src.splitMenu === 'boolean' ? src.splitMenu : DEFAULT_STYLE_CONFIG.splitMenu,
    isSidebarFixed: typeof src.isSidebarFixed === 'boolean' ? src.isSidebarFixed : DEFAULT_STYLE_CONFIG.isSidebarFixed,
    isHeaderFixed: typeof src.isHeaderFixed === 'boolean' ? src.isHeaderFixed : DEFAULT_STYLE_CONFIG.isHeaderFixed,
    isUseTabsRouter:
      typeof src.isUseTabsRouter === 'boolean' ? src.isUseTabsRouter : DEFAULT_STYLE_CONFIG.isUseTabsRouter,
    showHeader: typeof src.showHeader === 'boolean' ? src.showHeader : DEFAULT_STYLE_CONFIG.showHeader,
    brandTheme
  };
}

export function normalizeBasePath(basePath?: string | null): string {
  const cleaned = (basePath ?? '/').trim().replace(/^\/+|\/+$/g, '');
  // Escape the reserved root marker. A literal '%' in a path is encoded as '%25'.
  if (cleaned === '__root__') return '%5F_root__';
  return cleaned ? encodeURIComponent(cleaned) : '__root__';
}

export function buildThemeStorageKey(appId: string, userId?: string | null, basePath = '/'): string {
  const safeApp = appId.trim() || 'nds-web-templ';
  const safeBase = normalizeBasePath(basePath);
  const safeUser = userId && userId.trim() ? userId.trim() : 'guest';
  return `nds:theme:${safeApp}:${safeBase}:${safeUser}`;
}

export function createLocalThemeStorage(appId = 'nds-web-templ', basePath = '/'): ThemeStorageAdapter {
  return {
    load(userId?: string | null): StyleConfig {
      if (typeof window === 'undefined') return { ...DEFAULT_STYLE_CONFIG };
      try {
        const raw = window.localStorage.getItem(buildThemeStorageKey(appId, userId, basePath));
        if (!raw) return { ...DEFAULT_STYLE_CONFIG };
        return sanitizeStyleConfig(JSON.parse(raw));
      } catch {
        return { ...DEFAULT_STYLE_CONFIG };
      }
    },
    save(config: StyleConfig, userId?: string | null): void {
      if (typeof window === 'undefined') return;
      try {
        const clean = sanitizeStyleConfig(config);
        window.localStorage.setItem(buildThemeStorageKey(appId, userId, basePath), JSON.stringify(clean));
      } catch {
        // Ignore quota or private-mode storage failures gracefully
      }
    },
    clear(userId?: string | null): void {
      if (typeof window === 'undefined') return;
      try {
        window.localStorage.removeItem(buildThemeStorageKey(appId, userId, basePath));
      } catch {
        // Ignore storage failures gracefully
      }
    }
  };
}
