import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { federation } from '@module-federation/vite';

const version = process.env.M0_PLUGIN_VERSION || '1.0.0';
const variant = process.env.M0_PLUGIN_VARIANT || 'normal';
const outName =
  variant === 'conflict' ? 'plugin-a-conflict' : `plugin-a-v${version.replace(/\./g, '')}`;
const remoteName = `nds_plugin_map__v${version.replace(/[^a-zA-Z0-9]/g, '_')}`;

const shared = {
  // ~3.4.0 is genuinely disjoint from host vue 3.5.34 (semver.satisfies('3.5.34', '~3.4.0') === false)
  vue: { singleton: true, requiredVersion: variant === 'conflict' ? '~3.4.0' : '^3.5.0' },
  pinia: { singleton: true, requiredVersion: '^3.0.0' },
  'vue-router': { singleton: true, requiredVersion: '^5.0.0' },
  'tdesign-vue-next': { singleton: true, requiredVersion: '^1.21.0' },
  '@nds/plugin-sdk': { singleton: true, requiredVersion: '^3.0.0-m0.1' }
};

export default defineConfig({
  base: `http://127.0.0.1:19531/${outName}/`,
  define: {
    __M0_PLUGIN_VERSION__: JSON.stringify(version),
    __M0_PLUGIN_VARIANT__: JSON.stringify(variant)
  },
  plugins: [
    vue(),
    federation({
      name: remoteName,
      filename: 'remoteEntry.js',
      dts: false,
      manifest: false,
      exposes: {
        './plugin': './src/index.ts'
      },
      shared
    })
  ],
  build: {
    target: 'es2022',
    outDir: `dist/${outName}`,
    emptyOutDir: true,
    cssCodeSplit: false
  }
});
