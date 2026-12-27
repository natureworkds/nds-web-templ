import type { ResolvedThemeMode } from './model.js';
import { adminThemeSchema, type AdminThemeProfile } from './admin-profile.js';
import presetTokens from './admin-preset-tokens.json';
import {
  brandAliases,
  generateBrandPalette,
  generateFunctionalPalette,
  generateNeutralPalette
} from './official/palette.js';
import { FONT_SIZE_TOKEN_LIST } from './official/font-map.js';
import { extraRules, officialCss } from './admin-css.js';

export type TokenMap = Record<string, string>;
const SANS =
  '-apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", Arial, sans-serif';
const FONTS = {
  sans: SANS,
  serif: '"Songti SC", SimSun, Georgia, serif',
  mono: '"SFMono-Regular", Consolas, monospace'
};

export function resolveToken(tokens: TokenMap, key: string): string | undefined {
  const visited = new Set<string>();
  while (!visited.has(key)) {
    visited.add(key);
    const value = tokens[key];
    if (!value) return undefined;
    const alias = /^var\((--td-[\w-]+)\)$/.exec(value);
    if (!alias) return value;
    key = alias[1]!;
  }
  return undefined;
}

function setPalette(tokens: TokenMap, name: string, values: string[]) {
  values.forEach((color, index) => {
    tokens[`--td-${name}-color-${index + 1}`] = color;
  });
}

function adjustPx(tokens: TokenMap, base: TokenMap, prefix: string, change: (value: number) => number) {
  for (const [key, value] of Object.entries(base)) {
    if (key.startsWith(prefix) && /^\d+(\.\d+)?px$/.test(value)) {
      tokens[key] = `${Math.max(0, Math.round(change(parseFloat(value))))}px`;
    }
  }
}

/** Static pinned upstream data, structured overrides only. No user CSS is executed. */
export function compileAdminTokens(raw: AdminThemeProfile, mode: ResolvedThemeMode): TokenMap {
  const profile = adminThemeSchema.parse(raw);
  const base: TokenMap = presetTokens[profile.presetId][mode];
  const tokens: TokenMap = { ...base };
  const presetBrand = profile.presetId === 'tencent-cloud' ? '#006EFF' : '#0052D9';
  if (profile.brandRegenerated || profile.brandInput !== presetBrand) {
    const palette = generateBrandPalette(profile.brandInput, profile.brandStrategy === 'retain-input');
    setPalette(tokens, 'brand', mode === 'light' ? palette.lightPalette : palette.darkPalette);
    Object.assign(tokens, brandAliases(mode === 'light' ? palette.lightBrandIdx : palette.darkBrandIdx));
  }
  for (const name of ['success', 'warning', 'error'] as const) {
    if (profile[name]) {
      const palette = generateFunctionalPalette(profile[name]);
      setPalette(tokens, name, mode === 'light' ? palette.lightPalette : palette.darkPalette);
    }
  }
  if (profile.neutralLinked || profile.neutralBase) {
    const brand = generateBrandPalette(profile.brandInput, profile.brandStrategy === 'retain-input');
    const linkedBase =
      profile.brandRegenerated || profile.brandInput !== presetBrand
        ? brand.lightPalette[brand.lightBrandIdx - 1]!
        : presetBrand;
    setPalette(
      tokens,
      'gray',
      generateNeutralPalette(profile.neutralLinked ? linkedBase : profile.neutralBase!, profile.neutralLinked)
    );
  }
  if (profile.fontFamily !== 'preset') {
    tokens['--td-font-family'] = FONTS[profile.fontFamily];
    tokens['--td-font-family-medium'] = FONTS[profile.fontFamily];
  }
  if (profile.fontDelta) {
    adjustPx(tokens, base, '--td-font-size-', n => n + profile.fontDelta);
    adjustPx(tokens, base, '--td-line-height-', n => n + profile.fontDelta * 1.5);
    // Fix the upstream Tencent shorthand pointing medium body at small.
    tokens['--td-font-body-medium'] =
      '400 var(--td-font-size-body-medium) / var(--td-line-height-body-medium) var(--td-font-family)';
  }
  if (profile.radius !== null) {
    const r = profile.radius;
    Object.assign(tokens, {
      '--td-radius-small': `${Math.round(r / 3)}px`,
      '--td-radius-default': `${Math.round(r / 2)}px`,
      '--td-radius-medium': `${r}px`,
      '--td-radius-large': `${Math.round(r * 1.5)}px`,
      '--td-radius-extraLarge': `${r * 2}px`
    });
  }
  if (profile.shadow !== 'preset') {
    const color = '0,0,0';
    for (const n of [1, 2, 3]) {
      const opacity = profile.shadow === 'strong' ? 0.24 : 0.08;
      tokens[`--td-shadow-${n}`] =
        profile.shadow === 'none' ? 'none' : `0 ${n * 2}px ${n * 8}px rgba(${color},${opacity})`;
    }
  }
  if (profile.density !== 100) {
    adjustPx(tokens, base, '--td-size-', n => (n * profile.density) / 100);
  }
  Object.assign(tokens, profile.overrides);
  if (
    profile.presetId === 'tencent-cloud' &&
    (profile.lineHeight || Object.keys(profile.overrides).some(key => key.startsWith('--td-font-size-')))
  ) {
    // The upstream Tencent preset points medium body shorthand at the small token.
    tokens['--td-font-body-medium'] =
      '400 var(--td-font-size-body-medium) / var(--td-line-height-body-medium) var(--td-font-family)';
  }
  if (profile.lineHeight && !profile.lineHeight.frozen) {
    for (const { label } of FONT_SIZE_TOKEN_LIST) {
      const size = parseFloat(tokens[label] ?? '');
      if (Number.isFinite(size)) {
        const { type, value } = profile.lineHeight;
        tokens[label.replace('font-size', 'line-height')] = `${type === 'plus' ? size + value : size * value}px`;
      }
    }
  }
  return tokens;
}

/** Resolve the preset baseline plus overrides, for non-CSS consumers (e.g. charts). */
export function resolveAdminThemeTokens(profile: AdminThemeProfile, mode: ResolvedThemeMode): TokenMap {
  return compileAdminTokens(profile, mode);
}

export function exportAdminThemeCss(profile: AdminThemeProfile): string {
  return (
    (['light', 'dark'] as const)
      .map(mode => {
        const tokens = compileAdminTokens(profile, mode);
        if (profile.presetId === 'tencent-cloud') tokens['--ripple-color'] = 'var(--td-gray-color-12)';
        return `:root[data-active-shell='admin'][theme-mode='${mode}'] {\n${Object.entries(tokens)
          .map(([key, value]) => `  ${key}: ${value};`)
          .join('\n')}\n}`;
      })
      .join('\n\n') +
    '\n' +
    extraRules(profile, true)
  );
}

export function exportOfficialThemeCss(profile: AdminThemeProfile) {
  return officialCss(profile, compileAdminTokens(profile, 'light'), compileAdminTokens(profile, 'dark'));
}
