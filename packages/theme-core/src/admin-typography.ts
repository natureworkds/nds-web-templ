import type { AdminThemeProfile } from './admin-profile.js';
import type { TokenMap } from './admin-compiler.js';
import { FONT_SIZE_TOKEN_LIST } from './official/font-map.js';

function snapshot(tokens: TokenMap, prefix: 'font-size' | 'line-height') {
  return Object.fromEntries(
    FONT_SIZE_TOKEN_LIST.map(({ label }) => label.replace('font-size', prefix))
      .filter(key => /^\d+(\.\d+)?px$/.test(tokens[key] ?? ''))
      .map(key => [key, tokens[key]!])
  );
}

/** Official size edits do not recalculate height. Preserve legacy dynamic profiles
 * until the first typography edit, then materialize their current effective values. */
export function editFontSize(
  profile: AdminThemeProfile,
  current: TokenMap,
  patch: TokenMap
): Partial<AdminThemeProfile> {
  const legacy = Boolean(profile.fontDelta || (profile.lineHeight && !profile.lineHeight.frozen));
  return {
    // Keep the legacy delta for official baseline tokens outside the 16 editable rows.
    fontDelta: profile.fontDelta,
    lineHeight: profile.lineHeight ? { ...profile.lineHeight, frozen: true } : null,
    overrides: {
      ...profile.overrides,
      ...(legacy ? { ...snapshot(current, 'font-size'), ...snapshot(current, 'line-height') } : {}),
      ...patch
    }
  };
}

/** An explicit height action takes a snapshot of the current size, just as upstream
 * updateLineHeightTokens does. Later size edits leave these heights unchanged. */
export function editLineHeight(
  profile: AdminThemeProfile,
  current: TokenMap,
  type: 'plus' | 'time',
  value: number
): Partial<AdminThemeProfile> {
  const heights = Object.fromEntries(
    Object.entries(snapshot(current, 'font-size')).map(([key, raw]) => [
      key.replace('font-size', 'line-height'),
      `${type === 'plus' ? parseFloat(raw) + value : parseFloat(raw) * value}px`
    ])
  );
  return {
    lineHeight: { type, value, frozen: true },
    overrides: { ...profile.overrides, ...heights }
  };
}
