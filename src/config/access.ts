export type AccessConfig =
  | { readonly mode: 'disabled' | 'demo' }
  | { readonly mode: 'managed'; readonly origin: string; readonly snapshotPath: string; readonly logoutPath: string };

function endpoint(value: unknown, field: string): string {
  if (typeof value !== 'string' || !/^\/[A-Za-z0-9][A-Za-z0-9/_-]{0,199}$/.test(value) || value.includes('//'))
    throw new Error('Invalid access ' + field);
  return value;
}

/** Deployment owns the normalized adapter endpoint, never menu/user payloads. Missing config denies by default. */
export function parseAccessConfig(raw: unknown, origins: readonly { tag: string; allowAnonymous?: boolean }[]): AccessConfig {
  if (raw === undefined) return Object.freeze({ mode: 'disabled' });
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('Invalid access configuration');
  const value = raw as Record<string, unknown>;
  if ((value.mode === 'disabled' || value.mode === 'demo') && Object.keys(value).length === 1)
    return Object.freeze({ mode: value.mode });
  if (value.mode !== 'managed' || Object.keys(value).some(k => !['mode', 'origin', 'snapshotPath', 'logoutPath'].includes(k)))
    throw new Error('Invalid access configuration');
  if (typeof value.origin !== 'string' || !origins.some(o => o.tag === value.origin && !o.allowAnonymous))
    throw new Error('Managed access requires a non-anonymous configured origin');
  return Object.freeze({
    mode: 'managed', origin: value.origin,
    snapshotPath: endpoint(value.snapshotPath, 'snapshotPath'),
    logoutPath: endpoint(value.logoutPath, 'logoutPath')
  });
}
