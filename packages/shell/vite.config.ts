import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { fileURLToPath } from 'node:url';
export default defineConfig({
  plugins: [vue(), {
    name: 'nds-shell-ui-audit', enforce: 'pre',
    transform(code, id) {
      if (id.replaceAll('\\', '/').includes('/src/admin/') && /:deep\(\s*\.t-/u.test(code))
        throw new Error('Admin Shell may not override private TDesign styles: ' + id);
      return null;
    }
  }],
  build: {
    target: 'es2022',
    emptyOutDir: false,
    lib: {
      entry: fileURLToPath(new URL('./src/admin.ts', import.meta.url)),
      formats: ['es'],
      fileName: 'admin',
      cssFileName: 'admin'
    },
    rollupOptions: {
      external: id => /^(vue|tdesign-vue-next|tdesign-icons-vue-next|@vueuse\/core|@nds\/shell)(\/|$)/.test(id)
    }
  }
});
