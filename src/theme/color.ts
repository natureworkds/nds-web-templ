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
  // Starter 0.14.0 uses the algorithm's primary index rather than the raw input.
  // Dark mode uses the sixth step and a translucent first step, not reversed light aliases.
  const gradations = first?.colors;
  const palette =
    Array.isArray(gradations) && gradations.length >= 10 ? [...gradations] : Array<string>(10).fill(normalized);
  let primaryIndex = typeof first?.primary === 'number' ? first.primary : 7;
  if (isDark) {
    palette.reverse();
    primaryIndex = 5;
    palette[0] = `${palette[primaryIndex]}20`;
  }
  const brandColor = palette[primaryIndex] ?? normalized;
  const tokens: Record<string, string> = {
    '--td-brand-color': brandColor,
    '--td-brand-color-1': palette[0]!,
    '--td-brand-color-2': palette[1]!,
    '--td-brand-color-3': palette[2]!,
    '--td-brand-color-4': palette[3]!,
    '--td-brand-color-5': palette[4]!,
    '--td-brand-color-6': palette[5]!,
    '--td-brand-color-7': palette[primaryIndex - 1] ?? normalized,
    '--td-brand-color-8': brandColor,
    '--td-brand-color-9': palette[primaryIndex + 1] ?? normalized,
    '--td-brand-color-10': palette[9]!
  };
  // TDesign's semantic aliases depend on the actual palette, never on arbitrary indices.
  Object.assign(tokens, {
    '--td-brand-color-hover': tokens['--td-brand-color-7'],
    '--td-brand-color-focus': tokens['--td-brand-color-2'],
    '--td-brand-color-active': tokens['--td-brand-color-9'],
    '--td-brand-color-disabled': tokens['--td-brand-color-3'],
    '--td-brand-color-light': tokens['--td-brand-color-1'],
    '--td-brand-color-light-hover': tokens['--td-brand-color-2']
  });
  return { brandColor, tokens };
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
  document.documentElement.setAttribute('theme-color', brandTheme);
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

/** Stable categorical colours; omit hues visually too close to the selected brand. */
function categoricalColors(brand: string): string[] {
  const candidates = ['#0594FA', '#2BA471', '#E37318', '#834EC2', '#D54941', '#0088A9', '#ED49B4', '#C9A500'];
  const rgb = (value: string) => [1, 3, 5].map(i => Number.parseInt(value.slice(i, i + 2), 16));
  const primary = rgb(brand);
  const distance = (other: string) => Math.hypot(...rgb(other).map((n, i) => n - primary[i]!));
  return [brand, ...candidates.filter(color => distance(color) >= 85)].slice(0, 6);
}

export function getDashboardChartPalette(brandTheme: string, resolvedMode: ResolvedThemeMode): DashboardChartPalette {
  const { brandColor, tokens } = generateBrandColorTokens(brandTheme, resolvedMode);
  const isDark = resolvedMode === 'dark';
  return {
    primary: brandColor,
    primaryLight: tokens['--td-brand-color-3'] ?? brandColor,
    series: categoricalColors(brandColor),
    textPrimary: isDark ? 'rgba(255, 255, 255, 0.9)' : 'rgba(0, 0, 0, 0.9)',
    textSecondary: isDark ? 'rgba(255, 255, 255, 0.55)' : 'rgba(0, 0, 0, 0.45)',
    splitLine: isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.08)',
    tooltipBg: isDark ? '#242424' : '#FFFFFF',
    tooltipBorder: isDark ? '#383838' : '#E7E7E7'
  };
}
