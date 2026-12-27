/** Storage coordination uses only the supplied lock provider, not host settings. */
export interface StorageLockProvider {
  request<T>(name: string, callback: () => T): Promise<T>;
}
export type PersistenceCoordination = 'origin-lock' | 'single-tab';
export class ThemePersistenceCancelled extends Error {
  constructor() { super('Theme persistence scope changed'); this.name = 'ThemePersistenceCancelled'; }
}

/** One sync operation inside an origin lock, or queue within one instance without locks.
 *  The fallback does NOT provide cross-tab atomicity. Callers expose this limitation.
 */
export function createStorageCoordinator(locks: StorageLockProvider | undefined =
  typeof navigator === 'undefined' ? undefined : navigator.locks) {
  const tails = new Map<string, Promise<unknown>>();
  const coordination: PersistenceCoordination = locks ? 'origin-lock' : 'single-tab';
  function run<T>(key: string, isCurrent: () => boolean, transaction: () => T): Promise<T> {
    const guarded = () => {
      if (!isCurrent()) throw new ThemePersistenceCancelled();
      return transaction();
    };
    // Every transaction callback is synchronous. The host checks read/write failures.
    if (locks) return locks.request(key, guarded);
    const result = (tails.get(key) ?? Promise.resolve()).then(guarded);
    const settled = result.then(() => undefined, () => undefined);
    tails.set(key, settled);
    void settled.then(() => { if (tails.get(key) === settled) tails.delete(key); });
    return result;
  }
  return { run, coordination };
}
