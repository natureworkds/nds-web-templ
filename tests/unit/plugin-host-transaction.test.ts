import assert from 'node:assert/strict';
import test from 'node:test';
import { createPinia } from 'pinia';
import { createApp } from 'vue';
import { createMemoryHistory, createRouter } from 'vue-router';
import { z } from 'zod';
import { defineNdsPlugin } from '../../packages/plugin-sdk/src/index.ts';
import { resolvePluginOrder } from '../../src/plugins/host/dependency-graph.ts';
import { createPluginHost } from '../../src/plugins/host/plugin-host.ts';

const Dummy = { template: '<div />' };

function makeHost() {
  const app = createApp(Dummy);
  const pinia = createPinia();
  app.use(pinia);
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', name: 'host-home', component: Dummy }]
  });
  return createPluginHost({ app, router, pinia, hostCapabilities: ['canvas-webgl'] });
}

test('resolvePluginOrder: topological sort, cycle detection, missing requires reject, optionalRequires degrade', () => {
  const a = { id: 'a' };
  const b = { id: 'b', requires: { a: '^1.0.0' }, optionalRequires: { weather: '^1.0.0' } };
  const res = resolvePluginOrder([b, a]);
  assert.deepEqual(
    res.ordered.map(x => x.id),
    ['a', 'b']
  );
  assert.equal(res.degradedWarnings.length, 1);
  assert.match(res.degradedWarnings[0], /weather/);

  // Missing required dependency
  assert.throws(() => resolvePluginOrder([{ id: 'c', requires: { ghost: '^1.0.0' } }]), /Missing required plugin/);

  // Circular dependency
  assert.throws(
    () =>
      resolvePluginOrder([
        { id: 'x', requires: { y: '^1.0.0' } },
        { id: 'y', requires: { x: '^1.0.0' } }
      ]),
    /Circular plugin dependency/
  );
});

test('PluginHost: rejects cross-plugin route/action conflicts without harming existing plugin', async () => {
  const host = makeHost();
  const pluginA = defineNdsPlugin({
    id: 'plugin-a',
    version: '1.0.0',
    mountPrefix: '/a',
    routes: [{ path: 'page', name: 'shared.route', component: Dummy }],
    actions: [
      {
        name: 'shared.act',
        description: 'A action',
        risk: 'read',
        inputSchema: z.object({}),
        handler: () => 'from-a'
      }
    ]
  });
  await host.installPlugin(pluginA);

  // Conflict route name from different pluginId
  await assert.rejects(
    () =>
      host.installPlugin(
        defineNdsPlugin({
          id: 'plugin-b',
          version: '1.0.0',
          routes: [{ path: '/b/page', name: 'shared.route', component: Dummy }]
        })
      ),
    /Route name conflict/
  );

  // Conflict action name from different pluginId
  await assert.rejects(
    () =>
      host.installPlugin(
        defineNdsPlugin({
          id: 'plugin-c',
          version: '1.0.0',
          actions: [
            {
              name: 'shared.act',
              description: 'C conflict',
              risk: 'read',
              inputSchema: z.object({}),
              handler: () => 'from-c'
            }
          ]
        })
      ),
    /Action conflict/
  );

  // Original plugin-a remains intact and operational
  assert.equal(host.activeMap.get('plugin-a')?.version, '1.0.0');
  const out = await host.actions.dispatchDynamic('shared.act', {}, z.string());
  assert.equal(out, 'from-a');
});

test('PluginHost: upgrade failure performs LIFO rollback and preserves active v1.0.0 instance (R08/R12)', async () => {
  const host = makeHost();
  const rollbackOrder: string[] = [];
  let v1Disposed = false;

  const v1 = defineNdsPlugin({
    id: 'map-plugin',
    version: '1.0.0',
    slots: { 'map.main': Dummy },
    actions: [
      {
        name: 'map.ping',
        description: 'v1 ping',
        risk: 'read',
        inputSchema: z.object({}),
        handler: () => 'v1-ok'
      }
    ],
    install(ctx) {
      ctx.onDispose(() => {
        v1Disposed = true;
      });
    }
  });
  await host.installPlugin(v1);

  const v2Broken = defineNdsPlugin({
    id: 'map-plugin',
    version: '2.0.0',
    slots: { 'map.main': Dummy },
    actions: [
      {
        name: 'map.ping',
        description: 'v2 ping',
        risk: 'read',
        inputSchema: z.object({}),
        handler: () => 'v2-ok'
      }
    ],
    install(ctx) {
      ctx.onDispose(() => rollbackOrder.push('step-1'));
      ctx.onDispose(() => rollbackOrder.push('step-2'));
      throw new Error('Simulated v2 install crash');
    }
  });

  await assert.rejects(() => host.installPlugin(v2Broken), /Simulated v2 install crash/);

  // LIFO rollback verified
  assert.deepEqual(rollbackOrder, ['step-2', 'step-1']);
  // v1.0.0 was NEVER disposed and still handles actions & owns slot
  assert.equal(v1Disposed, false);
  assert.equal(host.activeMap.get('map-plugin')?.version, '1.0.0');
  assert.equal(await host.actions.dispatchDynamic('map.ping', {}, z.string()), 'v1-ok');
  assert.ok(host.slots['map.main']);

  // Successful upgrade to v2.0.1 swaps atomically and disposes v1.0.0 without deleting v2.0.1 slot
  const v2Good = defineNdsPlugin({
    id: 'map-plugin',
    version: '2.0.1',
    slots: { 'map.main': Dummy },
    actions: [
      {
        name: 'map.ping',
        description: 'v2.0.1 ping',
        risk: 'read',
        inputSchema: z.object({}),
        handler: () => 'v2.0.1-ok'
      }
    ]
  });
  await host.installPlugin(v2Good);
  assert.equal(v1Disposed, true);
  assert.equal(host.activeMap.get('map-plugin')?.version, '2.0.1');
  assert.equal(await host.actions.dispatchDynamic('map.ping', {}, z.string()), 'v2.0.1-ok');
  assert.ok(host.slots['map.main']);
});
