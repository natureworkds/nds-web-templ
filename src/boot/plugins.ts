import { defineBoot } from '#q-app';
import { getActivePinia } from 'pinia';
import { getRuntimeConfig } from '../config/runtime';
import { createPluginHost } from '../plugins/host/plugin-host';
import { staticPlugins } from '../plugins/registry';

function createOriginServiceClient(serviceName: string) {
  const deployment = getRuntimeConfig();
  const origin = deployment.origins.find(o => o.tag === serviceName);
  if (!origin) throw new Error(`Unknown logical service origin: "${serviceName}"`);
  return {
    origin,
    async get<T = unknown>(path: string, init?: RequestInit): Promise<T> {
      const headers = new Headers(init?.headers);
      if (origin.authDomain === 'host-sso') {
        const token = sessionStorage.getItem('nds-access-token')?.trim();
        if (token) headers.set('Authorization', `Bearer ${token}`);
      }
      const res = await fetch(new URL(path, origin.baseURL).toString(), { ...init, headers });
      if (!res.ok) throw new Error(`HTTP ${res.status} on service "${serviceName}"`);
      return (await res.json()) as T;
    }
  };
}

export default defineBoot(async ({ app, router }) => {
  const cfg = getRuntimeConfig();
  const pinia = getActivePinia();
  if (!pinia) throw new Error('Pinia instance must be initialized before plugins boot');

  const host = createPluginHost({
    app,
    router,
    pinia,
    allowedOrigins: cfg.allowedPluginOrigins,
    hostCapabilities: cfg.hostCapabilities,
    getServiceClient: createOriginServiceClient
  });
  app.provide('nds-plugin-host', host);
  (window as unknown as Record<string, unknown>).__NDS_PLUGIN_HOST__ = host;

  if (staticPlugins.length > 0) {
    await host.installBatch(staticPlugins);
  }

  const cleanup = () => {
    void host.disposeAll();
  };
  app.onUnmount(cleanup);
  if (import.meta.hot) import.meta.hot.dispose(cleanup);
});
