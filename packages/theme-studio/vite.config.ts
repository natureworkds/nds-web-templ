import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { fileURLToPath } from 'node:url';

const fromRoot = (name: string) => fileURLToPath(new URL(name, import.meta.url));
export default defineConfig({
  plugins: [vue()],
  build: {
    target: 'es2022',
    cssCodeSplit: true,
    lib: {
      entry: { dock: fromRoot('./src/dock.ts'), editor: fromRoot('./src/editor.ts') },
      formats: ['es']
    },
    rollupOptions: {
      external: id => /^(vue|tdesign-vue-next|tdesign-icons-vue-next|@nds\/theme-core|@nds\/theme-runtime)(\/|$)/.test(id),
      output: { entryFileNames: '[name].js', chunkFileNames: 'chunks/[name]-[hash].js', assetFileNames: '[name][extname]' }
    }
  }
});
