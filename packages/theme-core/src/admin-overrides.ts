import { z } from 'zod';
import { FONT_COLOR_TOKEN_MAP, FONT_SIZE_TOKEN_LIST } from './official/font-map.js';
import { RADIUS_TOKEN_LIST } from './official/radius-map.js';
import { SIZE_TOKENS } from './official/size-map.js';

const colorKeys = new Set([
  ...['brand', 'gray', 'success', 'error', 'warning'].flatMap(name =>
    Array.from({ length: name === 'gray' ? 14 : 10 }, (_, index) => `--td-${name}-color-${index + 1}`)
  )
]);
const textColorKeys = new Set(FONT_COLOR_TOKEN_MAP.map(item => item.name));
const pxKeys = new Set([
  ...FONT_SIZE_TOKEN_LIST.flatMap(item => [item.label, item.label.replace('font-size', 'line-height')]),
  ...RADIUS_TOKEN_LIST.filter(item => item.token !== '--td-radius-circle').map(item => item.token),
  ...SIZE_TOKENS,
  // Tencent Cloud uses a literal on several semantic popup padding tokens.
  ...['s', 'm', 'l', 'xl', 'xxl'].map(size => `--td-pop-padding-${size}`)
]);
const shadowKeys = new Set(['--td-shadow-1', '--td-shadow-2', '--td-shadow-3']);
const color =
  /^(?:#[\da-f]{3,4}|#[\da-f]{6}|#[\da-f]{8}|(?:rgb|rgba)\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\))$/i;
const shadowLayer =
  /^(-?\d+(?:\.\d+)?(?:px)?\s+){2,4}(?:rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\)|#[\da-f]{3,8})$/i;

export const adminOverridesSchema = z.record(z.string(), z.string().max(1200)).superRefine((value, ctx) => {
  for (const [key, val] of Object.entries(value)) {
    const allowed = colorKeys.has(key)
      ? /^#[0-9a-f]{6}$/i.test(val)
      : textColorKeys.has(key)
        ? color.test(val)
        : pxKeys.has(key)
          ? /^\d{1,3}(?:\.\d+)?px$/.test(val)
          : shadowKeys.has(key)
            ? val === 'none' ||
              (val.split(/,(?![^()]*\))/).length <= 12 &&
                val.split(/,(?![^()]*\))/).every(layer => shadowLayer.test(layer.trim())))
            : false;
    if (!allowed)
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: [key], message: 'Unsupported theme token or value' });
  }
});
