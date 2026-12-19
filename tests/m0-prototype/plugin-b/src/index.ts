import { defineNdsPlugin } from '@nds/plugin-sdk';
import DispatchPanel from './components/DispatchPanel.vue';
import { pluginBRuntime } from './runtime';

export default defineNdsPlugin({
  id: 'nds-plugin-dispatch',
  version: '1.0.0',
  shells: ['admin'],
  slots: {
    'dispatch-panel': DispatchPanel
  },
  install(ctx) {
    pluginBRuntime.ctx = ctx;
    ctx.events.on('map.moved', payload => {
      pluginBRuntime.onMoved?.(payload);
    });
    ctx.onDispose(() => {
      pluginBRuntime.ctx = null;
      pluginBRuntime.onMoved = null;
    });
  }
});
