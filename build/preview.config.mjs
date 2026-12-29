import { fileURLToPath } from 'node:url';
import { defineConfig, loadEnv } from 'vite';

const root = fileURLToPath(new URL('../', import.meta.url));
// Quasar uses the "prod" dotenv mode for builds. Use the same value for
// preview, rather than relying on Vite's default "/" or another env mode.
export default defineConfig({
  root,
  base: loadEnv('prod', root, 'VITE_').VITE_BASE_URL || '/',
  build: { outDir: 'dist/spa' },
  preview: { host: '127.0.0.1' }
});
