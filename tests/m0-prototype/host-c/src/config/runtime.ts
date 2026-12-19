export interface M0OriginPolicy {
  tag: string;
  baseURL: string;
  authDomain: 'host-sso' | string;
  refreshStrategy?: 'host' | 'none';
  allowAnonymous?: boolean;
}

export interface M0RuntimeConfig {
  origins: M0OriginPolicy[];
  pluginCdnBase: string;
  aiSseBase: string;
  allowedPluginOrigins: string[];
  hostCapabilities: string[];
}

declare global {
  interface Window {
    __NDS_M0_CONFIG__?: M0RuntimeConfig;
  }
}

let cachedConfig: M0RuntimeConfig | null = null;

export function initM0RuntimeConfig(): M0RuntimeConfig {
  const raw = window.__NDS_M0_CONFIG__;
  if (!raw || !Array.isArray(raw.origins)) {
    throw new Error('Missing window.__NDS_M0_CONFIG__ in public/config.js');
  }
  cachedConfig = raw;
  return raw;
}

export function getM0RuntimeConfig(): M0RuntimeConfig {
  if (!cachedConfig) return initM0RuntimeConfig();
  return cachedConfig;
}
