import { defineStore } from 'pinia';
import { ref } from 'vue';
import type { ShellType } from '@nds/plugin-sdk';

import type { ScreenScaleMode } from '@nds/shell/screen';
export type { ScreenScaleMode } from '@nds/shell/screen';

/** Cross-shell transient state. Theme mode is the projection of the active theme owner, never persisted here. */
export const useShellStateStore = defineStore('nds-shell-state', () => {
  const activeShell = ref<ShellType>('blank');
  const themeMode = ref<'light' | 'dark'>('light');
  const screenMode = ref<ScreenScaleMode>('scale');
  const sessionCounter = ref(1);
  const setActiveShell = (shell: ShellType) => { activeShell.value = shell; };
  const setThemeMode = (mode: 'light' | 'dark') => { themeMode.value = mode; };
  const setScreenMode = (mode: ScreenScaleMode) => { screenMode.value = mode; };
  const incrementSessionCounter = () => { sessionCounter.value += 1; };
  return { activeShell, themeMode, screenMode, sessionCounter, setActiveShell, setThemeMode, setScreenMode, incrementSessionCounter };
});
