import { defineStore } from 'pinia';
import { useMediaQuery } from '@vueuse/core';
import { computed, reactive, ref, watch } from 'vue';
import {
  DEFAULT_STYLE_CONFIG,
  HEX_COLOR_RE,
  type ResolvedThemeMode,
  type StyleConfig,
  type ThemeModePreference
} from '../config/style';
import { LAYOUT_REGISTRY, type AdminLayoutMode } from '../layouts/admin/layout-registry';
import { DEFAULT_HOME_PATH, DEFAULT_HOME_ROUTE_NAME } from '../router/modules/base';
import { createAdminThemeState } from '../theme/admin-state';
import { applyThemeVariablesNow, scheduleThemeVariablesApply } from '../theme/color';
import { createLocalThemeStorage, sanitizeStyleConfig, type ThemeStorageAdapter } from '../theme/storage';

export type ScreenScaleMode = 'scale' | 'fluid-hud';

export interface LayoutExtConfig {
  railWidth: number;
  subSiderWidth: number;
  showRailTitle: boolean;
  hideSubWhenEmpty: boolean;
}

export interface OpenTabItem {
  name?: string;
  path: string;
  fullPath?: string;
  title: string;
}

declare global {
  interface Window {
    __NDS_THEME_METRICS__?: {
      autoMediaListeners: number;
      activeDashboardCharts: number;
      activeDashboardObservers: number;
    };
  }
}

function getThemeMetrics() {
  if (typeof window === 'undefined') return null;
  if (!window.__NDS_THEME_METRICS__) {
    window.__NDS_THEME_METRICS__ = {
      autoMediaListeners: 0,
      activeDashboardCharts: 0,
      activeDashboardObservers: 0
    };
  }
  return window.__NDS_THEME_METRICS__;
}

function resolveSystemMode(): ResolvedThemeMode {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export const useLayoutStore = defineStore('nds-layout', () => {
  const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {};
  const appId = env.VITE_APP_ID || env.VITE_APP_TITLE || 'nds-web-templ';
  const basePath = env.BASE_URL || '/';
  const storage: ThemeStorageAdapter = createLocalThemeStorage(appId, basePath);
  const activeUserId = ref<string>('guest');

  // Official Starter StyleConfig fields
  const layout = ref<AdminLayoutMode>(DEFAULT_STYLE_CONFIG.layout);
  const mode = ref<ThemeModePreference>(DEFAULT_STYLE_CONFIG.mode);
  const systemMode = ref<ResolvedThemeMode>(resolveSystemMode());
  const brandTheme = ref<string>(DEFAULT_STYLE_CONFIG.brandTheme);
  const adminTheme = createAdminThemeState(brandTheme);
  const activeShell = ref<'admin' | 'screen' | 'blank'>('blank');
  const showFooter = ref<boolean>(DEFAULT_STYLE_CONFIG.showFooter);
  const isSidebarCompact = ref<boolean>(DEFAULT_STYLE_CONFIG.isSidebarCompact);
  const narrowViewport = useMediaQuery('(max-width: 991px)');
  const narrowOverride = ref<boolean | null>(null);
  watch(narrowViewport, () => (narrowOverride.value = null));
  const resolvedSidebarCompact = computed(() =>
    narrowViewport.value ? (narrowOverride.value ?? true) : isSidebarCompact.value
  );
  const showBreadcrumb = ref<boolean>(DEFAULT_STYLE_CONFIG.showBreadcrumb);
  const menuAutoCollapsed = ref(DEFAULT_STYLE_CONFIG.menuAutoCollapsed);
  const sideMode = ref<ResolvedThemeMode>(DEFAULT_STYLE_CONFIG.sideMode);
  const isFooterAside = ref(DEFAULT_STYLE_CONFIG.isFooterAside);
  const splitMenu = ref<boolean>(DEFAULT_STYLE_CONFIG.splitMenu);
  const showRailTitle = ref(DEFAULT_STYLE_CONFIG.showRailTitle);
  const isSidebarFixed = ref<boolean>(DEFAULT_STYLE_CONFIG.isSidebarFixed);
  const isHeaderFixed = ref<boolean>(DEFAULT_STYLE_CONFIG.isHeaderFixed);
  const isUseTabsRouter = ref<boolean>(DEFAULT_STYLE_CONFIG.isUseTabsRouter);
  const showHeader = ref<boolean>(DEFAULT_STYLE_CONFIG.showHeader);

  // Runtime-only state (never persisted to theme storage)
  const settingDrawerVisible = ref(false);
  const screenMode = ref<ScreenScaleMode>('scale');
  const sessionCounter = ref(1);
  const openTabs = ref<OpenTabItem[]>([
    { name: DEFAULT_HOME_ROUTE_NAME, path: DEFAULT_HOME_PATH, title: '概览仪表盘' }
  ]);

  const layoutExt = reactive<LayoutExtConfig>({
    railWidth: 68,
    subSiderWidth: 232,
    // Compatibility for callers of the original runtime-only extension field.
    get showRailTitle() {
      return showRailTitle.value;
    },
    set showRailTitle(value) {
      applyStyleConfig({ showRailTitle: value });
    },
    hideSubWhenEmpty: true
  });

  const resolvedMode = computed<ResolvedThemeMode>(() => (mode.value === 'auto' ? systemMode.value : mode.value));
  // Global dark is authoritative; retain the independent sidebar preference for light mode.
  const resolvedSideMode = computed<ResolvedThemeMode>(() => (resolvedMode.value === 'dark' ? 'dark' : sideMode.value));
  // Alias for compatibility with existing callers
  const themeMode = resolvedMode;

  let mediaQueryList: MediaQueryList | null = null;
  let mediaListener: ((e: MediaQueryListEvent) => void) | null = null;

  function unbindAutoMediaListener() {
    if (mediaQueryList && mediaListener) {
      mediaQueryList.removeEventListener('change', mediaListener);
      const metrics = getThemeMetrics();
      if (metrics) metrics.autoMediaListeners = Math.max(0, metrics.autoMediaListeners - 1);
    }
    mediaQueryList = null;
    mediaListener = null;
  }

  function syncAutoMediaListener() {
    if (mode.value !== 'auto') {
      unbindAutoMediaListener();
      return;
    }
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    if (mediaListener) return;
    mediaQueryList = window.matchMedia('(prefers-color-scheme: dark)');
    systemMode.value = mediaQueryList.matches ? 'dark' : 'light';
    mediaListener = (event: MediaQueryListEvent) => {
      systemMode.value = event.matches ? 'dark' : 'light';
      applyDomTheme(true);
    };
    mediaQueryList.addEventListener('change', mediaListener);
    const metrics = getThemeMetrics();
    if (metrics) metrics.autoMediaListeners += 1;
  }

  function applyDomTheme(immediate = false) {
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('theme-mode', activeShell.value === 'screen' ? 'dark' : resolvedMode.value);
      document.documentElement.setAttribute('data-active-shell', activeShell.value);
      document.documentElement.setAttribute('side-mode', resolvedSideMode.value);
    }
    if (immediate) {
      applyThemeVariablesNow(adminTheme.effective.value.brandInput, resolvedMode.value, adminTheme.effective.value);
    } else {
      scheduleThemeVariablesApply(
        adminTheme.effective.value.brandInput,
        resolvedMode.value,
        adminTheme.effective.value
      );
    }
  }

  watch(adminTheme.effective, () => applyDomTheme(), { flush: 'sync' });

  function setActiveShell(shell: 'admin' | 'screen' | 'blank') {
    if (shell !== activeShell.value) {
      adminTheme.cancel();
      settingDrawerVisible.value = false;
    }
    activeShell.value = shell;
    applyDomTheme(true);
  }

  function saveAdminTheme() {
    const profile = adminTheme.draft.value;
    if (!profile) return;
    const ok = storage.save({ ...snapshotStyleConfig(), brandTheme: profile.brandInput }, activeUserId.value, profile);
    if (!ok) throw new Error('Theme storage unavailable');
    adminTheme.commit(profile);
    applyStyleConfig({ brandTheme: profile.brandInput }, { immediate: true, persist: false });
  }

  function snapshotStyleConfig(): StyleConfig {
    return {
      showFooter: showFooter.value,
      isSidebarCompact: isSidebarCompact.value,
      showBreadcrumb: showBreadcrumb.value,
      menuAutoCollapsed: menuAutoCollapsed.value,
      sideMode: sideMode.value,
      isFooterAside: isFooterAside.value,
      mode: mode.value,
      layout: layout.value,
      splitMenu: splitMenu.value,
      showRailTitle: showRailTitle.value,
      isSidebarFixed: isSidebarFixed.value,
      isHeaderFixed: isHeaderFixed.value,
      isUseTabsRouter: isUseTabsRouter.value,
      showHeader: showHeader.value,
      brandTheme: brandTheme.value
    };
  }

  function persist() {
    storage.save(snapshotStyleConfig(), activeUserId.value, adminTheme.savedProfile.value);
  }

  function applyStyleConfig(partial: Partial<StyleConfig>, options?: { persist?: boolean; immediate?: boolean }) {
    const merged = sanitizeStyleConfig({ ...snapshotStyleConfig(), ...partial });
    showFooter.value = merged.showFooter;
    if (partial.isSidebarCompact !== undefined)
      narrowOverride.value = narrowViewport.value ? merged.isSidebarCompact : null;
    isSidebarCompact.value = merged.isSidebarCompact;
    showBreadcrumb.value = merged.showBreadcrumb;
    menuAutoCollapsed.value = merged.menuAutoCollapsed;
    sideMode.value = merged.sideMode;
    isFooterAside.value = merged.isFooterAside;
    mode.value = merged.mode;
    layout.value = merged.layout;
    splitMenu.value = merged.splitMenu;
    showRailTitle.value = merged.showRailTitle;
    isSidebarFixed.value = merged.isSidebarFixed;
    isHeaderFixed.value = merged.isHeaderFixed;
    isUseTabsRouter.value = merged.isUseTabsRouter;
    showHeader.value = merged.showHeader;
    if (options?.persist !== false && partial.brandTheme !== undefined) adminTheme.updateSavedBrand(merged.brandTheme);
    brandTheme.value = merged.brandTheme;

    syncAutoMediaListener();
    applyDomTheme(options?.immediate ?? false);
    if (options?.persist !== false) persist();
  }

  function hydrateForUser(userId?: string | null) {
    activeUserId.value = userId && userId.trim() ? userId.trim() : 'guest';
    const loaded = storage.load(activeUserId.value);
    adminTheme.load(loaded.adminTheme);
    applyStyleConfig(loaded.style, { persist: false, immediate: true });
    narrowOverride.value = null;
  }

  function resetStyleConfig() {
    storage.clear(activeUserId.value);
    adminTheme.reset();
    applyStyleConfig({ ...DEFAULT_STYLE_CONFIG }, { persist: false, immediate: true });
    narrowOverride.value = null;
  }

  function setLayout(nextLayout: AdminLayoutMode) {
    if (!Object.hasOwn(LAYOUT_REGISTRY, nextLayout)) return;
    applyStyleConfig({ layout: nextLayout });
  }

  function setThemeMode(nextMode: ThemeModePreference) {
    applyStyleConfig({ mode: nextMode }, { immediate: true });
  }

  function setBrandTheme(hex: string, immediate = false) {
    const trimmed = hex.trim();
    if (!HEX_COLOR_RE.test(trimmed)) return;
    applyStyleConfig({ brandTheme: trimmed.toUpperCase() }, { immediate });
  }

  function toggleSidebarCompact() {
    if (narrowViewport.value) narrowOverride.value = !resolvedSidebarCompact.value;
    else applyStyleConfig({ isSidebarCompact: !isSidebarCompact.value });
  }

  function setSettingDrawerVisible(visible: boolean) {
    if (visible) adminTheme.cancel();
    settingDrawerVisible.value = visible;
  }

  function setScreenMode(nextScreenMode: ScreenScaleMode) {
    screenMode.value = nextScreenMode;
  }

  function ensureTab(path: string, title: string, name?: string, fullPath = path) {
    const existing = openTabs.value.find(tab => tab.path === path);
    if (existing) Object.assign(existing, { name, title, fullPath });
    else openTabs.value.push({ name, path, title, fullPath });
  }

  function closeTab(path: string) {
    if (path === DEFAULT_HOME_PATH) return;
    openTabs.value = openTabs.value.filter(t => t.path !== path);
  }

  function incrementSessionCounter() {
    sessionCounter.value += 1;
  }

  function exportStyleConfigJson(): string {
    return JSON.stringify(snapshotStyleConfig(), null, 2);
  }

  return {
    activeUserId,
    activeShell,
    setActiveShell,
    adminTheme,
    saveAdminTheme,
    layout,
    mode,
    resolvedMode,
    themeMode,
    brandTheme,
    showFooter,
    isSidebarCompact,
    resolvedSidebarCompact,
    showBreadcrumb,
    menuAutoCollapsed,
    sideMode,
    resolvedSideMode,
    isFooterAside,
    splitMenu,
    showRailTitle,
    isSidebarFixed,
    isHeaderFixed,
    isUseTabsRouter,
    showHeader,
    settingDrawerVisible,
    screenMode,
    sessionCounter,
    openTabs,
    layoutExt,
    snapshotStyleConfig,
    applyStyleConfig,
    hydrateForUser,
    resetStyleConfig,
    setLayout,
    setThemeMode,
    setBrandTheme,
    toggleSidebarCompact,
    setSettingDrawerVisible,
    setScreenMode,
    ensureTab,
    closeTab,
    incrementSessionCounter,
    exportStyleConfigJson,
    unbindAutoMediaListener
  };
});
