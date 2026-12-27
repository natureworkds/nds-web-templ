import { buildThemeCssText, exportAdminThemeCss, type AdminThemeProfile } from '@nds/theme-core';
import { createStyleOwner, blankStyleSnapshot, type ThemeShell, type ThemeMode } from './style-owner.js';
export { THEME_STYLESHEET_ID } from './style-owner.js';
export interface ThemeStyleSnapshot {
  shell: ThemeShell;
  mode: ThemeMode;
  sideMode: ThemeMode;
  brand: string;
  profile?: AdminThemeProfile;
}
/** Admin-capable (hybrid) controller. Screen-only consumers import ./screen instead. */
export function createThemeStyleController(doc = typeof document === 'undefined' ? undefined : document) {
  const owner = createStyleOwner(doc);
  function apply(snapshot: ThemeStyleSnapshot, immediate = false) {
    const { shell, mode, sideMode, brand, profile } = snapshot;
    if (shell === 'blank') {
      owner.apply(blankStyleSnapshot(mode), immediate);
      return;
    }
    owner.apply({
      shell,
      mode: shell === 'screen' ? 'dark' : mode,
      sideMode: shell === 'screen' ? 'dark' : sideMode,
      brand: shell === 'screen' ? '#38BDF8' : brand,
      css: () => shell === 'screen' ? '' : profile ? exportAdminThemeCss(profile) : buildThemeCssText(brand, mode)
    }, immediate);
  }
  return { apply, dispose: owner.dispose };
}
