import { DEFAULT_STYLE_CONFIG, HEX_COLOR_RE, type StyleConfig, type ThemeModePreference } from '../config/style';
import { adminThemeSchema, defaultAdminTheme, type AdminThemeProfile } from '@nds/theme-core';
import { createStorageCoordinator } from '@nds/theme-runtime/persistence';
import type { PersistenceCoordination } from '@nds/theme-runtime/persistence';
import { LAYOUT_REGISTRY, type AdminLayoutMode } from '../layouts/admin/layout-registry';

export interface ThemeSettingsSnapshot {
  style: StyleConfig;
  adminTheme: AdminThemeProfile | null;
}

export interface ThemeStorageAdapter {
  readonly coordination: PersistenceCoordination;
  key(userId?: string | null): string;
  load(userId?: string | null): ThemeSettingsSnapshot;
  loadStrict(userId?: string | null): ThemeSettingsSnapshot;
  update(userId: string, isCurrent: () => boolean, transform: (latest: ThemeSettingsSnapshot) => ThemeSettingsSnapshot | null): Promise<void>;
  save(config: StyleConfig, userId?: string | null, adminTheme?: AdminThemeProfile | null): boolean;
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
    showRailTitle: typeof src.showRailTitle === 'boolean' ? src.showRailTitle : DEFAULT_STYLE_CONFIG.showRailTitle,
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

export function resolveThemeAppId(appId?: string, title?: string): string {
  // Existing deployments keep their previous effective title-based key unless they pin that ID explicitly.
  return appId || title || 'nds-web-templ';
}

export function createLocalThemeStorage(appId = 'nds-web-templ', basePath = '/'): ThemeStorageAdapter {
  const coordinator = createStorageCoordinator();
  const key = (userId?: string | null) => buildThemeStorageKey(appId, userId, basePath);
  const fallback = (): ThemeSettingsSnapshot => ({ style: { ...DEFAULT_STYLE_CONFIG }, adminTheme: null });

  function read(userId?: string | null): ThemeSettingsSnapshot {
    if (typeof window === 'undefined') return fallback();
    // Access errors must abort a transaction, not be treated as absent records.
    const raw = window.localStorage.getItem(key(userId));
    if (!raw) return fallback();
    let parsed: unknown;
    try { parsed = JSON.parse(raw); } catch { return fallback(); }
    const style = sanitizeStyleConfig(parsed);
    const result = adminThemeSchema.safeParse(
      parsed && typeof parsed === 'object' && 'adminThemeProfile' in parsed ? parsed.adminThemeProfile : null
    );
    const legacyBrand =
      parsed && typeof parsed === 'object' &&
      !('adminThemeProfile' in parsed) && !('adminThemePolicy' in parsed) &&
      style.brandTheme !== DEFAULT_STYLE_CONFIG.brandTheme;
    const adminTheme = result.success
      ? { ...result.data, brandInput: style.brandTheme }
      : legacyBrand
        ? { ...defaultAdminTheme(style.brandTheme), brandStrategy: 'recommended' as const }
        : null;
    return { style, adminTheme };
  }
  function write(config: StyleConfig, userId?: string | null, adminTheme?: AdminThemeProfile | null) {
    if (typeof window === 'undefined') throw new Error('Theme storage unavailable');
    const clean = sanitizeStyleConfig(config);
    const profile = adminTheme ? adminThemeSchema.parse({ ...adminTheme, brandInput: clean.brandTheme }) : null;
    window.localStorage.setItem(key(userId), JSON.stringify({
      ...clean, adminThemePolicy: 2, ...(profile ? { adminThemeProfile: profile } : {})
    }));
  }
  return {
    coordination: coordinator.coordination,
    key,
    loadStrict: read,
    load(userId) {
      try { return read(userId); } catch { return fallback(); }
    },
    async update(userId, isCurrent, transform) {
      await coordinator.run(key(userId), isCurrent, () => {
        const next = transform(read(userId));
        if (typeof window === 'undefined') throw new Error('Theme storage unavailable');
        if (next) write(next.style, userId, next.adminTheme);
        else window.localStorage.removeItem(key(userId));
      });
    },
    // Legacy explicit full-record adapter surface; interactive host writes use update().
    save(config, userId, adminTheme) {
      try { write(config, userId, adminTheme); return true; } catch { return false; }
    },
    clear(userId) {
      try { if (typeof window !== 'undefined') window.localStorage.removeItem(key(userId)); } catch {}
    }
  };
}
