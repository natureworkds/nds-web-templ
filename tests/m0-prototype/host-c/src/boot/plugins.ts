import { defineBoot } from '#q-app';
import { createM0PluginHost } from '../plugins/host/plugin-host';

export default defineBoot(({ app, router, store }) => {
  const host = createM0PluginHost({ app, router, pinia: store });
  app.provide('nds-m0-plugin-host', host);
  app.onUnmount(() => {
    void host.disposeAll();
  });
});
