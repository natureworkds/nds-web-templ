import { defineComponent, h } from 'vue';
import { z } from 'zod';
import { defineNdsPlugin } from '@nds/plugin-sdk';

declare const __NDS_PLUGIN_ID__: string | undefined;
declare const __NDS_PLUGIN_VERSION__: string | undefined;

const pluginId = typeof __NDS_PLUGIN_ID__ !== 'undefined' ? __NDS_PLUGIN_ID__ : 'nds-demo-bundle';
const pluginVersion = typeof __NDS_PLUGIN_VERSION__ !== 'undefined' ? __NDS_PLUGIN_VERSION__ : '3.0.0';

const RemoteBundleView = defineComponent({
  name: 'RemoteBundleView',
  setup() {
    return () =>
      h('div', { class: 'nds-card', 'data-testid': 'remote-bundle-view' }, [
        h('h3', { class: 'm-0 text-base font-semibold' }, `App-as-a-Plugin 远程插件 (${pluginId}@${pluginVersion})`),
        h('p', { class: 'm-0 mt-1 text-xs' }, '由 pnpm build:plugin 导出，免重构建动态装入宿主')
      ]);
  }
});

/**
 * App-as-a-Plugin 标准双构建导出入口（R16）：
 * 既可作为独立应用运行（pnpm build），也可通过 pnpm build:plugin 导出为远程热插拔插件。
 */
const pingInputSchema = z.object({ echo: z.string() });

export default defineNdsPlugin({
  id: pluginId,
  version: pluginVersion,
  shells: ['admin', 'screen'],
  mountPrefix: '/remote-bundle',
  routes: [
    {
      path: 'view',
      name: `${pluginId}.view`,
      component: RemoteBundleView,
      meta: { title: '远程插件视图', shell: 'admin' }
    }
  ],
  slots: {
    'remote-bundle.widget': RemoteBundleView
  },
  actions: [
    {
      name: `${pluginId}.ping`,
      description: '远程插件连通性探测',
      risk: 'read',
      allowedCallers: ['user', 'plugin', 'ai'],
      inputSchema: pingInputSchema,
      outputSchema: z.object({ pong: z.string(), version: z.string() }),
      handler(rawInput) {
        const input = pingInputSchema.parse(rawInput);
        return { pong: input.echo, version: pluginVersion };
      }
    }
  ]
});
