import type { ResolvedThemeMode } from '../config/style';
import { adminThemeSchema, type AdminThemeProfile } from './admin-profile';
import presetTokens from './admin-preset-tokens.json';
import { generateBrandColorTokens } from './palette';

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

function functionalPalette(tokens: TokenMap, name: string, hex: string, mode: ResolvedThemeMode) {
  const palette = generateBrandColorTokens(hex, mode, true).tokens;
  for (const [key, value] of Object.entries(palette)) {
    tokens[key.replace('--td-brand-color', `--td-${name}-color`)] = value;
  }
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
  const tokens: TokenMap = profile.presetId === 'tencent-cloud' ? { ...base } : {};
  // Default NDS/Starter brand semantics are preserved, while the exact Tencent preset
  // uses the official semantic aliases until the user chooses a custom brand/strategy.
  if (
    !(
      profile.presetId === 'tencent-cloud' &&
      profile.brandInput === '#006EFF' &&
      profile.brandStrategy === 'recommended'
    )
  ) {
    Object.assign(
      tokens,
      generateBrandColorTokens(profile.brandInput, mode, profile.brandStrategy === 'retain-input').tokens
    );
    tokens['--td-text-color-brand'] = 'var(--td-brand-color)';
    tokens['--td-text-color-link'] = 'var(--td-brand-color)';
  }
  for (const name of ['success', 'warning', 'error'] as const) {
    if (profile[name]) functionalPalette(tokens, name, profile[name], mode);
  }
  if (profile.neutralLinked) {
    const rgb = [1, 3, 5].map(i => parseInt(profile.brandInput.slice(i, i + 2), 16));
    for (let i = 1; i <= 14; i++) {
      const original = resolveToken(base, `--td-gray-color-${i}`);
      if (!original || !/^#[0-9a-f]{6}$/i.test(original)) continue;
      const values = [1, 3, 5].map((pos, n) =>
        Math.round(parseInt(original.slice(pos, pos + 2), 16) * 0.94 + rgb[n]! * 0.06)
      );
      tokens[`--td-gray-color-${i}`] = '#' + values.map(n => n.toString(16).padStart(2, '0')).join('');
    }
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
  return tokens;
}

/** Resolve the preset baseline plus overrides, for non-CSS consumers (e.g. charts). */
export function resolveAdminThemeTokens(profile: AdminThemeProfile, mode: ResolvedThemeMode): TokenMap {
  return { ...presetTokens[profile.presetId][mode], ...compileAdminTokens(profile, mode) };
}

export function exportAdminThemeCss(profile: AdminThemeProfile): string {
  return (
    (['light', 'dark'] as const)
      .map(mode => {
        const tokens = compileAdminTokens(profile, mode);
        return `:root[data-active-shell='admin'][theme-mode='${mode}'] {\n${Object.entries(tokens)
          .map(([key, value]) => `  ${key}: ${value};`)
          .join('\n')}\n}`;
      })
      .join('\n\n') + '\n'
  );
}
