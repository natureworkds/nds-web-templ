import { createStyleOwner, type ThemeMode } from './style-owner.js';
export function createScreenThemeStyleController(doc = typeof document === 'undefined' ? undefined : document) {
  const owner = createStyleOwner(doc);
  function apply(sideMode: ThemeMode = 'dark', immediate = true) {
    owner.apply({ shell: 'screen', mode: 'dark', sideMode, brand: '#38BDF8', css: () => '' }, immediate);
  }
  return { apply, dispose: owner.dispose };
}

/** Independent Screen product may also display a neutral Blank route without Admin theme data. */
export function createScreenProductThemeController(doc = typeof document === 'undefined' ? undefined : document) {
  const owner = createStyleOwner(doc);
  function apply(shell: 'screen' | 'blank') {
    const screen = shell === 'screen';
    owner.apply({ shell, mode: screen ? 'dark' : 'light', sideMode: screen ? 'dark' : 'light', brand: screen ? '#38BDF8' : '#0052D9', css: () => '' }, true);
  }
  return { apply, dispose: owner.dispose };
}
