import { Color } from 'tvision-color';
import { DEFAULT_BRAND_COLOR, HEX_COLOR_RE, type ResolvedThemeMode } from './model.js';

export interface BrandTokenMap {
  readonly brandColor: string;
  readonly tokens: Record<string, string>;
}

/**
 * 基于 tvision-color 计算 TDesign 10 阶动态品牌色板。
 */
export function generateBrandColorTokens(
  brandTheme: string,
  resolvedMode: ResolvedThemeMode,
  retainInput = false
): BrandTokenMap {
  const normalized = HEX_COLOR_RE.test(brandTheme.trim())
    ? brandTheme.trim().toUpperCase()
    : DEFAULT_BRAND_COLOR;

  const isDark = resolvedMode === 'dark';
  const first = Color.getColorGradations({
    colors: [normalized],
    step: 10,
    remainInput: retainInput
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

/** Display conversion shares the same fixed colour algorithm as the compiler. */
export function formatHexColor(hex: string, type: 'rgb' | 'hsv'): string {
  return Color.colorTransform(hex, 'hex', type).join(',');
}
