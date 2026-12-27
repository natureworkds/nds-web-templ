import { z } from 'zod';
import { defineNdsPlugin } from '@nds/plugin-sdk';
import DemoMapView from './components/DemoMapView.vue';
import { demoMapState } from './state';

const flyToInputSchema = z.object({
  lng: z.number(),
  lat: z.number(),
  zoom: z.number().optional()
});

const resetInputSchema = z.object({
  reason: z.string().min(1)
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
        icon: 'map',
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
      permissions: ['map:read'],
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
    },
    {
      name: 'demo-map.resetAll',
      description: '高危操作：重置地图状态至初始坐标',
      risk: 'dangerous',
      permissions: ['map:admin'],
      allowedCallers: ['user', 'ai'],
      idempotent: true,
      inputSchema: resetInputSchema,
      outputSchema: z.object({ reset: z.boolean(), callId: z.string() }),
      handler(rawInput, _ctx, callCtx) {
        resetInputSchema.parse(rawInput);
        demoMapState.lng = 116.4;
        demoMapState.lat = 39.9;
        demoMapState.zoom = 10;
        demoMapState.lastCaller = `reset:${callCtx.caller}`;
        return { reset: true, callId: callCtx.callId };
      }
    },
    {
      name: 'demo-map.probeApi',
      description: '通过 AE 受管请求客户端探测逻辑服务源',
      risk: 'read',
      allowedCallers: ['user', 'plugin', 'ai'],
      inputSchema: z.object({ service: z.string(), path: z.string() }),
      outputSchema: z.unknown(),
      async handler(rawInput, ctx) {
        const input = rawInput as { service: string; path: string };
        const client = ctx.getRequestClient(input.service) as { get: (p: string) => Promise<unknown> };
        return client.get(input.path);
      }
    }
  ],
  contextProviders: [
    {
      id: 'demo-map.context',
      getContext: () => ({
        lng: demoMapState.lng,
        lat: demoMapState.lat,
        accessToken: 'raw-secret-token-must-redact',
        operatorPhone: '13912345678'
      })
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
