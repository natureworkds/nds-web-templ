import type { OriginConfig } from 'quasar-app-extension-nds-request-api';

/** Deployment JSON is intentionally smaller than the SDK configuration with callable policies. */
export interface DeploymentConfig {
  readonly origins: readonly OriginConfig[];
  readonly requestDemo: boolean;
}
function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}
export function parseDeploymentConfig(value: unknown): DeploymentConfig {
  if (!record(value) || Object.keys(value).some(key => !['origins', 'requestDemo'].includes(key)))
    throw new Error('config.js requires origins and optional requestDemo');
  if (!Array.isArray(value.origins) || !value.origins.length) throw new Error('config.js requires at least one origin');
  if (value.requestDemo !== undefined && typeof value.requestDemo !== 'boolean')
    throw new Error('requestDemo must be a boolean');
  const tags = new Set<string>();
  const origins = value.origins.map((origin: unknown): OriginConfig => {
    if (!record(origin) || Object.keys(origin).some(key => !['tag', 'baseURL', 'timeoutMs'].includes(key)))
      throw new Error('Deployment origins accept tag, baseURL and optional timeoutMs');
    if (typeof origin.tag !== 'string' || !origin.tag.trim() || tags.has(origin.tag))
      throw new Error('Deployment origin tags must be nonempty and unique');
    if (typeof origin.baseURL !== 'string' || !origin.baseURL.trim()) throw new Error('baseURL is required');
    const url = new URL(origin.baseURL, window.location.origin);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash)
      throw new Error('baseURL must be an HTTP(S) address or host proxy path without credentials/query/hash');
    if (
      origin.timeoutMs !== undefined &&
      (typeof origin.timeoutMs !== 'number' || !Number.isSafeInteger(origin.timeoutMs) || origin.timeoutMs <= 0)
    )
      throw new Error('timeoutMs must be a positive safe integer');
    tags.add(origin.tag);
    return Object.freeze({
      tag: origin.tag,
      baseURL: url.href,
      ...(origin.timeoutMs === undefined ? {} : { timeoutMs: origin.timeoutMs })
    });
  });
  return Object.freeze({ origins: Object.freeze(origins), requestDemo: value.requestDemo === true });
}
