import { Color } from 'tvision-color';
import { DEFAULT_STYLE_CONFIG, HEX_COLOR_RE, type ResolvedThemeMode } from '../config/style';

export const THEME_STYLESHEET_ID = 'nds-theme-stylesheet';

export interface BrandTokenMap {
  readonly brandColor: string;
  readonly tokens: Record<string, string>;
}

/**
 * 基于 tvision-color 计算 TDesign 10 阶动态品牌色板。
 */
export function generateBrandColorTokens(brandTheme: string, resolvedMode: ResolvedThemeMode): BrandTokenMap {
  const normalized = HEX_COLOR_RE.test(brandTheme.trim())
    ? brandTheme.trim().toUpperCase()
    : DEFAULT_STYLE_CONFIG.brandTheme;

  const isDark = resolvedMode === 'dark';
  const first = Color.getColorGradations({
    colors: [normalized],
    step: 10,
    remainInput: false
  })[0];
  const gradations = Array.isArray(first) ? first : first?.colors;

  const palette = Array.isArray(gradations) && gradations.length >= 10 ? gradations : Array(10).fill(normalized);
  const ordered = isDark ? [...palette].reverse() : palette;
  const primaryIdx = isDark ? 6 : 6;
  const hoverIdx = isDark ? 5 : 5;
  const activeIdx = isDark ? 7 : 7;
  const lightIdx = isDark ? 0 : 0;
  const disabledIdx = isDark ? 2 : 2;

  const tokens: Record<string, string> = {};
  ordered.forEach((hex, idx) => {
    tokens[`--td-brand-color-${idx + 1}`] = hex;
  });

  tokens['--td-brand-color'] = normalized;
  tokens['--td-brand-color-hover'] = ordered[hoverIdx] ?? normalized;
  tokens['--td-brand-color-focus'] = ordered[1] ?? normalized;
  tokens['--td-brand-color-active'] = ordered[activeIdx] ?? normalized;
  tokens['--td-brand-color-disabled'] = ordered[disabledIdx] ?? normalized;
  tokens['--td-brand-color-light'] = ordered[lightIdx] ?? normalized;
  tokens['--td-brand-color-light-hover'] = ordered[1] ?? normalized;
  tokens['--td-brand-color-primary-step'] = ordered[primaryIdx] ?? normalized;

  return { brandColor: normalized, tokens };
}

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

export function applyThemeVariablesNow(brandTheme: string, resolvedMode: ResolvedThemeMode): void {
  if (pendingRafId !== null && typeof window !== 'undefined' && typeof window.cancelAnimationFrame === 'function') {
    window.cancelAnimationFrame(pendingRafId);
    pendingRafId = null;
  }
  latestBrand = brandTheme;
  latestMode = resolvedMode;
  if (typeof document === 'undefined') return;
  const cssText = buildThemeCssText(brandTheme, resolvedMode);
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

export function scheduleThemeVariablesApply(brandTheme: string, resolvedMode: ResolvedThemeMode): void {
  latestBrand = brandTheme;
  latestMode = resolvedMode;
  if (typeof window === 'undefined' || typeof window.requestAnimationFrame !== 'function') {
    applyThemeVariablesNow(latestBrand, latestMode);
    return;
  }
  if (pendingRafId !== null) return;
  pendingRafId = window.requestAnimationFrame(() => {
    pendingRafId = null;
    applyThemeVariablesNow(latestBrand, latestMode);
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
}

export function getDashboardChartPalette(
  brandTheme: string,
  resolvedMode: ResolvedThemeMode
): DashboardChartPalette {
  const { brandColor, tokens } = generateBrandColorTokens(brandTheme, resolvedMode);
  const isDark = resolvedMode === 'dark';
  return {
    primary: brandColor,
    primaryLight: tokens['--td-brand-color-3'] ?? brandColor,
    series: [brandColor, '#2BA471', '#E37318', '#D54941', '#834EC2', '#0594FA'],
    textPrimary: isDark ? 'rgba(255, 255, 255, 0.9)' : 'rgba(0, 0, 0, 0.9)',
    textSecondary: isDark ? 'rgba(255, 255, 255, 0.55)' : 'rgba(0, 0, 0, 0.45)',
    splitLine: isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.08)',
    tooltipBg: isDark ? '#242424' : '#FFFFFF',
    tooltipBorder: isDark ? '#383838' : '#E7E7E7'
  };
}
