import { z } from 'zod';

const hex = z
  .string()
  .regex(/^#[0-9a-fA-F]{6}$/)
  .transform(v => v.toUpperCase());
const optionalHex = hex.nullable();
export const adminThemeSchema = z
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

export type AdminThemeProfile = z.infer<typeof adminThemeSchema>;

export function defaultAdminTheme(brandInput = '#0052D9'): AdminThemeProfile {
  return adminThemeSchema.parse({
    schemaVersion: 1,
    presetId: 'tdesign-default',
    brandInput,
    brandStrategy: 'recommended',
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
  if (text.length > 8192) throw new Error('主题配置文件超过 8 KiB');
  return adminThemeSchema.parse(JSON.parse(text));
}
