import { defineBoot } from '#q-app';
import { getActivePinia } from 'pinia';
import { getRuntimeConfig } from '../config/runtime';
import { createPluginHost } from '../plugins/host/plugin-host';
import { staticPlugins } from '../plugins/registry';

export default defineBoot(async ({ app, router }) => {
  const cfg = getRuntimeConfig();
  const pinia = getActivePinia();
  if (!pinia) throw new Error('Pinia instance must be initialized before plugins boot');
  const host = createPluginHost({
    app,
    router,
    pinia,
    allowedOrigins: cfg.allowedPluginOrigins,
    hostCapabilities: cfg.hostCapabilities
  });
  app.provide('nds-plugin-host', host);

  for (const plugin of staticPlugins) {
    await host.installPlugin(plugin);
  }

  const cleanup = () => {
    void host.disposeAll();
  };
  app.onUnmount(cleanup);
  if (import.meta.hot) import.meta.hot.dispose(cleanup);
});
