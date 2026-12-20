import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { federation } from '@module-federation/vite';
import { normalizeRemoteContainerName } from '../packages/plugin-sdk/src/index';
import { SHARED_SINGLETONS } from './plugins/federation';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const pluginId = process.env.NDS_PLUGIN_ID || 'nds-demo-bundle';
const pluginVersion = process.env.NDS_PLUGIN_VERSION || '3.0.0';
const assetsBase = process.env.NDS_PLUGIN_BASE || './';
const remoteName = normalizeRemoteContainerName(pluginId, pluginVersion);

export default defineConfig({
  root: rootDir,
  base: assetsBase,
  define: {
    __NDS_PLUGIN_ID__: JSON.stringify(pluginId),
    __NDS_PLUGIN_VERSION__: JSON.stringify(pluginVersion)
  },
  plugins: [
    vue(),
    federation({
      name: remoteName,
      filename: 'remoteEntry.js',
      dts: false,
      manifest: false,
      exposes: {
        './plugin': './src/plugin-export.ts'
      },
      shared: SHARED_SINGLETONS
    })
  ],
  build: {
    target: 'es2022',
    outDir: path.resolve(rootDir, 'dist/plugin'),
    emptyOutDir: true,
    cssCodeSplit: false,
    rollupOptions: {
      input: path.resolve(rootDir, 'build/plugin-entry.html')
    }
  }
});
