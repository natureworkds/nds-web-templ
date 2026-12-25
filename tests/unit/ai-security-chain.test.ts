import assert from 'node:assert/strict';
import test from 'node:test';
import { z } from 'zod';
import { createMockPluginContext } from '../../packages/plugin-sdk/src/testing/index.ts';
import { createActionDispatcher } from '../../src/ai/action-dispatcher.ts';

test('M4 Security Chain: dangerous AI action requires confirmation ticket and rejects forged/tampered/wrong-user/expired/replayed tickets', async () => {
  let fakeNow = 1_000_000;
  let activeInstance = 'map#1.0.0#a';
  let currentPerms = ['map:admin'];
  let execCount = 0;

  const mock = createMockPluginContext({ instanceId: activeInstance });
  const dispatcher = createActionDispatcher({
    isInstanceActive: (_owner, instId) => instId === activeInstance,
    getPermissions: () => currentPerms,
    getCurrentUserId: () => 'alice',
    confirmationTtlMs: 5_000,
    now: () => fakeNow
  });

  dispatcher.registerAction(
    {
      name: 'map.wipe',
      description: 'Dangerous wipe',
      risk: 'dangerous',
      allowedCallers: ['user', 'ai'],
      permissions: ['map:admin'],
      idempotent: true,
      inputSchema: z.object({ target: z.string() }),
      outputSchema: z.object({ wiped: z.string(), callId: z.string() }),
      handler(raw, _ctx, callCtx) {
        execCount += 1;
        const input = raw as { target: string };
        return { wiped: input.target, callId: callCtx.callId };
      }
    },
    'map',
    activeInstance,
    mock.ctx
  );

  // Direct AI dispatch on dangerous action is rejected (must go through confirmation)
  await assert.rejects(
    () => dispatcher.dispatchDynamic('map.wipe', { target: 'layer-1' }, z.any(), { caller: 'ai' }),
    /requires human confirmation/
  );

  // Issue ticket via requestAiAction
  const req1 = await dispatcher.requestAiAction('map.wipe', { target: 'layer-1' }, { userId: 'alice', callId: 'idem-001' });
  assert.equal(req1.status, 'requires_confirmation');
  const ticket = req1.ticket;

  // Forged ticketId rejected
  await assert.rejects(
    () => dispatcher.confirmAndExecute('cfm-forged', { userId: 'alice', action: 'map.wipe', input: { target: 'layer-1' } }),
    /Invalid or unknown/
  );

  // Wrong user rejected
  await assert.rejects(
    () => dispatcher.confirmAndExecute(ticket.ticketId, { userId: 'bob', action: 'map.wipe', input: { target: 'layer-1' } }),
    /user mismatch/
  );

  // Tampered params rejected (paramsHash mismatch)
  await assert.rejects(
    () => dispatcher.confirmAndExecute(ticket.ticketId, { userId: 'alice', action: 'map.wipe', input: { target: 'layer-ALL' } }),
    /paramsHash mismatch/
  );

  // Valid confirmation succeeds & passes bound callId
  const out = await dispatcher.confirmAndExecute<{ wiped: string; callId: string }>(ticket.ticketId, {
    userId: 'alice',
    action: 'map.wipe',
    input: { target: 'layer-1' }
  });
  assert.deepEqual(out, { wiped: 'layer-1', callId: 'idem-001' });
  assert.equal(execCount, 1);

  // Ticket replay rejected
  await assert.rejects(
    () => dispatcher.confirmAndExecute(ticket.ticketId, { userId: 'alice', action: 'map.wipe', input: { target: 'layer-1' } }),
    /already consumed/
  );

  // Idempotent callId replay (e.g. user retry with same callId) returns cached result without re-executing handler
  const replayed = await dispatcher.dispatchDynamic(
    'map.wipe',
    { target: 'layer-1' },
    z.object({ wiped: z.string(), callId: z.string() }),
    { caller: 'user', callId: 'idem-001' }
  );
  assert.deepEqual(replayed, { wiped: 'layer-1', callId: 'idem-001' });
  assert.equal(execCount, 1);

  // Expired ticket rejected (TTL)
  const req2 = await dispatcher.requestAiAction('map.wipe', { target: 'layer-2' }, { userId: 'alice' });
  assert.equal(req2.status, 'requires_confirmation');
  fakeNow += 10_000;
  await assert.rejects(
    () => dispatcher.confirmAndExecute(req2.ticket.ticketId, { userId: 'alice', action: 'map.wipe', input: { target: 'layer-2' } }),
    /expired/
  );

  // Secondary check: plugin hot-swapped while awaiting confirmation -> stale instanceId rejected!
  const req3 = await dispatcher.requestAiAction('map.wipe', { target: 'layer-3' }, { userId: 'alice' });
  assert.equal(req3.status, 'requires_confirmation');
  activeInstance = 'map#2.0.0#b';
  await assert.rejects(
    () => dispatcher.confirmAndExecute(req3.ticket.ticketId, { userId: 'alice', action: 'map.wipe', input: { target: 'layer-3' } }),
    /inactive/
  );

  // Secondary check: permission revoked while awaiting confirmation -> rejected!
  activeInstance = 'map#1.0.0#a';
  const req4 = await dispatcher.requestAiAction('map.wipe', { target: 'layer-4' }, { userId: 'alice' });
  assert.equal(req4.status, 'requires_confirmation');
  currentPerms = [];
  await assert.rejects(
    () => dispatcher.confirmAndExecute(req4.ticket.ticketId, { userId: 'alice', action: 'map.wipe', input: { target: 'layer-4' } }),
    /Missing permissions/
  );
});

test('Review P0-3: concurrent idempotent calls with same callId execute handler ONCE and reject different params', async () => {
  const mock = createMockPluginContext({ instanceId: 'p#1' });
  const dispatcher = createActionDispatcher({ getCurrentUserId: () => 'alice' });
  let count = 0;

  dispatcher.registerAction(
    {
      name: 'echo.slow',
      description: 'Slow idempotent echo',
      risk: 'read',
      idempotent: true,
      inputSchema: z.string(),
      outputSchema: z.string(),
      async handler(raw) {
        count += 1;
        await new Promise(r => setTimeout(r, 15));
        return String(raw);
      }
    },
    'p',
    'p#1',
    mock.ctx
  );

  // Concurrent identical callId + identical input -> handler runs ONCE
  const [r1, r2] = await Promise.all([
    dispatcher.dispatchDynamic('echo.slow', 'hello', z.string(), { caller: 'user', callId: 'same' }),
    dispatcher.dispatchDynamic('echo.slow', 'hello', z.string(), { caller: 'user', callId: 'same' })
  ]);
  assert.equal(r1, 'hello');
  assert.equal(r2, 'hello');
  assert.equal(count, 1, 'Handler must execute exactly once for concurrent identical callId');

  // Reusing same callId with DIFFERENT params -> rejected
  await assert.rejects(
    () => dispatcher.dispatchDynamic('echo.slow', 'world', z.string(), { caller: 'user', callId: 'same' }),
    /Idempotency conflict/
  );
  assert.equal(dispatcher.getInFlightCount(), 0);
});

test('Review 88788b01-2: synchronous throw and async reject both clear inFlightMap and allow sequential retry with same callId', async () => {
  const mock = createMockPluginContext({ instanceId: 'p#2' });
  const dispatcher = createActionDispatcher({ getCurrentUserId: () => 'alice' });

  let syncCalls = 0;
  dispatcher.registerAction(
    {
      name: 'probe.syncThrow',
      description: 'Throws synchronously on first attempt',
      risk: 'read',
      idempotent: true,
      inputSchema: z.string(),
      outputSchema: z.string(),
      handler(raw) {
        syncCalls += 1;
        if (syncCalls === 1) throw new Error('sync boom');
        return `ok:${String(raw)}`;
      }
    },
    'p',
    'p#2',
    mock.ctx
  );

  let asyncCalls = 0;
  dispatcher.registerAction(
    {
      name: 'probe.asyncReject',
      description: 'Rejects asynchronously on first attempt',
      risk: 'read',
      idempotent: true,
      inputSchema: z.string(),
      outputSchema: z.string(),
      async handler(raw) {
        asyncCalls += 1;
        await Promise.resolve();
        if (asyncCalls === 1) throw new Error('async boom');
        return `ok:${String(raw)}`;
      }
    },
    'p',
    'p#2',
    mock.ctx
  );

  // Sync throw: 1st fails, inFlight cleared, 2nd retries & succeeds, 3rd replays cache
  await assert.rejects(
    () => dispatcher.dispatchDynamic('probe.syncThrow', 'v1', z.string(), { caller: 'user', callId: 'sync-1' }),
    /sync boom/
  );
  assert.equal(dispatcher.getInFlightCount(), 0, 'inFlightMap must have no residue after synchronous throw');
  assert.equal(
    await dispatcher.dispatchDynamic('probe.syncThrow', 'v1', z.string(), { caller: 'user', callId: 'sync-1' }),
    'ok:v1'
  );
  assert.equal(syncCalls, 2);
  assert.equal(
    await dispatcher.dispatchDynamic('probe.syncThrow', 'v1', z.string(), { caller: 'user', callId: 'sync-1' }),
    'ok:v1'
  );
  assert.equal(syncCalls, 2, 'Successful retry result should be cached for subsequent replay');
  assert.equal(dispatcher.getInFlightCount(), 0);

  // Async reject parity: 1st fails, inFlight cleared, 2nd retries & succeeds
  await assert.rejects(
    () => dispatcher.dispatchDynamic('probe.asyncReject', 'v2', z.string(), { caller: 'user', callId: 'async-1' }),
    /async boom/
  );
  assert.equal(dispatcher.getInFlightCount(), 0, 'inFlightMap must have no residue after async rejection');
  assert.equal(
    await dispatcher.dispatchDynamic('probe.asyncReject', 'v2', z.string(), { caller: 'user', callId: 'async-1' }),
    'ok:v2'
  );
  assert.equal(asyncCalls, 2);
  assert.equal(dispatcher.getInFlightCount(), 0);
});
