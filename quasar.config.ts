import { loadEnv } from 'vite';
import { defineConfig } from '#q-app';
import UnoCSS from 'unocss/vite';
import { createViteProxy } from './build/config/proxy';
import { createHostFederationPlugin } from './build/plugins/federation';
import { setupUiAuditPlugin } from './build/plugins/ui-audit';
import { setupUnplugin } from './build/plugins/unplugin';

export default defineConfig(ctx => {
  const env = loadEnv(ctx.dev ? 'dev' : 'prod', ctx.appPaths.appDir, 'VITE_');
  const buildTime = new Date().toISOString();

  return {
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
      publicPath: env.VITE_BASE_URL || '/',
      vueRouterMode: env.VITE_ROUTER_HISTORY_MODE === 'hash' ? 'hash' : 'history',
      env: { clientPrefix: 'VITE_' },
      defineEnv: env,
      define: { BUILD_TIME: JSON.stringify(buildTime) },
      alias: { '~': ctx.appPaths.appDir },
      typescript: {
        strict: true,
        vueShim: true,
        extendTsConfig(config) {
          config.compilerOptions ??= {};
          config.compilerOptions.paths = { ...config.compilerOptions.paths, '~/*': ['../*'] };
        }
      },
      extendViteConf(config) {
        config.plugins ??= [];
        config.plugins.push(
          setupUiAuditPlugin(),
          UnoCSS(),
          ...setupUnplugin(),
          createHostFederationPlugin()
        );
        config.css ??= {};
        config.css.preprocessorOptions ??= {};
        config.css.preprocessorOptions.less = { javascriptEnabled: true };
      }
    },
    devServer: {
      port: Number(process.env.NDS_DEV_PORT || 9527),
      open: false,
      host: '127.0.0.1',
      proxy: createViteProxy(env as unknown as Env.ImportMeta, ctx.dev)
    },
    framework: { plugins: [] },
    animations: []
  };
});
