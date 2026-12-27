export type ThemeShell = 'admin' | 'screen' | 'blank';
export type ThemeMode = 'light' | 'dark';
export interface StyleSnapshot {
  shell: ThemeShell;
  mode: ThemeMode;
  sideMode: ThemeMode;
  brand: string;
  css: () => string;
}

/** Neutral base-domain snapshot; no Admin profile is needed for Blank or Custom. */
export function blankStyleSnapshot(mode: ThemeMode = 'light'): StyleSnapshot {
  return { shell: 'blank', mode, sideMode: mode, brand: '#0052D9', css: () => '' };
}

export const THEME_STYLESHEET_ID = 'nds-theme-stylesheet';
const ATTRS = ['theme-mode', 'side-mode', 'data-active-shell', 'theme-color'] as const;
const owners = new WeakMap<Document, object>();

/** One owner and one RAF queue per document. CSS is rendered lazily on the newest snapshot. */
export function createStyleOwner(doc = typeof document === 'undefined' ? undefined : document) {
  const owner = {};
  let owned = false;
  let disposed = false;
  let style: HTMLStyleElement | null = null;
  let raf: number | null = null;
  let latest: StyleSnapshot | undefined;
  const prior = new Map<string, string | null>();
  const applied = new Map<string, string>();
  const win = doc?.defaultView;

  function claim() {
    if (!doc || disposed) return false;
    if (owned) return true;
    if (owners.has(doc) || doc.getElementById(THEME_STYLESHEET_ID)) throw new Error('Document already has a theme owner');
    owners.set(doc, owner);
    owned = true;
    for (const attr of ATTRS) prior.set(attr, doc.documentElement.getAttribute(attr));
    return true;
  }
  function writeAttr(name: string, value: string) {
    doc?.documentElement.setAttribute(name, value);
    applied.set(name, value);
  }
  function cancelPending() {
    if (raf !== null) win?.cancelAnimationFrame?.(raf);
    raf = null;
  }
  function render() {
    raf = null;
    if (!doc || !latest || disposed || !owned) return;
    writeAttr('theme-color', latest.brand);
    const css = latest.css();
    if (!style) {
      style = doc.createElement('style');
      style.id = THEME_STYLESHEET_ID;
      doc.head.appendChild(style);
    }
    if (style.textContent !== css) style.textContent = css;
  }
  function apply(snapshot: StyleSnapshot, immediate = false) {
    if (!claim()) return;
    latest = snapshot;
    writeAttr('theme-mode', snapshot.mode);
    writeAttr('data-active-shell', snapshot.shell);
    writeAttr('side-mode', snapshot.sideMode);
    if (immediate || typeof win?.requestAnimationFrame !== 'function') {
      cancelPending();
      render();
    } else if (raf === null) {
      raf = win.requestAnimationFrame(render);
    }
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    cancelPending();
    latest = undefined;
    if (doc && owned && owners.get(doc) === owner) {
      style?.remove();
      for (const attr of ATTRS) {
        if (doc.documentElement.getAttribute(attr) !== applied.get(attr)) continue;
        const old = prior.get(attr);
        if (old == null) doc.documentElement.removeAttribute(attr);
        else doc.documentElement.setAttribute(attr, old);
      }
      owners.delete(doc);
    }
    style = null;
  }
  return { apply, dispose };
}
