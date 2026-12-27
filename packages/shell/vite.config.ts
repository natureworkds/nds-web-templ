import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { fileURLToPath } from 'node:url';
export default defineConfig({
  plugins: [vue(), {
    name: 'nds-shell-ui-audit', enforce: 'pre',
    transform(code, id) {
      if (/\/src\/(?:admin|screen|blank)\//.test(id.replaceAll('\\', '/')) && /:deep\(\s*\.t-/u.test(code))
        throw new Error('Admin Shell may not override private TDesign styles: ' + id);
      return null;
    }
  }],
  build: {
    target: 'es2022',
    emptyOutDir: false,
    cssCodeSplit: true,
    lib: {
      entry: {
        admin: fileURLToPath(new URL('./src/admin.ts', import.meta.url)),
        screen: fileURLToPath(new URL('./src/screen.ts', import.meta.url)),
        blank: fileURLToPath(new URL('./src/blank.ts', import.meta.url))
      },
      formats: ['es']
    },
    rollupOptions: {
      external: id => /^(vue|tdesign-vue-next|tdesign-icons-vue-next|@vueuse\/core|@nds\/shell)(\/|$)/.test(id),
      output: { entryFileNames: '[name].js', chunkFileNames: 'chunks/[name]-[hash].js', assetFileNames: '[name][extname]' }
    }
  }
});
