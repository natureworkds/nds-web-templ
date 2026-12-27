import type { AiContextProvider, NdsPluginContext } from '@nds/plugin-sdk';

export interface ContextCollectOptions {
  timeoutMs?: number;
  maxItemChars?: number;
  maxTotalChars?: number;
  allowedKeys?: readonly string[];
}

export interface CollectedContextResult {
  items: Record<string, Record<string, unknown>>;
  timedOutIds: string[];
  truncated: boolean;
}

interface RegisteredProvider {
  provider: AiContextProvider;
  ownerId: string;
  instanceId: string;
  ctx: NdsPluginContext;
}

const SENSITIVE_KEY_RE = /(?:token|password|passwd|secret|authorization|cookie|api[-_]?key|access[-_]?key|id[-_]?card|phone|mobile)/iu;
const BEARER_VALUE_RE = /\bBearer\s+[A-Za-z0-9._~+/=-]+/giu;
const CN_PHONE_RE = /\b1[3-9]\d{9}\b/gu;

function sanitizeValue(value: unknown, maxItemChars: number, depth = 0): unknown {
  if (depth > 4) return '[MAX_DEPTH]';
  if (typeof value === 'string') {
    const masked = value.replace(BEARER_VALUE_RE, 'Bearer [REDACTED]').replace(CN_PHONE_RE, '[REDACTED_PHONE]');
    return masked.length > maxItemChars ? `${masked.slice(0, maxItemChars)}...[TRUNCATED]` : masked;
  }
  if (Array.isArray(value)) {
    return value.slice(0, 30).map(item => sanitizeValue(item, maxItemChars, depth + 1));
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = SENSITIVE_KEY_RE.test(k) ? '[REDACTED]' : sanitizeValue(v, maxItemChars, depth + 1);
    }
    return out;
  }
  return value;
}

function filterAllowedKeys(
  raw: Record<string, unknown>,
  allowedKeys?: readonly string[]
): Record<string, unknown> {
  if (!allowedKeys?.length) return raw;
  const set = new Set(allowedKeys);
  const filtered: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (set.has(k)) filtered[k] = v;
  }
  return filtered;
}

export function createContextHub() {
  const providers = new Map<string, RegisteredProvider>();

  function registerProvider(
    provider: AiContextProvider,
    ownerId: string,
    instanceId: string,
    ctx: NdsPluginContext
  ): () => void {
    const id = provider.id;
    const existing = providers.get(id);
    if (existing && existing.ownerId !== ownerId) {
      throw new Error(`AI context provider conflict: "${id}" is already owned by "${existing.ownerId}"`);
    }
    providers.set(id, { provider, ownerId, instanceId, ctx });
    return () => {
      if (providers.get(id)?.instanceId !== instanceId) return;
      if (existing) providers.set(id, existing);
      else providers.delete(id);
    };
  }

  function unregisterByInstance(instanceId: string) {
    for (const [id, entry] of providers.entries()) {
      if (entry.instanceId === instanceId) providers.delete(id);
    }
  }

  async function collectContext(options: ContextCollectOptions = {}): Promise<CollectedContextResult> {
    const timeoutMs = options.timeoutMs ?? 300;
    const maxItemChars = options.maxItemChars ?? 1024;
    const maxTotalChars = options.maxTotalChars ?? 8192;
    const items: Record<string, Record<string, unknown>> = {};
    const timedOutIds: string[] = [];

    const tasks = [...providers.values()].map(async entry => {
      const controller = new AbortController();
      let timedOut = false;
      const timer = setTimeout(() => {
        timedOut = true;
        controller.abort();
      }, timeoutMs);

      try {
        const result = await Promise.race([
          Promise.resolve(entry.provider.getContext(entry.ctx, controller.signal)),
          new Promise<null>(resolve => {
            controller.signal.addEventListener('abort', () => resolve(null), { once: true });
          })
        ]);
        if (timedOut || controller.signal.aborted) {
          timedOutIds.push(entry.provider.id);
          return;
        }
        if (result && typeof result === 'object') {
          const whitelisted = filterAllowedKeys(result, options.allowedKeys);
          items[entry.provider.id] = sanitizeValue(whitelisted, maxItemChars) as Record<string, unknown>;
        }
      } catch {
        if (timedOut) timedOutIds.push(entry.provider.id);
      } finally {
        clearTimeout(timer);
      }
    });

    await Promise.all(tasks);

    // Total character budget truncation (R19)
    let truncated = false;
    let used = 0;
    const budgeted: Record<string, Record<string, unknown>> = {};
    for (const [id, payload] of Object.entries(items)) {
      const serialized = JSON.stringify(payload);
      if (used + serialized.length > maxTotalChars) {
        truncated = true;
        break;
      }
      budgeted[id] = payload;
      used += serialized.length;
    }

    return { items: budgeted, timedOutIds, truncated };
  }

  return {
    registerProvider,
    unregisterByInstance,
    collectContext,
    listProviders: () => [...providers.keys()]
  };
}

export type ContextHub = ReturnType<typeof createContextHub>;
