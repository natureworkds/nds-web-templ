import { antdDependencies } from './build/config/ui-dependencies';
import { uiAdapterPath, resolveUiLibrary } from './src/ui-libs/resolver';
import { loadEnv } from 'vite';
import { defineConfig } from '#q-app';
import { setupQuasarPlugins } from './build/plugins/quasar';
import { createViteProxy } from './build/config/proxy';

export default defineConfig(ctx => {
  const env = loadEnv(ctx.dev ? 'dev' : 'prod', ctx.appPaths.appDir, 'VITE_');
  const viteEnv = env as unknown as Env.ImportMeta;
  const buildTime = new Date().toISOString();
  const demoTarget = process.env.NDS_DEMO_PROXY_TARGET;
  if (demoTarget) {
    const url = new URL(demoTarget);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password)
      throw new Error('NDS_DEMO_PROXY_TARGET must be an HTTP(S) URL without credentials');
  }
  const ruoyiTarget = process.env.NDS_RUOYI_PROXY_TARGET;
  if (ruoyiTarget) {
    const url = new URL(ruoyiTarget);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password)
      throw new Error('NDS_RUOYI_PROXY_TARGET must be HTTP(S) without credentials');
  }
  return {
    boot: [
      'runtime-config',
      'app',
      { path: '~quasar-app-extension-nds-request-api/quasar/boot', server: false },
      'uno'
    ],
    css: [],
    extras: [],
    sourceFiles: { router: 'src/router/index', store: 'src/stores/index' },
    build: {
      publicPath: env.VITE_BASE_URL || '/',
      vueRouterMode: env.VITE_ROUTER_HISTORY_MODE === 'hash' ? 'hash' : 'history',
      vueJsx: 'preserve',
      vueOptionsAPI: true,
      env: { clientPrefix: 'VITE_' },
      defineEnv: env,
      define: { BUILD_TIME: JSON.stringify(buildTime) },
      alias: { '~': ctx.appPaths.appDir, 'virtual:ui-adapter': uiAdapterPath(ctx.appPaths.appDir) },
      typescript: {
        strict: true,
        vueShim: true,
        extendTsConfig(config) {
          config.compilerOptions ??= {};
          config.compilerOptions.paths = { ...config.compilerOptions.paths, '~/*': ['../*'] };
        }
      },
      extendViteConf(config) {
        config.optimizeDeps ??= {};
        config.optimizeDeps.include ??= [];
        config.optimizeDeps.include.push(...(resolveUiLibrary() === 'antd' ? antdDependencies : ['naive-ui']));
        // ThemeDrawer is lazy; its CommonJS clipboard import must be optimized before first open.
        config.optimizeDeps.include.push('clipboard');
        config.plugins ??= [];
        config.plugins.push(...setupQuasarPlugins(viteEnv, buildTime));
        config.css ??= {};
        config.css.preprocessorOptions ??= {};
        config.css.preprocessorOptions.scss = {
          additionalData: '@use "@/styles/scss/global.scss" as *;'
        };
      }
    },
    devServer: {
      port: Number(process.env.NDS_DEV_PORT || 9527),
      open: false,
      host: '127.0.0.1',
      proxy: {
        ...createViteProxy(viteEnv, ctx.dev),
        ...(demoTarget ? { '/api/': { target: demoTarget, changeOrigin: true } } : {}),
        ...(ruoyiTarget
          ? { '/ruoyi/': { target: ruoyiTarget, changeOrigin: true, rewrite: path => path.replace(/^\/ruoyi/u, '') } }
          : {})
      }
    },
    framework: { plugins: [] },
    animations: []
  };
});
