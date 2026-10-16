import { defineBoot } from '#q-app';
import { destroyNdsRequest, initNdsRequest } from 'quasar-app-extension-nds-request-api';
import { getRuntimeConfig, showConfigurationError } from '../config/runtime';
export default defineBoot(async ({ app }) => {
  try {
    const instance = await initNdsRequest({
      ...getRuntimeConfig(),
      // Component providers mount later. Resolve feedback lazily when a real request fails.
      onError: error => {
        window.$message?.error(error instanceof Error ? error.message : '请求失败');
      }
    });
    app.provide('nds-request', instance);
    app.onUnmount(destroyNdsRequest);
    if (import.meta.hot) import.meta.hot.dispose(destroyNdsRequest);
  } catch (error) {
    showConfigurationError(error);
    throw error;
  }
});
