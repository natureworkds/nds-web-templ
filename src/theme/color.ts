import { DEFAULT_STYLE_CONFIG, type ResolvedThemeMode } from '../config/style';
import { generateBrandColorTokens } from './palette';
import { resolveAdminThemeTokens, exportAdminThemeCss, type TokenMap, resolveToken } from './admin-compiler';
import type { AdminThemeProfile } from './admin-profile';

export { generateBrandColorTokens } from './palette';
export const THEME_STYLESHEET_ID = 'nds-theme-stylesheet';

export function buildThemeCssText(brandTheme: string, resolvedMode: ResolvedThemeMode): string {
  const { tokens } = generateBrandColorTokens(brandTheme, resolvedMode);
  const declarations = Object.entries(tokens)
    .map(([key, value]) => `  ${key}: ${value};`)
    .join('\n');
  // 仅作用于非大屏壳，且选择器优先级高于 TDesign 默认 :root[theme-mode='light'|'dark']，确保动态换肤生效且不污染大屏
  return [
    `:root[theme-mode='${resolvedMode}']:not([data-active-shell='screen']),`,
    `:root:not([data-active-shell='screen']) {`,
    declarations,
    '}'
  ].join('\n');
}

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

export interface DashboardChartPalette {
  primary: string;
  primaryLight: string;
  series: string[];
  textPrimary: string;
  textSecondary: string;
  splitLine: string;
  tooltipBg: string;
  tooltipBorder: string;
  fontSize: number;
  fontFamily: string;
}

/** Stable categorical colours; omit hues visually too close to the selected brand. */
function categoricalColors(brand: string): string[] {
  const candidates = ['#0594FA', '#2BA471', '#E37318', '#834EC2', '#D54941', '#0088A9', '#ED49B4', '#C9A500'];
  const rgb = (value: string) => [1, 3, 5].map(i => Number.parseInt(value.slice(i, i + 2), 16));
  const primary = rgb(brand);
  const distance = (other: string) => Math.hypot(...rgb(other).map((n, i) => n - primary[i]!));
  return [brand, ...candidates.filter(color => distance(color) >= 85)].slice(0, 6);
}

export function getDashboardChartPalette(
  brandTheme: string,
  resolvedMode: ResolvedThemeMode,
  profile?: AdminThemeProfile
): DashboardChartPalette {
  const tokens: TokenMap = profile
    ? resolveAdminThemeTokens(profile, resolvedMode)
    : generateBrandColorTokens(brandTheme, resolvedMode).tokens;
  const brandColor = resolveToken(tokens, '--td-brand-color') || brandTheme;
  const isDark = resolvedMode === 'dark';
  return {
    fontSize: Number.parseFloat(resolveToken(tokens, '--td-font-size-body-medium') ?? '14') || 14,
    fontFamily: resolveToken(tokens, '--td-font-family') ?? 'sans-serif',
    primary: brandColor,
    primaryLight: resolveToken(tokens, '--td-brand-color-3') || brandColor,
    series: categoricalColors(brandColor),
    textPrimary:
      resolveToken(tokens, '--td-text-color-primary') || (isDark ? 'rgba(255, 255, 255, 0.9)' : 'rgba(0, 0, 0, 0.9)'),
    textSecondary:
      resolveToken(tokens, '--td-text-color-secondary') ||
      (isDark ? 'rgba(255, 255, 255, 0.55)' : 'rgba(0, 0, 0, 0.45)'),
    splitLine: isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.08)',
    tooltipBg: resolveToken(tokens, '--td-bg-color-container') || (isDark ? '#242424' : '#FFFFFF'),
    tooltipBorder: resolveToken(tokens, '--td-component-border') || (isDark ? '#383838' : '#E7E7E7')
  };
}
