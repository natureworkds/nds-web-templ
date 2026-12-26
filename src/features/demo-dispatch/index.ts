import { defineNdsPlugin } from '@nds/plugin-sdk';
import DemoDispatchView from './components/DemoDispatchView.vue';
import { demoDispatchRuntime } from './runtime';

export const demoDispatchPlugin = defineNdsPlugin({
  id: 'demo-dispatch',
  version: '3.0.0',
  shells: ['admin'],
  mountPrefix: '/demo-dispatch',
  requires: { 'demo-map': '^3.0.0' },
  routes: [
    {
      path: 'view',
      name: 'demo-dispatch.view',
      component: DemoDispatchView,
      meta: {
        title: '调度业务域 B',
        icon: 'swap',
        shell: 'admin',
        ai: { summary: '无壳调度视图，通过动作总闸与 demo-map 解耦联动' }
      }
    }
  ],
  slots: {
    'demo-dispatch.widget': DemoDispatchView
  },
  install(ctx) {
    demoDispatchRuntime.ctx = ctx;
    ctx.events.on('demo-map.moved', payload => {
      demoDispatchRuntime.onMoved?.(payload);
    });
    ctx.onDispose(() => {
      demoDispatchRuntime.ctx = null;
      demoDispatchRuntime.onMoved = null;
    });
  }
});
