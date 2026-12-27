import { createStyleOwner, blankStyleSnapshot, type ThemeMode } from './style-owner.js';

/** Standalone neutral theme owner, independent of Admin compiler and Screen product. */
export function createBlankThemeStyleController(doc = typeof document === 'undefined' ? undefined : document) {
  const owner = createStyleOwner(doc);
  function apply(mode: ThemeMode = 'light') { owner.apply(blankStyleSnapshot(mode), true); }
  return { apply, dispose: owner.dispose };
}
