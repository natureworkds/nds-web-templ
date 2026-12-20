import { defineStore } from 'pinia';
import { reactive, ref } from 'vue';
import type { AdminLayoutMode } from '../layouts/admin/layout-registry';

export type ScreenScaleMode = 'scale' | 'fluid-hud';

export interface LayoutExtConfig {
  railWidth: number;
  subSiderWidth: number;
  showRailTitle: boolean;
  hideSubWhenEmpty: boolean;
}

export interface OpenTabItem {
  path: string;
  title: string;
}

export const useLayoutStore = defineStore('nds-layout', () => {
  const layout = ref<AdminLayoutMode>('side');
  const themeMode = ref<'light' | 'dark'>('light');
  const screenMode = ref<ScreenScaleMode>('scale');
  const sessionCounter = ref(1);
  const openTabs = ref<OpenTabItem[]>([{ path: '/', title: '工作台' }]);

  const layoutExt = reactive<LayoutExtConfig>({
    railWidth: 68,
    subSiderWidth: 200,
    showRailTitle: true,
    hideSubWhenEmpty: true
  });

  function setLayout(mode: AdminLayoutMode) {
    layout.value = mode;
  }

  function setThemeMode(mode: 'light' | 'dark') {
    themeMode.value = mode;
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('theme-mode', mode);
    }
  }

  function setScreenMode(mode: ScreenScaleMode) {
    screenMode.value = mode;
  }

  function ensureTab(path: string, title: string) {
    if (!openTabs.value.some(t => t.path === path)) {
      openTabs.value.push({ path, title });
    }
  }

  function closeTab(path: string) {
    if (path === '/') return;
    openTabs.value = openTabs.value.filter(t => t.path !== path);
  }

  function incrementSessionCounter() {
    sessionCounter.value += 1;
  }

  return {
    layout,
    themeMode,
    screenMode,
    sessionCounter,
    openTabs,
    layoutExt,
    setLayout,
    setThemeMode,
    setScreenMode,
    ensureTab,
    closeTab,
    incrementSessionCounter
  };
});
