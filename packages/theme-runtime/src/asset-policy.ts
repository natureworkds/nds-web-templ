/** Deployment-owned policy; no URLs or CSS in a ThemeProfile. */
export type AssetMime = 'image/svg+xml' | 'image/png' | 'image/webp' | 'image/jpeg' | 'font/woff2' | 'font/woff';
export interface AssetEntry {
  readonly kind: 'image' | 'font';
  readonly path: string;
  readonly mime: AssetMime;
  readonly sha256?: string;
  readonly maxBytes: number;
}
export type AssetPolicy =
  | Readonly<{ mode: 'local' }>
  | Readonly<{
      mode: 'remote' | 'hybrid';
      version: string;
      baseURL: string;
      allowedOrigins: readonly string[];
      timeoutMs: number;
      resources: Readonly<Record<string, AssetEntry>>;
    }>;
export const LOCAL_ASSET_POLICY: AssetPolicy = Object.freeze({ mode: 'local' });
const images = new Set(['image/svg+xml', 'image/png', 'image/webp', 'image/jpeg']);
const fonts = new Set(['font/woff2', 'font/woff']);
const idPattern = /^(?:studio|menu)\.[a-z0-9][a-z0-9.-]{0,62}$|^logo\.(?:light|dark|compact)$|^font\.brand$/;
const segmentPattern = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;

function record(value: unknown, keys: readonly string[], label: string): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).some(k => !keys.includes(k))) {
    throw new Error('Invalid assetPolicy ' + label);
  }
  return value as Record<string, unknown>;
}
function allowedURL(url: URL, origin: string) {
  return (url.protocol === 'https:' || (url.protocol === 'http:' && url.origin === origin)) &&
    !url.username && !url.password && !url.search && !url.hash;
}
function integer(value: unknown, min: number, max: number, fallback: number): number {
  if (value === undefined) return fallback;
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < min || value > max)
    throw new Error('Invalid assetPolicy limit');
  return value;
}
export function parseAssetPolicy(input: unknown, applicationBaseURL: string): AssetPolicy {
  if (input === undefined) return LOCAL_ASSET_POLICY;
  const raw = record(input, ['mode', 'version', 'baseURL', 'allowedOrigins', 'timeoutMs', 'resources'], 'root');
  if (raw.mode === 'local') {
    record(input, ['mode'], 'local policy');
    return LOCAL_ASSET_POLICY;
  }
  if (raw.mode !== 'remote' && raw.mode !== 'hybrid') throw new Error('Invalid assetPolicy mode');
  const application = new URL(applicationBaseURL);
  if (!['http:', 'https:'].includes(application.protocol)) throw new Error('Invalid application asset origin');
  if (typeof raw.version !== 'string' || !segmentPattern.test(raw.version)) throw new Error('Invalid assetPolicy version');
  if (!Array.isArray(raw.allowedOrigins) || !raw.allowedOrigins.length || raw.allowedOrigins.length > 16)
    throw new Error('Invalid assetPolicy allowedOrigins');
  const allowedOrigins = raw.allowedOrigins.map(value => {
    if (typeof value !== 'string') throw new Error('Invalid assetPolicy origin');
    const url = new URL(value);
    if (!allowedURL(url, application.origin) || url.pathname !== '/') throw new Error('Asset origin must be exact HTTPS or same-origin HTTP');
    return url.origin;
  });
  if (typeof raw.baseURL !== 'string' || /[\\%?#]|(?:^|\/)\.\.?(?:\/|$)/.test(raw.baseURL))
    throw new Error('Invalid assetPolicy baseURL');
  const base = new URL(raw.baseURL, application);
  if (!allowedURL(base, application.origin) || !allowedOrigins.includes(base.origin))
    throw new Error('Asset base origin not allowed');
  if (!base.pathname.endsWith('/')) base.pathname += '/';
  if (!raw.resources || typeof raw.resources !== 'object' || Array.isArray(raw.resources))
    throw new Error('Invalid assetPolicy resources');
  const entries = Object.entries(raw.resources);
  if (entries.length > 64) throw new Error('Too many asset resources');
  const resources: Record<string, AssetEntry> = Object.create(null);
  for (const [id, value] of entries) {
    if (!idPattern.test(id)) throw new Error('Invalid semantic asset ID');
    const item = record(value, ['kind', 'path', 'mime', 'sha256', 'maxBytes'], 'resource');
    if (item.kind !== 'image' && item.kind !== 'font') throw new Error('Invalid asset kind');
    if ((id === 'font.brand') !== (item.kind === 'font')) throw new Error('Asset kind does not match ID');
    const kinds = item.kind === 'font' ? fonts : images;
    if (typeof item.mime !== 'string' || !kinds.has(item.mime)) throw new Error('Invalid asset MIME');
    if (typeof item.path !== 'string' || item.path.length > 512 || !item.path.split('/').every(p => segmentPattern.test(p)))
      throw new Error('Invalid asset relative path');
    if (item.sha256 !== undefined && (typeof item.sha256 !== 'string' || !/^[a-f\d]{64}$/i.test(item.sha256)))
      throw new Error('Invalid asset digest');
    if ((item.kind === 'font' || id.startsWith('logo.')) && !item.sha256)
      throw new Error('Brand logo and font require SHA-256');
    const limit = item.kind === 'font' ? 2 * 1024 * 1024 : 256 * 1024;
    resources[id] = Object.freeze({
      kind: item.kind, path: item.path, mime: item.mime as AssetMime,
      maxBytes: integer(item.maxBytes, 1, limit, limit),
      ...(typeof item.sha256 === 'string' ? { sha256: item.sha256.toLowerCase() } : {})
    });
  }
  return Object.freeze({
    mode: raw.mode, version: raw.version, baseURL: base.href,
    allowedOrigins: Object.freeze([...new Set(allowedOrigins)]),
    timeoutMs: integer(raw.timeoutMs, 100, 10000, 2000),
    resources: Object.freeze(resources)
  });
}
