import { uiDependencyAudit } from './ui-audit';
import vueJsx from '@vitejs/plugin-vue-jsx';
import { setupElegantRouter } from './router';
import { setupUnocss } from './unocss';
import { setupUnplugin } from './unplugin';
import { setupHtmlPlugin } from './html';

/** CLI 已注册 Vue 编译器，只添加宿主需要的插件，防止重复转换。 */
export function setupQuasarPlugins(env: Env.ImportMeta, buildTime: string) {
  return [
    vueJsx(),
    uiDependencyAudit(),
    setupElegantRouter(),
    setupUnocss(env),
    ...setupUnplugin(env),
    setupHtmlPlugin(buildTime)
  ];
}
