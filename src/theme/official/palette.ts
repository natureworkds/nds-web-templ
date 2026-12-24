// Port of Tencent/tdesign theme-generator 1.3.0, MIT, revision 67926e5.
// Keep the original indices and all ten grades (unlike the Starter approximation).
import { Color } from 'tvision-color';

const TENCENT_BLUE_DARK_PALETTE = [
  '#1b2f51',
  '#173463',
  '#143975',
  '#103d88',
  '#0d429a',
  '#054bbe',
  '#2667d4',
  '#4582e6',
  '#699ef5',
  '#96bbf8'
];

export function generateBrandPalette(hex: string, remainInput = false) {
  const input = hex.toLowerCase();
  const [{ colors, primary }] = Color.getColorGradations({ colors: [input], step: 10, remainInput });
  const isTencentBlue = input === '#0052d9';
  const validPrimary = typeof primary === 'number' && !isNaN(primary) ? primary : 6;
  return {
    lightPalette: [...colors],
    lightBrandIdx: isTencentBlue ? 7 : validPrimary + 1,
    darkPalette: isTencentBlue ? [...TENCENT_BLUE_DARK_PALETTE] : [...colors].reverse(),
    darkBrandIdx: isTencentBlue ? 8 : 6
  };
}

export function generateFunctionalPalette(hex: string, step = 10) {
  const [{ colors }] = Color.getColorGradations({ colors: [hex.toLowerCase()], step });
  return { lightPalette: [...colors], darkPalette: [...colors].reverse() };
}

export function generateNeutralPalette(hex: string, related: boolean) {
  return related ? Color.getNeutralColor(hex) : generateFunctionalPalette(hex, 14).lightPalette;
}

export function brandAliases(index: number) {
  return Object.fromEntries(
    [
      ['light', 1],
      ['focus', 2],
      ['disabled', 3],
      ['hover', Math.max(1, index - 1)],
      ['', index],
      ['active', index > 8 ? index : index + 1]
    ].map(([suffix, grade]) => [
      '--td-brand-color' + (suffix ? '-' + suffix : ''),
      'var(--td-brand-color-' + grade + ')'
    ])
  );
}
