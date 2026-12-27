import type { AccessState, AuthAdapter, RouteGrant, TrustedPageRegistry, TrustedTarget } from './contracts.js';
import { normalizeAccessSnapshot } from './snapshot.js';
import { grant, grantKey } from './validation.js';

export interface AccessRuntime {
  readonly state: AccessState;
  subscribe(listener: (state: AccessState) => void): () => void;
  refresh(): Promise<AccessState>;
  replaceAdapter(adapter: AuthAdapter): Promise<AccessState>;
  logout(): Promise<void>;
  dispose(): void;
  can(permission: string): boolean;
  resolve(target: RouteGrant): TrustedTarget | undefined;
}

/** Single authorization epoch for initialization, refresh, account change and logout. */
export function createAccessRuntime(registry: TrustedPageRegistry, initialAdapter: AuthAdapter): AccessRuntime {
  let current: AccessState = Object.freeze({ status: 'idle', epoch: 0, snapshot: null });
  let adapter = initialAdapter;
  let disposed=false;
  let pending: AbortController | undefined;
  const loggingOut = new Set<AuthAdapter>();
  const closed = new WeakSet<AuthAdapter>();
  const listeners = new Set<(state: AccessState) => void>();
  let permissions = new Set<string>();
  let grants = new Set<string>();

  function publish(state: AccessState) {
    current = Object.freeze(state);
    permissions = new Set(state.snapshot?.permissions);
    grants = new Set(state.snapshot?.routeGrants.map(grantKey));
    for (const listener of [...listeners]) {
      if (current !== state) break;
      if (!listeners.has(listener)) continue;
      // A consumer's observer cannot prevent revocation or corrupt the authorization state.
      try { listener(current); } catch { /* observer owns its error handling */ }
    }
  }

  function invalidate(status: 'loading' | 'anonymous') {
    const old = pending;
    pending = undefined;
    const epoch = current.epoch + 1;
    publish({ status, epoch, snapshot: null });
    old?.abort();
    return epoch;
  }

  async function refresh(): Promise<AccessState> {
    if(disposed)return current;
    const source = adapter;
    const epoch = invalidate(closed.has(source) || loggingOut.has(source) ? 'anonymous' : 'loading');
    if (closed.has(source) || loggingOut.has(source) || current.epoch !== epoch || adapter !== source) return current;
    const controller = new AbortController();
    pending = controller;
    const active = () => current.epoch === epoch && pending === controller && adapter === source;
    try {
      const input = await source.load(controller.signal);
      if (!active()) return current;
      const snapshot = normalizeAccessSnapshot(input, registry);
      if (active()) publish({ status: 'ready', epoch, snapshot });
    } catch {
      if (active()) publish({ status: 'error', epoch, snapshot: null });
    } finally {
      if (pending === controller) pending = undefined;
    }
    return current;
  }

  return Object.freeze({
    get state() { return current; },
    subscribe(listener: (state: AccessState) => void) {
      if(disposed)return ()=>{};
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    refresh,
    replaceAdapter(next: AuthAdapter) {
      if(disposed)return Promise.resolve(current);
      adapter = next;
      if (!loggingOut.has(next)) closed.delete(next);
      return refresh();
    },
    async logout() {
      if(disposed)return;
      const source = adapter;
      if (loggingOut.has(source)) return;
      loggingOut.add(source);
      closed.add(source);
      invalidate('anonymous');
      try { await source.logout(); }
      finally { loggingOut.delete(source); }
    },
    dispose() {
      if(disposed)return;
      disposed=true;
      closed.add(adapter);
      invalidate('anonymous');
      listeners.clear();
    },
    can(permission: string) { return permissions.has(permission); },
    resolve(target: RouteGrant) {
      try {
        const safe = grant(target);
        return grants.has(grantKey(safe)) ? registry.resolve(safe) : undefined;
      } catch { return undefined; }
    }
  });
}
