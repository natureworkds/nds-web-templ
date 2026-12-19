import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { federation } from '@module-federation/vite';

const outName = 'plugin-b-v100';

export default defineConfig({
  base: `http://127.0.0.1:19531/${outName}/`,
  plugins: [
    vue(),
    federation({
      name: 'nds_plugin_dispatch__v1_0_0',
      filename: 'remoteEntry.js',
      dts: false,
      manifest: false,
      exposes: {
        './plugin': './src/index.ts'
      },
      shared: {
        vue: { singleton: true, requiredVersion: '^3.5.0' },
        pinia: { singleton: true, requiredVersion: '^3.0.0' },
        'vue-router': { singleton: true, requiredVersion: '^5.0.0' },
        'tdesign-vue-next': { singleton: true, requiredVersion: '^1.21.0' },
        '@nds/plugin-sdk': { singleton: true, requiredVersion: '^3.0.0-m0.1' }
      }
    })
  ],
  build: {
    target: 'es2022',
    outDir: `dist/${outName}`,
    emptyOutDir: true,
    cssCodeSplit: false
  }
});
