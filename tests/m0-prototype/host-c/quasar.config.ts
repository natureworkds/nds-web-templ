import { defineConfig } from '#q-app';
import UnoCSS from 'unocss/vite';
import { createHostFederationPlugin } from './build/federation';

export default defineConfig(() => ({
  boot: [
    'runtime-config',
    'app',
    { path: '~quasar-app-extension-nds-request-api/quasar/boot', server: false },
    'ai',
    'plugins',
    'uno'
  ],
  css: [],
  extras: [],
  sourceFiles: {
    router: 'src/router/index',
    store: 'src/stores/index'
  },
  build: {
    target: { browser: ['es2022'] },
    vueRouterMode: 'history',
    typescript: { strict: true, vueShim: true },
    extendViteConf(config) {
      config.plugins ??= [];
      config.plugins.push(UnoCSS(), createHostFederationPlugin());
      config.css ??= {};
      config.css.preprocessorOptions ??= {};
      config.css.preprocessorOptions.less = { javascriptEnabled: true };
    }
  },
  devServer: {
    port: 19530,
    host: '127.0.0.1',
    open: false
  },
  framework: { plugins: [] },
  animations: []
}));
