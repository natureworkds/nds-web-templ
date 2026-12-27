import assert from 'node:assert/strict';
import test from 'node:test';
import { createPinia } from 'pinia';
import { createApp } from 'vue';
import { createMemoryHistory, createRouter } from 'vue-router';
import { z } from 'zod';
import { defineNdsPlugin } from '@nds/plugin-sdk';
import { resolvePluginOrder } from '../../packages/platform-runtime/src/plugins/dependency-graph.ts';
import { createPluginHost } from '@nds/platform-runtime';
import { assertAllowedRemoteOrigin, validateRemoteManifestMeta } from '../../packages/platform-runtime/src/plugins/remote-loader.ts';
import { satisfiesSemver } from '../../packages/platform-runtime/src/plugins/semver.ts';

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

test('PluginHost: R18 active-route unload aborts on cancelled leave guard and redirects safely when allowed', async () => {
  const app = createApp(Dummy);
  const pinia = createPinia();
  app.use(pinia);
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', name: 'host-home', component: Dummy }]
  });
  const host = createPluginHost({ app, router, pinia });

  let blockLeave = true;
  const removeGuard = router.beforeEach((to, from) => {
    if (from.path === '/active-p/view' && to.path === '/' && blockLeave) {
      return false;
    }
    return true;
  });

  await host.installPlugin(
    defineNdsPlugin({
      id: 'active-p',
      version: '1.0.0',
      mountPrefix: '/active-p',
      routes: [{ path: 'view', name: 'active-p.view', component: Dummy }]
    })
  );

  await router.push('/active-p/view');
  assert.equal(router.currentRoute.value.path, '/active-p/view');

  // Guard blocks leave -> unload must abort and preserve plugin
  const cancelled = await host.unloadPlugin('active-p');
  assert.equal(cancelled.unloaded, false);
  assert.equal(cancelled.reason, 'navigation_cancelled');
  assert.equal(host.activeMap.has('active-p'), true);
  assert.equal(router.currentRoute.value.path, '/active-p/view');

  // Guard allows leave -> redirects safely to '/' and disposes plugin
  blockLeave = false;
  const ok = await host.unloadPlugin('active-p');
  assert.equal(ok.unloaded, true);
  assert.equal(host.activeMap.has('active-p'), false);
  assert.equal(router.currentRoute.value.path, '/');
  removeGuard();
});

test('Review P0-1: commit-phase invalid route regex rolls back new routes and restores prev c.old; prev.deactivate error is isolated', async () => {
  const app = createApp(Dummy);
  const pinia = createPinia();
  app.use(pinia);
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', name: 'host-home', component: Dummy }]
  });
  const host = createPluginHost({ app, router, pinia });

  await host.installPlugin(
    defineNdsPlugin({
      id: 'c',
      version: '1.0.0',
      routes: [{ path: '/c-old', name: 'c.old', component: Dummy }],
      deactivate() {
        throw new Error('prev deactivate boom');
      }
    })
  );
  assert.equal(router.hasRoute('c.old'), true);

  // Upgrade with 2nd route having invalid regex -> commit must fail cleanly & restore c.old without leaving c.one
  await assert.rejects(() =>
    host.installPlugin(
      defineNdsPlugin({
        id: 'c',
        version: '1.1.0',
        routes: [
          { path: '/c-one', name: 'c.one', component: Dummy },
          { path: '/:broken(', name: 'c.broken', component: Dummy }
        ]
      })
    )
  );
  assert.equal(host.activeMap.get('c')?.version, '1.0.0');
  assert.equal(router.hasRoute('c.old'), true, 'Previous route c.old must be restored after commit rollback');
  assert.equal(router.hasRoute('c.one'), false, 'Partially added route c.one must be rolled back');

  // Upgrade to valid 1.2.0 succeeds even if prev.deactivate() throws (post-commit cleanup isolated)
  const upgraded = await host.installPlugin(
    defineNdsPlugin({
      id: 'c',
      version: '1.2.0',
      routes: [{ path: '/c-v12', name: 'c.v12', component: Dummy }]
    })
  );
  assert.equal(upgraded.instance.version, '1.2.0');
  assert.equal(host.activeMap.get('c')?.version, '1.2.0');
  assert.equal(router.hasRoute('c.v12'), true);
  assert.ok(host.cleanupErrors.value.some(msg => msg.includes('prev deactivate boom')));
});

test('Review P0-2: SemVer requires rejection, optionalRequires degradation, fail-closed origin, and pre-load manifest validation', async () => {
  assert.equal(satisfiesSemver('1.0.0', '^9.0.0'), false);
  assert.equal(satisfiesSemver('3.5.34', '~3.4.0'), false);
  assert.equal(satisfiesSemver('3.5.34', '^3.5.0'), true);

  const host = makeHost();
  await host.installPlugin(defineNdsPlugin({ id: 'a', version: '1.0.0' }));

  // requires.a ^9.0.0 must be rejected when a@1.0.0 is installed
  await assert.rejects(
    () => host.installPlugin(defineNdsPlugin({ id: 'b', version: '1.0.0', requires: { a: '^9.0.0' } })),
    /Incompatible required dependency/
  );
  assert.equal(host.activeMap.has('b'), false);

  // optionalRequires.a ^9.0.0 succeeds with degraded warning
  const optRes = await host.installPlugin(
    defineNdsPlugin({ id: 'b-opt', version: '1.0.0', optionalRequires: { a: '^9.0.0' } })
  );
  assert.equal(optRes.degradedWarnings.length, 1);

  // Fail-closed when allowedPluginOrigins is empty
  assert.throws(() => assertAllowedRemoteOrigin('https://evil.example/entry.js', []), /fail-closed/);

  // Incompatible sdkRange rejected before loading remote script
  assert.throws(
    () =>
      validateRemoteManifestMeta(
        {
          id: 'r1',
          version: '1.0.0',
          sdkRange: '^9.0.0',
          entry: 'http://127.0.0.1:19541/remoteEntry.js',
          integrity: 'sha256-abc'
        },
        ['http://127.0.0.1:19541'],
        ['canvas-webgl']
      ),
    /Incompatible sdkRange/
  );
});

test('Review 88788b01-1: late commit failure restores overwritten actions, blocks, context providers, and ownership maps', async () => {
  const app = createApp(Dummy);
  const pinia = createPinia();
  app.use(pinia);
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', name: 'host-home', component: Dummy }]
  });
  const host = createPluginHost({ app, router, pinia });

  await host.installPlugin(
    defineNdsPlugin({
      id: 'a',
      version: '1.0.0',
      routes: [{ path: '/a-v1', name: 'a.home', component: Dummy }],
      actions: [
        {
          name: 'a.read',
          description: 'v1 read',
          risk: 'read',
          inputSchema: z.object({}),
          handler: () => 'v1-result'
        }
      ],
      aiBlocks: [{ type: 'a.card', component: Dummy, allowedActions: ['a.read'] }],
      contextProviders: [{ id: 'a.ctx', getContext: () => ({ ver: 1 }) }]
    })
  );

  // Upgrade to 1.1.0: overwrites a.read, a.card, a.ctx, adds a.extra & a.extraCard, then throws on 2nd provider.id
  const brokenProvider = {
    get id(): string {
      throw new Error('context provider id boom');
    },
    getContext: () => ({})
  };
  await assert.rejects(
    () =>
      host.installPlugin(
        defineNdsPlugin({
          id: 'a',
          version: '1.1.0',
          routes: [{ path: '/a-v2', name: 'a.home', component: Dummy }],
          actions: [
            {
              name: 'a.read',
              description: 'v2 read',
              risk: 'read',
              inputSchema: z.object({}),
              handler: () => 'v2-result'
            },
            {
              name: 'a.extra',
              description: 'v2 extra',
              risk: 'read',
              inputSchema: z.object({}),
              handler: () => 'extra'
            }
          ],
          aiBlocks: [
            { type: 'a.card', component: Dummy, allowedActions: [] },
            { type: 'a.extraCard', component: Dummy, allowedActions: [] }
          ],
          contextProviders: [{ id: 'a.ctx', getContext: () => ({ ver: 2 }) }, brokenProvider]
        })
      ),
    /context provider id boom/
  );

  // Active version stays 1.0.0 and v1 action/block/context/route are fully intact
  assert.equal(host.activeMap.get('a')?.version, '1.0.0');
  assert.equal(host.actions.hasAction('a.read'), true);
  assert.equal(await host.actions.dispatchDynamic('a.read', {}, z.string()), 'v1-result');
  assert.equal(host.actions.hasAction('a.extra'), false);

  assert.equal(host.blocks.canTriggerAction('a.card', 'a.read'), true);
  assert.equal(host.blocks.getBlock('a.extraCard'), undefined);

  const collected = await host.contextHub.collectContext();
  assert.deepEqual(collected.items['a.ctx'], { ver: 1 });
  assert.equal(router.hasRoute('a.home'), true);

  // Ownership maps must have zero residue for rolled-back a.extra / a.extraCard
  await host.installPlugin(
    defineNdsPlugin({
      id: 'b',
      version: '1.0.0',
      actions: [
        {
          name: 'a.extra',
          description: 'b claims rolled-back name',
          risk: 'read',
          inputSchema: z.object({}),
          handler: () => 'b-ok'
        }
      ],
      aiBlocks: [{ type: 'a.extraCard', component: Dummy }]
    })
  );
  assert.equal(await host.actions.dispatchDynamic('a.extra', {}, z.string()), 'b-ok');
  assert.ok(host.blocks.getBlock('a.extraCard'));
});

test('preflight failure disposes candidate styles without changing the host',async()=>{
  const host=makeHost();let removed=0;
  const link={remove(){removed++;}} as HTMLLinkElement;
  await assert.rejects(host.installPlugin(defineNdsPlugin({
    id:'style-conflict',version:'1.0.0',
    routes:[{path:'/',name:'host-home',component:Dummy}]
  }),{styleEls:[link]}),/Route name conflict/);
  assert.equal(removed,1);
  assert.equal(host.activeMap.has('style-conflict'),false);
});
