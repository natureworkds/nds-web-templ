import type { AssetEntry, AssetPolicy } from './asset-policy.js';
export { parseAssetPolicy, LOCAL_ASSET_POLICY, type AssetPolicy, type AssetEntry, type AssetMime } from './asset-policy.js';

const MAX_TASKS = 32;
const MAX_BYTES = 8 * 1024 * 1024;
export const REMOTE_BRAND_FONT = 'NDSRemoteBrand';

type Resolved = { kind: 'image'; url: string; bytes: number } | { kind: 'font'; face: FontFace; bytes: number };
export type AssetFailure = 'timeout-or-cancelled' | 'invalid-content' | 'size-limit' | 'integrity' | 'budget' | 'network';
class AssetRejected extends Error { constructor(readonly reason: AssetFailure) { super(reason); } }
export interface AssetResolverOptions {
  fetch?: typeof fetch;
  document?: Document;
  onFailure?: (id: string, reason: AssetFailure) => void;
}
export interface AssetResolver {
  image(id: string): Promise<string | null>;
  loadBrandFont(): Promise<boolean>;
  dispose(): void;
}

async function readBounded(response: Response, limit: number, abort: AbortController): Promise<Uint8Array<ArrayBuffer>> {
  const size = Number(response.headers.get('content-length') ?? '0');
  if (size > limit) { abort.abort(); throw new AssetRejected('size-limit'); }
  if (!response.body) throw new Error('No asset content');
  const reader = response.body.getReader();
  const parts: Uint8Array[] = [];
  let total = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > limit) { abort.abort(); throw new AssetRejected('size-limit'); }
      parts.push(value);
    }
  } finally { reader.releaseLock(); }
  if (!total) throw new Error('Empty asset');
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) { bytes.set(part, offset); offset += part.byteLength; }
  return bytes;
}
function hasPrefix(bytes: Uint8Array, signature: readonly number[], offset = 0) {
  return signature.every((v, i) => bytes[offset + i] === v);
}
function validateSVG(bytes: Uint8Array) {
  const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  if (/<!DOCTYPE|<!ENTITY/i.test(text)) throw new Error('SVG entities forbidden');
  const xml = new DOMParser().parseFromString(text, 'image/svg+xml');
  if (xml.documentElement.localName !== 'svg' || xml.documentElement.namespaceURI !== 'http://www.w3.org/2000/svg' || xml.querySelector('parsererror')) throw new Error('Malformed SVG');
  for (const node of Array.from(xml.querySelectorAll('*'))) {
    if (['script','foreignobject','iframe','object','embed','style','animate','set','animatetransform','animatemotion'].includes(node.localName.toLowerCase()))
      throw new Error('Active SVG content forbidden');
    for (const attr of Array.from(node.attributes)) {
      const name = attr.localName.toLowerCase(), value = attr.value.trim();
      if (name.startsWith('on') || ((name === 'href' || name === 'src') && !value.startsWith('#')))
        throw new Error('External SVG reference forbidden');
      if (/url\s*\(/i.test(value.replace(/url\s*\(\s*['"]?#[\w.-]+['"]?\s*\)/gi, '')))
        throw new Error('External SVG URL forbidden');
      if (/@import|javascript:/i.test(value)) throw new Error('Active SVG reference forbidden');
    }
  }
}
async function verify(bytes: Uint8Array<ArrayBuffer>, entry: AssetEntry) {
  if (entry.sha256) {
    if (!globalThis.crypto?.subtle) throw new AssetRejected('integrity');
    const actual = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), n => n.toString(16).padStart(2,'0')).join('');
    if (actual !== entry.sha256) throw new AssetRejected('integrity');
  }
  switch (entry.mime) {
    case 'image/svg+xml': validateSVG(bytes); return;
    case 'image/png': if (hasPrefix(bytes,[137,80,78,71,13,10,26,10])) return; break;
    case 'image/jpeg': if (hasPrefix(bytes,[255,216,255])) return; break;
    case 'image/webp': if (hasPrefix(bytes,[82,73,70,70]) && hasPrefix(bytes,[87,69,66,80],8)) return; break;
    case 'font/woff2': if (hasPrefix(bytes,[119,79,70,50])) return; break;
    case 'font/woff': if (hasPrefix(bytes,[119,79,70,70])) return; break;
  }
  throw new Error('Asset format mismatch');
}
function withAbort<T>(promise: Promise<T>, signal: AbortSignal): Promise<T> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) { reject(new Error('Asset cancelled')); return; }
    const cancel = () => reject(new Error('Asset cancelled'));
    signal.addEventListener('abort', cancel, { once: true });
    promise.then(resolve, reject).finally(() => signal.removeEventListener('abort', cancel));
  });
}

/** One bounded resolver per theme/product/user scope. Local fallback remains caller-owned. */
export function createAssetResolver(policy: AssetPolicy, options: AssetResolverOptions = {}): AssetResolver {
  const doc = options.document ?? (typeof document === 'undefined' ? undefined : document);
  const request = options.fetch ?? globalThis.fetch;
  const tasks = new Map<string, Promise<Resolved | null>>();
  const controllers = new Set<AbortController>();
  const resources = new Set<Resolved>();
  let acceptedBytes = 0, reservedBytes = 0, disposed = false;
  const fail = (id: string, reason: AssetFailure) => {
    try { options.onFailure?.(id, reason); } catch { /* feedback must not break local fallback */ }
  };

  function load(id: string, kind: AssetEntry['kind']): Promise<Resolved | null> {
    if (disposed || !doc || !request || policy.mode === 'local') return Promise.resolve(null);
    const entry = policy.resources[id];
    if (!entry || entry.kind !== kind) return Promise.resolve(null);
    const existing = tasks.get(id);
    if (existing) return existing;
    if (tasks.size >= MAX_TASKS || reservedBytes + acceptedBytes + entry.maxBytes > MAX_BYTES) {
      fail(id, 'budget');
      return Promise.resolve(null);
    }
    reservedBytes += entry.maxBytes;
    const abort = new AbortController();
    controllers.add(abort);
    const timer = setTimeout(() => abort.abort(), policy.timeoutMs);
    const task = (async (): Promise<Resolved | null> => {
      let provisional: string | undefined;
      let reason: AssetFailure = 'network';
      try {
        const url = new URL(policy.version + '/' + entry.path, policy.baseURL);
        if (!policy.allowedOrigins.includes(url.origin) || !url.href.startsWith(policy.baseURL)) throw new Error('Asset URL denied');
        const response = await request(url, { mode: 'cors', credentials: 'omit', redirect: 'error', signal: abort.signal });
        if (!response.ok || response.redirected) throw new Error('Asset response denied');
        reason = 'invalid-content';
        if (response.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase() !== entry.mime) throw new Error('Asset MIME mismatch');
        const bytes = await readBounded(response, entry.maxBytes, abort);
        await verify(bytes, entry);
        if (disposed || abort.signal.aborted) return null;
        let result: Resolved;
        if (entry.kind === 'image') {
          provisional = URL.createObjectURL(new Blob([bytes], { type: entry.mime }));
          const img = doc.createElement('img');
          img.src = provisional;
          await withAbort(img.decode(), abort.signal);
          if (disposed || abort.signal.aborted) return null;
          result = { kind: 'image', url: provisional, bytes: bytes.byteLength };
          provisional = undefined;
        } else {
          if (typeof FontFace !== 'function' || !doc.fonts) throw new Error('FontFace unavailable');
          const face = new FontFace(REMOTE_BRAND_FONT, bytes.buffer);
          await withAbort(face.load(), abort.signal);
          if (disposed || abort.signal.aborted) return null;
          doc.fonts.add(face);
          result = { kind: 'font', face, bytes: bytes.byteLength };
        }
        resources.add(result);
        acceptedBytes += result.bytes;
        return result;
      } catch (error) {
        if (!disposed) fail(id, error instanceof AssetRejected ? error.reason : abort.signal.aborted ? 'timeout-or-cancelled' : reason);
        return null;
      } finally {
        if (provisional) URL.revokeObjectURL(provisional);
        clearTimeout(timer); controllers.delete(abort); reservedBytes -= entry.maxBytes;
      }
    })();
    tasks.set(id, task);
    return task;
  }
  async function image(id: string) {
    const result = await load(id, 'image');
    return !disposed && result?.kind === 'image' ? result.url : null;
  }
  async function loadBrandFont() {
    const result = await load('font.brand', 'font');
    return !disposed && result?.kind === 'font';
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    for (const controller of controllers) controller.abort();
    for (const value of resources) {
      if (value.kind === 'image') URL.revokeObjectURL(value.url);
      else doc?.fonts.delete(value.face);
    }
    tasks.clear(); resources.clear();
  }
  return { image, loadBrandFont, dispose };
}
