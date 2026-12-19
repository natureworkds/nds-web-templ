import { reactive } from 'vue';

declare const __M0_PLUGIN_VERSION__: string;
declare const __M0_PLUGIN_VARIANT__: string;

export const pluginVersion = typeof __M0_PLUGIN_VERSION__ !== 'undefined' ? __M0_PLUGIN_VERSION__ : '1.0.0';
export const pluginVariant = typeof __M0_PLUGIN_VARIANT__ !== 'undefined' ? __M0_PLUGIN_VARIANT__ : 'normal';

export const mapState = reactive({
  lng: 116.4,
  lat: 39.9,
  zoom: 10,
  workerResult: 'PENDING',
  assetLayer: 'PENDING'
});
