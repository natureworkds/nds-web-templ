import { defineStore, storeToRefs } from 'pinia';
import { useMediaQuery } from '@vueuse/core';
import { computed, reactive, ref, watch, onScopeDispose, toRefs } from 'vue';
import {
  DEFAULT_STYLE_CONFIG,
  HEX_COLOR_RE,
  type ResolvedThemeMode,
  type StyleConfig,
  type ThemeModePreference
} from '../config/style';
import { LAYOUT_REGISTRY, type AdminLayoutMode } from '../layouts/admin/layout-registry';
import { createSettingsSession } from '../theme/settings-session';
import { DEFAULT_HOME_PATH, DEFAULT_HOME_ROUTE_NAME } from '../router/modules/base';
import { createAdminThemeState, profileKey, replaceProfileBrand, createSystemThemeMode } from '@nds/theme-runtime/vue';
import { defaultAdminTheme } from '@nds/theme-core';
import { ThemePersistenceCancelled } from '@nds/theme-runtime/persistence';
import { createThemeStyleController } from '@nds/theme-runtime/admin';
import { createLocalThemeStorage, sanitizeStyleConfig, resolveThemeAppId, type ThemeStorageAdapter } from '../theme/storage';

import { useShellStateStore } from './shell';
export type { ScreenScaleMode } from './shell';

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

export const useLayoutStore = defineStore('nds-layout', () => {
  const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {};
  const appId = resolveThemeAppId(env.VITE_APP_ID, env.VITE_APP_TITLE);
  const basePath = env.BASE_URL || '/';
  const storage: ThemeStorageAdapter = createLocalThemeStorage(appId, basePath);
  const settings = createSettingsSession(storage, () => reconcileStorage());
  const { activeUserId, persistenceError } = settings;
  const persistenceCoordination = storage.coordination;
  const savingTheme = ref(false);

  // One reactive layout/style record, exposed as compatible individual Store refs.
  const style = reactive<StyleConfig>({ ...DEFAULT_STYLE_CONFIG });
  const styleRefs = toRefs(style);
  const { mode, brandTheme, sideMode, isSidebarCompact, showRailTitle } = styleRefs;
  const system = createSystemThemeMode(mode, () => applyDomTheme(true), delta => {
    const metrics = getThemeMetrics();
    if (metrics) metrics.autoMediaListeners = Math.max(0, metrics.autoMediaListeners + delta);
  });
  const adminTheme = createAdminThemeState(brandTheme);
  const styleController = createThemeStyleController();
  const shellState = useShellStateStore();
  const { activeShell, screenMode, sessionCounter } = storeToRefs(shellState);
  const narrowViewport = useMediaQuery('(max-width: 991px)');
  const narrowOverride = ref<boolean | null>(null);
  watch(narrowViewport, () => (narrowOverride.value = null));
  const resolvedSidebarCompact = computed(() =>
    narrowViewport.value ? (narrowOverride.value ?? true) : isSidebarCompact.value
  );

  // Runtime-only state (never persisted to theme storage)
  const settingDrawerVisible = ref(false);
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

  const resolvedMode = computed<ResolvedThemeMode>(() => (mode.value === 'auto' ? system.systemMode.value : mode.value));
  // Global dark is authoritative; retain the independent sidebar preference for light mode.
  const resolvedSideMode = computed<ResolvedThemeMode>(() => (resolvedMode.value === 'dark' ? 'dark' : sideMode.value));
  // Alias for compatibility with existing callers
  const themeMode = resolvedMode;

  function applyDomTheme(immediate = false) {
    shellState.setThemeMode(activeShell.value === 'screen' ? 'dark' : resolvedMode.value);
    styleController.apply({
      shell: activeShell.value,
      mode: resolvedMode.value,
      sideMode: resolvedSideMode.value,
      brand: adminTheme.effective.value.brandInput,
      profile: adminTheme.effective.value
    }, immediate);
  }

  onScopeDispose(() => {
    system.dispose();
    styleController.dispose();
  });

  watch(adminTheme.effective, () => applyDomTheme(), { flush: 'sync' });

  function setActiveShell(shell: 'admin' | 'screen' | 'blank') {
    if (shell !== activeShell.value) {
      adminTheme.cancel();
      settingDrawerVisible.value = false;
    }
    shellState.setActiveShell(shell);
    applyDomTheme(true);
  }

  function reconcileStorage() {
    try {
      const latest = storage.loadStrict(activeUserId.value);
      adminTheme.syncSaved(latest.adminTheme);
      assignStyleConfig(latest.style, { immediate: true, preserveNarrowOverride: true });
    } catch {
      // A read failure is not a reset; retain the last known committed state and current draft.
    }
  }

  async function saveAdminTheme() {
    const profile = adminTheme.draft.value;
    const base = adminTheme.draftBase.value;
    if (!profile || !base || savingTheme.value) return;
    const revision = adminTheme.revision.value;
    const epoch = settings.token();
    savingTheme.value = true;
    try {
      const current = await settings.update(latest => {
        const committed = { ...(latest.adminTheme ?? defaultAdminTheme(latest.style.brandTheme)), brandInput: latest.style.brandTheme };
        if (profileKey(committed) !== base) throw new Error('Theme draft conflict');
        return { style: { ...latest.style, brandTheme: profile.brandInput }, adminTheme: profile };
      }, () => adminTheme.revision.value === revision);
      if (!current || adminTheme.revision.value !== revision) throw new ThemePersistenceCancelled();
      if (settings.hasPending()) {
        adminTheme.commit(profile);
        assignStyleConfig({ brandTheme: profile.brandInput }, { immediate: true });
      } else {
        adminTheme.cancel();
        reconcileStorage();
      }
    } finally {
      if (settings.current(epoch)) savingTheme.value = false;
    }
  }

  function snapshotStyleConfig(): StyleConfig {
    return { ...style };
  }

  function assignStyleConfig(partial: Partial<StyleConfig>, options?: { immediate?: boolean; preserveNarrowOverride?: boolean }) {
    const merged = sanitizeStyleConfig({ ...style, ...partial });
    if (partial.isSidebarCompact !== undefined && !options?.preserveNarrowOverride)
      narrowOverride.value = narrowViewport.value ? merged.isSidebarCompact : null;
    Object.assign(style, merged);
    system.sync();
    applyDomTheme(options?.immediate ?? false);
  }

  async function applyStyleConfig(partial: Partial<StyleConfig>, options?: { persist?: boolean; immediate?: boolean }) {
    if (options?.persist !== false && partial.brandTheme !== undefined) {
      adminTheme.updateSavedBrand(sanitizeStyleConfig({ ...snapshotStyleConfig(), ...partial }).brandTheme);
    }
    assignStyleConfig(partial, options);
    if (options?.persist === false) return true;
    // Persist only explicitly requested keys, merged with the latest durable record under its lock.
    const clean = sanitizeStyleConfig({ ...snapshotStyleConfig(), ...partial });
    const patch = Object.fromEntries(Object.keys(partial).filter(k => Object.hasOwn(clean, k))
      .map(k => [k, clean[k as keyof StyleConfig]])) as Partial<StyleConfig>;
    try {
      return await settings.update(latest => {
        const style = sanitizeStyleConfig({ ...latest.style, ...patch });
        const adminTheme = patch.brandTheme !== undefined
          ? replaceProfileBrand(latest.adminTheme, style.brandTheme)
          : latest.adminTheme;
        return { style, adminTheme };
      });
    } catch {
      return false;
    }
  }

  function hydrateForUser(userId?: string | null) {
    settings.beginScope(userId);
    savingTheme.value = false;
    const loaded = storage.load(activeUserId.value);
    adminTheme.load(loaded.adminTheme);
    assignStyleConfig(loaded.style, { immediate: true });
    narrowOverride.value = null;
  }

  async function resetStyleConfig() {
    adminTheme.reset();
    assignStyleConfig({ ...DEFAULT_STYLE_CONFIG }, { immediate: true });
    narrowOverride.value = null;
    try { return await settings.update(() => null); } catch { return false; }
  }

  function setLayout(nextLayout: AdminLayoutMode) {
    if (!Object.hasOwn(LAYOUT_REGISTRY, nextLayout)) return;
    return applyStyleConfig({ layout: nextLayout });
  }

  function setThemeMode(nextMode: ThemeModePreference) {
    return applyStyleConfig({ mode: nextMode }, { immediate: true });
  }

  function setBrandTheme(hex: string, immediate = false) {
    const trimmed = hex.trim();
    if (!HEX_COLOR_RE.test(trimmed)) return;
    return applyStyleConfig({ brandTheme: trimmed.toUpperCase() }, { immediate });
  }

  function toggleSidebarCompact() {
    if (narrowViewport.value) narrowOverride.value = !resolvedSidebarCompact.value;
    else applyStyleConfig({ isSidebarCompact: !isSidebarCompact.value });
  }

  function setSettingDrawerVisible(visible: boolean) {
    if (visible) adminTheme.cancel();
    settingDrawerVisible.value = visible;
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

  function exportStyleConfigJson(): string {
    return JSON.stringify(snapshotStyleConfig(), null, 2);
  }

  return {
    activeUserId,
    persistenceCoordination,
    persistenceError,
    savingTheme,
    activeShell,
    setActiveShell,
    adminTheme,
    saveAdminTheme,
    ...styleRefs,
    resolvedMode,
    themeMode,
    resolvedSidebarCompact,
    resolvedSideMode,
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
    setScreenMode: shellState.setScreenMode,
    ensureTab,
    closeTab,
    incrementSessionCounter: shellState.incrementSessionCounter,
    exportStyleConfigJson,
    unbindAutoMediaListener: system.dispose
  };
});
