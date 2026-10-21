import { defineBoot } from '#q-app';
import { destroyNdsRequest, initNdsRequest } from 'quasar-app-extension-nds-request-api';
import { getRuntimeConfig, showConfigurationError } from '../config/runtime';
export default defineBoot(async ({ app }) => {
  try {
    const runtimeConfig = getRuntimeConfig();
    const config = import.meta.env.DEV
      ? {
          ...runtimeConfig,
          origins: [
            ...runtimeConfig.origins,
            {
              tag: 'ruoyi-local',
              name: 'RuoYi local validation',
              baseURL: import.meta.env.VITE_RUOYI_API_BASE_URL || 'http://127.0.0.1:8080/',
              timeout: 30000
            }
          ],
          auth: {
            provider: () => {
              const token = localStorage.getItem('ruoyi-token')?.trim();
              return token ? { Authorization: token } : undefined;
            },
            inheritOrigins: ['ruoyi-local']
          }
        }
      : runtimeConfig;
    const instance = await initNdsRequest({
      ...config,
      // Component providers mount later. Resolve feedback lazily when a real request fails.
      onError: error => {
        window.$message?.error(error instanceof Error ? error.message : '请求失败');
      }
    });
    app.provide('nds-request', instance);
    if (import.meta.env.DEV) {
      const { createRuoyiLocalApi } = await import('../pages/home/api');
      app.provide('ruoyi-local-api', createRuoyiLocalApi(instance, { origin: 'ruoyi-local' }));
    }
    app.onUnmount(destroyNdsRequest);
    if (import.meta.hot) import.meta.hot.dispose(destroyNdsRequest);
  } catch (error) {
    showConfigurationError(error);
    throw error;
  }
});
