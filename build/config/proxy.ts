import type { ProxyOptions } from 'vite';

export function createViteProxy(env: Env.ImportMeta, enable: boolean): Record<string, ProxyOptions> | undefined {
  if (!enable || env.VITE_HTTP_PROXY !== 'Y' || !env.VITE_SERVICE_BASE_URL) return undefined;
  return {
    '/api': {
      target: env.VITE_SERVICE_BASE_URL,
      changeOrigin: true
    }
  };
}
