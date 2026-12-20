import { z } from 'zod';
import { defineNdsPlugin } from '@nds/plugin-sdk';
import DemoMapView from './components/DemoMapView.vue';
import { demoMapState } from './state';

const flyToInputSchema = z.object({
  lng: z.number(),
  lat: z.number(),
  zoom: z.number().optional()
});

export const demoMapPlugin = defineNdsPlugin({
  id: 'demo-map',
  version: '3.0.0',
  shells: ['admin', 'screen'],
  mountPrefix: '/demo-map',
  routes: [
    {
      path: 'view',
      name: 'demo-map.view',
      component: DemoMapView,
      meta: {
        title: '地图业务域 A',
        shell: 'admin',
        ai: { summary: '无壳地图业务视图，支持 demo-map.flyTo 动作' }
      }
    }
  ],
  slots: {
    'demo-map.widget': DemoMapView
  },
  actions: [
    {
      name: 'demo-map.flyTo',
      description: '定位地图到指定经纬度',
      risk: 'read',
      allowedCallers: ['user', 'plugin', 'ai'],
      inputSchema: flyToInputSchema,
      outputSchema: z.object({
        success: z.boolean(),
        lng: z.number(),
        lat: z.number()
      }),
      handler(rawInput, ctx, callCtx) {
        const input = flyToInputSchema.parse(rawInput);
        demoMapState.lng = input.lng;
        demoMapState.lat = input.lat;
        demoMapState.zoom = input.zoom ?? 12;
        demoMapState.lastCaller = callCtx.caller;
        ctx.events.emit('demo-map.moved', { lng: demoMapState.lng, lat: demoMapState.lat });
        return { success: true, lng: demoMapState.lng, lat: demoMapState.lat };
      }
    }
  ],
  aiBlocks: [
    {
      type: 'demo-map.card',
      title: '地图定位卡片',
      description: '展示当前地图坐标状态',
      propsSchema: z.object({}),
      component: DemoMapView,
      allowedActions: ['demo-map.flyTo']
    }
  ]
});
