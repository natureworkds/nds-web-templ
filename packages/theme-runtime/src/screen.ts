import { createStyleOwner, type ThemeMode } from './style-owner.js';
export function createScreenThemeStyleController(doc = typeof document === 'undefined' ? undefined : document) {
  const owner = createStyleOwner(doc);
  function apply(sideMode: ThemeMode = 'dark', immediate = true) {
    owner.apply({ shell: 'screen', mode: 'dark', sideMode, brand: '#38BDF8', css: () => '' }, immediate);
  }
  return { apply, dispose: owner.dispose };
}
