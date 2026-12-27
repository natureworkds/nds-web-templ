import type { ResolvedThemeMode } from './model.js';
import { generateBrandColorTokens } from './palette.js';
import { resolveAdminThemeTokens, type TokenMap, resolveToken } from './admin-compiler.js';
import type { AdminThemeProfile } from './admin-profile.js';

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
