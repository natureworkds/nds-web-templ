import { parseAssetPolicy, LOCAL_ASSET_POLICY, type AssetPolicy } from '@nds/theme-runtime/assets';
import { parseNavigationResources, EMPTY_NAVIGATION_RESOURCES, type NavigationResources } from './navigation-resources';
import { parseAccessConfig, type AccessConfig } from './access';
import type { OriginConfig } from 'quasar-app-extension-nds-request-api';

export interface DeploymentOriginConfig extends OriginConfig {
  readonly authDomain?: string;
  readonly refreshStrategy?: 'host' | 'none';
  readonly allowAnonymous?: boolean;
}

export interface DeploymentConfig {
  readonly origins: readonly DeploymentOriginConfig[];
  readonly requestDemo: boolean;
  readonly access: AccessConfig;
  readonly allowedPluginOrigins: readonly string[];
  readonly hostCapabilities: readonly string[];
  readonly assetPolicy: AssetPolicy;
  readonly navigationResources: NavigationResources;
}

const ALLOWED_ROOT_KEYS = new Set(['origins', 'requestDemo', 'allowedPluginOrigins', 'hostCapabilities', 'assetPolicy', 'navigationResources', 'access']);
const ALLOWED_ORIGIN_KEYS = new Set([
  'tag',
  'baseURL',
  'timeoutMs',
  'authDomain',
  'refreshStrategy',
  'allowAnonymous'
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export function parseDeploymentConfig(value: unknown, applicationBaseURL = window.location.origin + '/'): DeploymentConfig {
  if (!isRecord(value) || Object.keys(value).some(key => !ALLOWED_ROOT_KEYS.has(key))) {
    throw new Error('config.js contains unsupported root keys');
  }
  if (!Array.isArray(value.origins) || !value.origins.length) {
    throw new Error('config.js requires at least one origin');
  }
  if (value.requestDemo !== undefined && typeof value.requestDemo !== 'boolean') {
    throw new Error('requestDemo must be a boolean');
  }
  const tags = new Set<string>();
  const origins = value.origins.map((origin: unknown): DeploymentOriginConfig => {
    if (!isRecord(origin) || Object.keys(origin).some(key => !ALLOWED_ORIGIN_KEYS.has(key))) {
      throw new Error('Deployment origin contains unsupported fields');
    }
    if (typeof origin.tag !== 'string' || !origin.tag.trim() || tags.has(origin.tag)) {
      throw new Error('Deployment origin tags must be nonempty and unique');
    }
    if (typeof origin.baseURL !== 'string' || !origin.baseURL.trim()) {
      throw new Error('baseURL is required');
    }
    const url = new URL(origin.baseURL, window.location.origin);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash) {
      throw new Error('baseURL must be an HTTP(S) address without credentials, query, or hash');
    }
    if (
      origin.timeoutMs !== undefined &&
      (typeof origin.timeoutMs !== 'number' || !Number.isSafeInteger(origin.timeoutMs) || origin.timeoutMs <= 0)
    ) {
      throw new Error('timeoutMs must be a positive safe integer');
    }
    tags.add(origin.tag);
    return Object.freeze({
      tag: origin.tag,
      baseURL: url.href,
      ...(origin.timeoutMs === undefined ? {} : { timeoutMs: origin.timeoutMs }),
      ...(typeof origin.authDomain === 'string' ? { authDomain: origin.authDomain } : {}),
      ...(origin.refreshStrategy === 'host' || origin.refreshStrategy === 'none'
        ? { refreshStrategy: origin.refreshStrategy }
        : {}),
      ...(typeof origin.allowAnonymous === 'boolean' ? { allowAnonymous: origin.allowAnonymous } : {})
    });
  });

  const allowedPluginOrigins = Array.isArray(value.allowedPluginOrigins)
    ? value.allowedPluginOrigins.filter((v): v is string => typeof v === 'string')
    : [];
  const hostCapabilities = Array.isArray(value.hostCapabilities)
    ? value.hostCapabilities.filter((v): v is string => typeof v === 'string')
    : ['canvas-webgl', 'web-worker', 'storage-indexeddb'];

  // Optional assets are not an application startup dependency. Reject invalid remote policy,
  // log a redacted diagnostic, and retain the complete local resource set.
  let assetPolicy = LOCAL_ASSET_POLICY;
  try { assetPolicy = parseAssetPolicy(value.assetPolicy, applicationBaseURL); }
  catch { console.warn('Invalid assetPolicy; using local theme resources'); }

  let navigationResources = EMPTY_NAVIGATION_RESOURCES;
  try { navigationResources = parseNavigationResources(value.navigationResources, applicationBaseURL); }
  catch { console.warn('Invalid navigationResources; external navigation disabled'); }

  return Object.freeze({
    origins: Object.freeze(origins),
    requestDemo: value.requestDemo === true,
    access: parseAccessConfig(value.access, origins),
    allowedPluginOrigins: Object.freeze(allowedPluginOrigins),
    hostCapabilities: Object.freeze(hostCapabilities),
    assetPolicy,
    navigationResources
  });
}
