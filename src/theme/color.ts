import { DEFAULT_STYLE_CONFIG, type ResolvedThemeMode } from '../config/style';
import { buildThemeCssText, exportAdminThemeCss, type AdminThemeProfile } from '@nds/theme-core';

export { buildThemeCssText, generateBrandColorTokens } from '@nds/theme-core';
export const THEME_STYLESHEET_ID = 'nds-theme-stylesheet';

let pendingRafId: number | null = null;
let latestBrand = DEFAULT_STYLE_CONFIG.brandTheme;
let latestMode: ResolvedThemeMode = 'light';
let latestProfile: AdminThemeProfile | undefined;

export function applyThemeVariablesNow(
  brandTheme: string,
  resolvedMode: ResolvedThemeMode,
  profile?: AdminThemeProfile
): void {
  if (pendingRafId !== null && typeof window !== 'undefined' && typeof window.cancelAnimationFrame === 'function') {
    window.cancelAnimationFrame(pendingRafId);
    pendingRafId = null;
  }
  latestBrand = brandTheme;
  latestMode = resolvedMode;
  latestProfile = profile;
  if (typeof document === 'undefined') return;
  document.documentElement.setAttribute(
    'theme-color',
    document.documentElement.getAttribute('data-active-shell') === 'screen' ? '#38BDF8' : brandTheme
  );
  const cssText =
    document.documentElement.getAttribute('data-active-shell') === 'screen'
      ? ''
      : profile
        ? exportAdminThemeCss(profile)
        : buildThemeCssText(brandTheme, resolvedMode);
  let styleEl = document.getElementById(THEME_STYLESHEET_ID) as HTMLStyleElement | null;
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = THEME_STYLESHEET_ID;
    document.head.appendChild(styleEl);
  }
  if (styleEl.textContent !== cssText) {
    styleEl.textContent = cssText;
  }
}

export function scheduleThemeVariablesApply(
  brandTheme: string,
  resolvedMode: ResolvedThemeMode,
  profile?: AdminThemeProfile
): void {
  latestBrand = brandTheme;
  latestMode = resolvedMode;
  latestProfile = profile;
  if (typeof window === 'undefined' || typeof window.requestAnimationFrame !== 'function') {
    applyThemeVariablesNow(latestBrand, latestMode, latestProfile);
    return;
  }
  if (pendingRafId !== null) return;
  pendingRafId = window.requestAnimationFrame(() => {
    pendingRafId = null;
    applyThemeVariablesNow(latestBrand, latestMode, latestProfile);
  });
}

export { getDashboardChartPalette, type DashboardChartPalette } from '@nds/theme-core';
