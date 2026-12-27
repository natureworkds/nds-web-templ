import { sanitizeValue } from './redaction.js';
import type { AiContextProvider, NdsPluginContext } from '@nds/plugin-sdk';
import { assertAuthorizationCurrent, captureAuthorization, capabilityAllowed, guardedPluginContext, type AuthorizationProvider } from './authorization.js';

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

function filterAllowedKeys(
  raw: Record<string, unknown>,
  allowedKeys?: readonly string[]
): Record<string, unknown> {
  if (!allowedKeys?.length) return raw;
  const set = new Set(allowedKeys);
  const filtered: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(raw)) {
    if(set.has(k))Object.defineProperty(filtered,k,{value:v,enumerable:true,configurable:true,writable:true});
  }
  return filtered;
}

export function createContextHub(getAuthorization?:AuthorizationProvider) {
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
    const auth=captureAuthorization(getAuthorization,undefined,()=>undefined,()=>[]);
    const items: Record<string, Record<string, unknown>> = {};
    const timedOutIds: string[] = [];

    const tasks = [...providers.values()].filter(entry=>
      !auth.session||auth.session.allowUnclassified===true||auth.permissions.includes('context:'+entry.provider.id)
    ).map(async entry => {
      const controller = new AbortController();
      let timedOut = false;
      const abortSession=()=>controller.abort();
      auth.session?.signal?.addEventListener('abort',abortSession,{once:true});
      const timer = setTimeout(() => {
        timedOut = true;
        controller.abort();
      }, timeoutMs);

      try {
        assertAuthorizationCurrent(auth,getAuthorization);
        const ctx=auth.session?guardedPluginContext(entry.ctx,()=>assertAuthorizationCurrent(auth,getAuthorization)):entry.ctx;
        const result = await Promise.race([
          Promise.resolve(entry.provider.getContext(ctx, controller.signal)),
          new Promise<null>(resolve => {
            controller.signal.addEventListener('abort', () => resolve(null), { once: true });
          })
        ]);
        if (timedOut || controller.signal.aborted) {
          if(timedOut)timedOutIds.push(entry.provider.id);
          return;
        }
        assertAuthorizationCurrent(auth,getAuthorization);
        if(providers.get(entry.provider.id)!==entry)return;
        if (result && typeof result === 'object') {
          const whitelisted = filterAllowedKeys(result, options.allowedKeys);
          Object.defineProperty(items,entry.provider.id,{value:sanitizeValue(whitelisted,maxItemChars),enumerable:true,configurable:true,writable:true});
        }
      } catch {
        if (timedOut) timedOutIds.push(entry.provider.id);
      } finally {
        clearTimeout(timer);
        auth.session?.signal?.removeEventListener('abort',abortSession);
      }
    });

    await Promise.all(tasks);
    try{assertAuthorizationCurrent(auth,getAuthorization);}catch{return {items:{},timedOutIds:[],truncated:false};}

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
      Object.defineProperty(budgeted,id,{value:payload,enumerable:true,configurable:true,writable:true});
      used += serialized.length;
    }

    return { items: budgeted, timedOutIds, truncated };
  }

  return {
    registerProvider,
    unregisterByInstance,
    collectContext,
    listProviders: () => [...providers.keys()].filter(id=>capabilityAllowed(getAuthorization,'context:'+id))
  };
}

export type ContextHub = ReturnType<typeof createContextHub>;
