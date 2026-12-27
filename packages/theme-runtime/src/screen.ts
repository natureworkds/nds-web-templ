import { createStyleOwner, blankStyleSnapshot, type ThemeMode } from './style-owner.js';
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
    owner.apply(shell === 'screen' ? { shell, mode: 'dark', sideMode: 'dark', brand: '#38BDF8', css: () => '' } : blankStyleSnapshot(), true);
  }
  return { apply, dispose: owner.dispose };
}
