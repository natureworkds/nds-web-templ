import { z } from 'zod';
import { DEFAULT_BRAND_COLOR } from './model.js';
import { adminOverridesSchema } from './admin-overrides.js';
import { FONT_SIZE_TOKEN_LIST } from './official/font-map.js';

const hex = z
  .string()
  .regex(/^#[0-9a-fA-F]{6}$/)
  .transform(v => v.toUpperCase());
const optionalHex = hex.nullable();
const legacyAdminThemeSchema = z
  .object({
    schemaVersion: z.literal(1),
    presetId: z.enum(['tdesign-default', 'tencent-cloud']),
    brandInput: hex,
    brandStrategy: z.enum(['recommended', 'retain-input']),
    neutralLinked: z.boolean(),
    success: optionalHex,
    warning: optionalHex,
    error: optionalHex,
    fontFamily: z.enum(['preset', 'sans', 'serif', 'mono']),
    fontDelta: z.number().int().min(-2).max(4),
    radius: z.number().int().min(0).max(12).nullable(),
    shadow: z.enum(['preset', 'none', 'soft', 'strong']),
    density: z.number().int().min(80).max(125)
  })
  .strict();

const v2Schema = legacyAdminThemeSchema
  .extend({
    schemaVersion: z.literal(2),
    neutralBase: optionalHex,
    brandRegenerated: z.boolean(),
    overrides: adminOverridesSchema,
    lineHeight: z
      .object({ type: z.enum(['plus', 'time']), value: z.number().min(1).max(99), frozen: z.literal(true).optional() })
      .strict()
      .refine(v => (v.type === 'plus' ? Number.isInteger(v.value) : v.value <= 5 && Number.isInteger(v.value * 2)))
      .nullable()
  })
  .strict()
  .superRefine((profile, ctx) => {
    if (!profile.lineHeight?.frozen) return;
    for (const { label } of FONT_SIZE_TOKEN_LIST) {
      const key = label.replace('font-size', 'line-height');
      if (!Object.hasOwn(profile.overrides, key)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['overrides', key],
          message: 'Frozen height snapshot is incomplete'
        });
      }
    }
  });

export const adminThemeSchema = z.union([
  v2Schema,
  legacyAdminThemeSchema.transform(old => ({
    ...old,
    schemaVersion: 2 as const,
    neutralBase: null,
    brandRegenerated: false,
    overrides: {},
    lineHeight: null
  }))
]);

export type AdminThemeProfile = z.output<typeof adminThemeSchema>;
export const ADMIN_THEME_JSON_LIMIT = 64 * 1024;

export function defaultAdminTheme(brandInput = DEFAULT_BRAND_COLOR): AdminThemeProfile {
  return adminThemeSchema.parse({
    schemaVersion: 2,
    neutralBase: null,
    brandRegenerated: false,
    overrides: {},
    lineHeight: null,
    presetId: 'tdesign-default',
    brandInput,
    brandStrategy: 'retain-input',
    neutralLinked: false,
    success: null,
    warning: null,
    error: null,
    fontFamily: 'preset',
    fontDelta: 0,
    radius: null,
    shadow: 'preset',
    density: 100
  });
}

export function presetAdminTheme(presetId: AdminThemeProfile['presetId']): AdminThemeProfile {
  return { ...defaultAdminTheme(presetId === 'tencent-cloud' ? '#006EFF' : '#0052D9'), presetId };
}

export function parseAdminThemeJson(text: string): AdminThemeProfile {
  if (new TextEncoder().encode(text).byteLength > ADMIN_THEME_JSON_LIMIT) throw new Error('主题配置文件超过 64 KiB');
  return adminThemeSchema.parse(JSON.parse(text));
}
