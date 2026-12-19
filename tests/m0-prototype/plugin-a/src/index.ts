import { ref as vueRef } from 'vue';
import { createPinia } from 'pinia';
import { createRouter } from 'vue-router';
import { Button as TDesignButton } from 'tdesign-vue-next';
import { defineNdsPlugin, SDK_RUNTIME_IDENTITY } from '@nds/plugin-sdk';
import './styles/plugin-a.less';
import MapCanvas from './components/MapCanvas.vue';
import { mapState, pluginVersion } from './state';

export default defineNdsPlugin({
  id: 'nds-plugin-map',
  version: pluginVersion,
  shells: ['admin', 'screen'],
  slots: {
    'map-canvas': MapCanvas
  },
  actions: [
    {
      name: 'map.flyTo',
      description: 'Fly map viewport to target coordinates',
      risk: 'read',
      allowedCallers: ['user', 'plugin', 'ai'],
      handler(input: { lng: number; lat: number; zoom?: number }, ctx) {
        mapState.lng = input.lng;
        mapState.lat = input.lat;
        mapState.zoom = input.zoom ?? 12;
        ctx.events.emit('map.moved', { lng: mapState.lng, lat: mapState.lat, version: pluginVersion });
        return { success: true, version: pluginVersion, duration: 120 };
      }
    }
  ],
  async install(ctx) {
    if (ctx.assetsBase) {
      const metaRes = await fetch(`${ctx.assetsBase}meta.json`);
      if (metaRes.ok) {
        const meta = (await metaRes.json()) as { layer?: string };
        mapState.assetLayer = meta.layer ?? 'UNKNOWN';
      }
      // Cross-origin Worker via Blob bootstrap referencing assetsBase
      const workerCode = `importScripts(${JSON.stringify(`${ctx.assetsBase}worker/tile-calc.worker.js`)});`;
      const blobUrl = URL.createObjectURL(new Blob([workerCode], { type: 'application/javascript' }));
      const worker = new Worker(blobUrl);
      worker.onmessage = e => {
        const data = e.data as { projectedX: number; projectedY: number; workerOk: boolean };
        mapState.workerResult = data.workerOk ? `OK(${data.projectedX},${data.projectedY})` : 'ERR';
      };
      worker.postMessage({ lng: mapState.lng, lat: mapState.lat });
      ctx.onDispose(() => {
        worker.terminate();
        URL.revokeObjectURL(blobUrl);
      });
    }
  },
  inspectSharedRuntime() {
    return {
      vueRef,
      piniaCreate: createPinia,
      routerCreate: createRouter,
      tdesignButton: TDesignButton,
      sdkIdentity: SDK_RUNTIME_IDENTITY,
      pluginVersion
    };
  }
});
