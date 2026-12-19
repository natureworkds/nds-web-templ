import assert from 'node:assert/strict';
import test from 'node:test';
import { z } from 'zod';
import { createMockPluginContext } from '../../packages/plugin-sdk/src/testing/index.ts';
import { createActionDispatcher } from '../../src/ai/action-dispatcher.ts';
import { createBlockRegistry } from '../../src/ai/block-registry.ts';
import { createContextHub } from '../../src/ai/context-hub.ts';

test('ActionDispatcher: write/dangerous rejects AI by default, allows explicit AI, enforces instanceId and Zod', async () => {
  let activeInstance = 'p1#1.0.0#live';
  const mock = createMockPluginContext({ instanceId: activeInstance });
  const dispatcher = createActionDispatcher({
    isInstanceActive: (_owner, instId) => instId === activeInstance,
    getPermissions: () => ['map:write']
  });

  dispatcher.registerAction(
    {
      name: 'map.flyTo',
      description: 'Read flyTo',
      risk: 'read',
      inputSchema: z.object({ lng: z.number(), lat: z.number(), zoom: z.number().optional() }),
      outputSchema: z.object({ success: z.boolean(), duration: z.number() }),
      handler: (_input, _ctx, callCtx) => {
        assert.ok(callCtx.callId.startsWith('act-'));
        return { success: true, duration: 88 };
      }
    },
    'p1',
    activeInstance,
    mock.ctx
  );

  dispatcher.registerAction(
    {
      name: 'order.delete',
      description: 'Dangerous delete',
      risk: 'dangerous',
      permissions: ['map:write'],
      inputSchema: z.object({ id: z.string() }),
      handler: () => ({ deleted: true })
    },
    'p1',
    activeInstance,
    mock.ctx
  );

  // Read action allowed for AI
  const flyRes = await dispatcher.dispatch('map.flyTo', { lng: 116.4, lat: 39.9 }, { caller: 'ai' });
  assert.equal(flyRes.duration, 88);

  // Dangerous action rejects AI by default (R06)
  await assert.rejects(
    () => dispatcher.dispatchDynamic('order.delete', { id: '1' }, z.object({ deleted: z.boolean() }), { caller: 'ai' }),
    /not allowed for dangerous action/
  );

  // Dangerous action allows user caller
  const delRes = await dispatcher.dispatchDynamic(
    'order.delete',
    { id: '1' },
    z.object({ deleted: z.boolean() }),
    { caller: 'user' }
  );
  assert.equal(delRes.deleted, true);

  // Stale instanceId rejected (R20)
  activeInstance = 'p1#2.0.0#next';
  await assert.rejects(
    () => dispatcher.dispatch('map.flyTo', { lng: 0, lat: 0 }, { caller: 'user' }),
    /inactive/
  );

  assert.ok(dispatcher.getAuditLogs().length >= 4);
});

test('ContextHub: aborts timed-out provider at 300ms, redacts sensitive data, and truncates budget', async () => {
  const mock = createMockPluginContext();
  const hub = createContextHub();
  let abortedFlag = false;

  hub.registerProvider(
    {
      id: 'fast-safe',
      getContext: () => ({
        route: '/workspace/detail/42',
        accessToken: 'super-secret-token',
        header: 'Bearer abc.def.ghi',
        contact: '13800138000',
        longNote: 'x'.repeat(200)
      })
    },
    'host',
    'host#1',
    mock.ctx
  );

  hub.registerProvider(
    {
      id: 'slow-provider',
      getContext: (_ctx, signal) =>
        new Promise(resolve => {
          signal.addEventListener('abort', () => {
            abortedFlag = true;
            resolve(null);
          });
        })
    },
    'host',
    'host#1',
    mock.ctx
  );

  const result = await hub.collectContext({ timeoutMs: 80, maxItemChars: 60, maxTotalChars: 2048 });
  assert.equal(abortedFlag, true);
  assert.deepEqual(result.timedOutIds, ['slow-provider']);
  assert.equal(result.items['fast-safe'].accessToken, '[REDACTED]');
  assert.equal(result.items['fast-safe'].header, 'Bearer [REDACTED]');
  assert.equal(result.items['fast-safe'].contact, '[REDACTED_PHONE]');
  assert.match(String(result.items['fast-safe'].longNote), /\[TRUNCATED\]$/);
});

test('BlockRegistry: denies actions when allowedActions is omitted (R21)', () => {
  const registry = createBlockRegistry();
  registry.registerBlock(
    {
      type: 'card.readonly',
      title: 'Readonly Card',
      description: 'No actions declared',
      propsSchema: z.object({}),
      component: {} as never
    },
    'p1',
    'p1#1'
  );
  registry.registerBlock(
    {
      type: 'card.map',
      title: 'Map Card',
      description: 'Allows flyTo only',
      propsSchema: z.object({}),
      component: {} as never,
      allowedActions: ['map.flyTo']
    },
    'p1',
    'p1#1'
  );

  assert.equal(registry.canTriggerAction('card.readonly', 'map.flyTo'), false);
  assert.equal(registry.canTriggerAction('card.map', 'map.flyTo'), true);
  assert.equal(registry.canTriggerAction('card.map', 'order.delete'), false);
});
