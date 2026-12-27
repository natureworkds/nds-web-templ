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
import { createLayoutController } from '@nds/shell/layout-controller';
export type { LayoutExtConfig, OpenTabItem } from '@nds/shell/layout-controller';
import { createSettingsSession } from '../theme/settings-session';
import { DEFAULT_HOME_PATH, DEFAULT_HOME_ROUTE_NAME } from '../router/modules/base';
import { createAdminThemeState, profileKey, replaceProfileBrand, createSystemThemeMode } from '@nds/theme-runtime/vue';
import { defaultAdminTheme } from '@nds/theme-core';
import { ThemePersistenceCancelled } from '@nds/theme-runtime/persistence';
import { createThemeStyleController } from '@nds/theme-runtime/admin';
import { createLocalThemeStorage, sanitizeStyleConfig, resolveThemeAppId, type ThemeStorageAdapter } from '../theme/storage';

import { useShellStateStore } from './shell';
export type { ScreenScaleMode } from './shell';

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
  const layoutController = createLayoutController(
    { isSidebarCompact, showRailTitle, apply: applyStyleConfig },
    {
      narrowViewport: useMediaQuery('(max-width: 991px)'),
      home: { name: DEFAULT_HOME_ROUTE_NAME, path: DEFAULT_HOME_PATH, title: '概览仪表盘' }
    }
  );
  const { resolvedSidebarCompact, settingDrawerVisible, openTabs, layoutExt,
    setLayout, toggleSidebarCompact, ensureTab, closeTab } = layoutController;

  const resolvedMode = computed<ResolvedThemeMode>(() => (mode.value === 'auto' ? system.systemMode.value : mode.value));
  // Global dark is authoritative; retain the independent sidebar preference for light mode.
  const resolvedSideMode = computed<ResolvedThemeMode>(() => (resolvedMode.value === 'dark' ? 'dark' : sideMode.value));
  // Alias for compatibility with existing callers
  const themeMode = resolvedMode;

  function applyDomTheme(immediate = false) {
    const shell = activeShell.value;
    if (shell !== 'admin') {
      const mode = shell === 'screen' ? 'dark' : 'light';
      shellState.setThemeMode(mode);
      styleController.apply({ shell, mode, sideMode: mode, brand: shell === 'screen' ? '#38BDF8' : '#0052D9' }, immediate);
      return;
    }
    shellState.setThemeMode(resolvedMode.value);
    styleController.apply({
      shell, mode: resolvedMode.value, sideMode: resolvedSideMode.value,
      brand: adminTheme.effective.value.brandInput, profile: adminTheme.effective.value
    }, immediate);
  }

  function syncSystemTheme() {
    if (activeShell.value === 'admin') system.sync();
    else system.dispose();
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
    syncSystemTheme();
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
    if (partial.isSidebarCompact !== undefined)
      layoutController.onCompactAssigned(merged.isSidebarCompact, options?.preserveNarrowOverride);
    Object.assign(style, merged);
    syncSystemTheme();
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
    layoutController.resetNarrowOverride();
  }

  async function resetStyleConfig() {
    adminTheme.reset();
    assignStyleConfig({ ...DEFAULT_STYLE_CONFIG }, { immediate: true });
    layoutController.resetNarrowOverride();
    try { return await settings.update(() => null); } catch { return false; }
  }

  function setThemeMode(nextMode: ThemeModePreference) {
    return applyStyleConfig({ mode: nextMode }, { immediate: true });
  }

  function setBrandTheme(hex: string, immediate = false) {
    const trimmed = hex.trim();
    if (!HEX_COLOR_RE.test(trimmed)) return;
    return applyStyleConfig({ brandTheme: trimmed.toUpperCase() }, { immediate });
  }

  function setSettingDrawerVisible(visible: boolean) {
    if (visible) adminTheme.cancel();
    layoutController.setSettingDrawerVisible(visible);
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
