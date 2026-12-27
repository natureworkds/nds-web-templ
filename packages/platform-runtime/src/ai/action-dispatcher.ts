import type { z } from 'zod';
import type {
  ActionCallContext,
  ActionCaller,
  AiActionSpec,
  NdsActionRegistry,
  NdsPluginContext
} from '@nds/plugin-sdk';
import { captureAuthorization, assertAuthorizationCurrent, guardedPluginContext, type AuthorizationProvider, type CapturedAuthorization } from './authorization.js';
import { canonicalParams, createConfirmationStore, type ConfirmationTicket } from './confirmation.js';

export interface ActionAuditRecord {
  readonly callId: string;
  readonly action: string;
  readonly caller: ActionCaller;
  readonly ownerId: string;
  readonly instanceId: string;
  readonly status: 'ok' | 'rejected' | 'error' | 'pending_confirmation' | 'replayed';
  readonly reason?: string;
  readonly durationMs: number;
  readonly timestamp: string;
}

export interface ActionDispatcherOptions {
  isInstanceActive?: (ownerId: string, instanceId: string) => boolean;
  getPermissions?: () => readonly string[];
  getCurrentUserId?: () => string | undefined;
  getAuthorization?: AuthorizationProvider;
  maxAuditLogs?: number;
  confirmationTtlMs?: number;
  now?: () => number;
}

export interface DispatchOptions {
  caller?: ActionCaller;
  expectedInstanceId?: string;
  callId?: string;
  userId?: string;
}

export type AiActionRequestResult<T = unknown> =
  | { status: 'executed'; output: T; callId: string }
  | { status: 'requires_confirmation'; ticket: ConfirmationTicket };

interface RegisteredAction {
  spec: AiActionSpec;
  ownerId: string;
  instanceId: string;
  ctx: NdsPluginContext;
}

interface CompletedIdempotentEntry {
  instanceId:string;
  canonicalInput: string;
  output: unknown;
}

interface InFlightIdempotentEntry {
  canonicalInput: string;
  promise: Promise<unknown>;
}

function resolveAllowedCallers(spec: AiActionSpec): ActionCaller[] {
  if (spec.allowedCallers) return spec.allowedCallers;
  return spec.risk === 'read' ? ['user', 'plugin', 'ai'] : ['user', 'plugin'];
}

function createCallId(): string {
  return `act-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function createActionDispatcher(options: ActionDispatcherOptions = {}) {
  const registry = new Map<string, RegisteredAction>();
  const auditLogs: ActionAuditRecord[] = [];
  const idempotencyCache = new Map<string, CompletedIdempotentEntry>();
  const inFlightMap = new Map<string, InFlightIdempotentEntry>();
  const confirmations = createConfirmationStore(options.confirmationTtlMs ?? 60_000, options.now);
  const maxLogs = options.maxAuditLogs ?? 200;

  function recordAudit(entry: ActionAuditRecord) {
    auditLogs.push(entry);
    if (auditLogs.length > maxLogs) auditLogs.shift();
  }

  function registerAction(spec: AiActionSpec, ownerId: string, instanceId: string, ctx: NdsPluginContext): () => void {
    const existing = registry.get(spec.name);
    if (existing && existing.ownerId !== ownerId) {
      throw new Error(`Action conflict: "${spec.name}" is already owned by "${existing.ownerId}"`);
    }
    registry.set(spec.name, { spec, ownerId, instanceId, ctx });
    return () => {
      if (registry.get(spec.name)?.instanceId !== instanceId) return;
      if (existing) registry.set(spec.name, existing);
      else registry.delete(spec.name);
    };
  }

  function unregisterByInstance(instanceId: string) {
    for (const [name, entry] of registry.entries()) {
      if (entry.instanceId === instanceId) registry.delete(name);
    }
    for(const [key,entry] of idempotencyCache)if(entry.instanceId===instanceId)idempotencyCache.delete(key);
  }

  function capture(userId?:string){
    return captureAuthorization(options.getAuthorization,userId,()=>options.getCurrentUserId?.(),()=>options.getPermissions?.()??[]);
  }
  function assertCurrent(auth:CapturedAuthorization,target:RegisteredAction){
    assertAuthorizationCurrent(auth,options.getAuthorization);
    if(options.isInstanceActive&&!options.isInstanceActive(target.ownerId,target.instanceId))
      throw new Error('Plugin instance is inactive');
  }

  function validateTarget(name: string, input: unknown, caller: ActionCaller, auth:CapturedAuthorization, expectedInstanceId?: string) {
    const target = registry.get(name);
    if (!target) throw new Error(`Action not found: ${name}`);

    const allowed = resolveAllowedCallers(target.spec);
    if (!allowed.includes(caller)) {
      throw new Error(`Caller "${caller}" is not allowed for ${target.spec.risk} action "${name}"`);
    }
    if (expectedInstanceId && expectedInstanceId !== target.instanceId) {
      throw new Error(`Stale instanceId for action "${name}": expected ${target.instanceId}`);
    }
    if (options.isInstanceActive && !options.isInstanceActive(target.ownerId, target.instanceId)) {
      throw new Error(`Plugin instance is inactive for action "${name}"`);
    }
    if(caller==='ai'&&auth.session&&!auth.session.allowUnclassified&&!auth.permissions.includes('ai:open'))throw new Error('Missing AI permission');
    const declared=target.spec.permissions??[];
    const requiredPerms=declared.length?declared:
      auth.session&&auth.session.allowUnclassified!==true?['action:'+name]:[];
    if (requiredPerms.length > 0) {
      const owned = new Set(auth.permissions);
      const missing = requiredPerms.filter(p => !owned.has(p));
      if (missing.length > 0) {
        throw new Error(`Missing permissions [${missing.join(', ')}] for action "${name}"`);
      }
    }
    const parsedInput = target.spec.inputSchema.safeParse(input);
    if (!parsedInput.success) {
      throw new Error(`Invalid input for action "${name}": ${parsedInput.error.message}`);
    }
    return { target, parsedData: parsedInput.data };
  }

  async function invokeValidated(
    target: RegisteredAction,
    parsedData: unknown,
    caller: ActionCaller,
    callId: string,
    auth:CapturedAuthorization
  ): Promise<unknown> {
    const start = performance.now();
    assertCurrent(auth,target);
    const effectiveUser=auth.userId;
    const idemKey=JSON.stringify([auth.key,target.spec.name,target.instanceId,callId]);
    const canonicalInput = canonicalParams(parsedData);

    if (target.spec.idempotent) {
      const completed = idempotencyCache.get(idemKey);
      if (completed) {
        if (completed.canonicalInput !== canonicalInput) {
          throw new Error(`Idempotency conflict: callId "${callId}" reused with different parameters`);
        }
        recordAudit({
          callId,
          action: target.spec.name,
          caller,
          ownerId: target.ownerId,
          instanceId: target.instanceId,
          status: 'replayed',
          durationMs: 0,
          timestamp: new Date().toISOString()
        });
        return completed.output;
      }

      const inFlight = inFlightMap.get(idemKey);
      if (inFlight) {
        if (inFlight.canonicalInput !== canonicalInput) {
          throw new Error(`Idempotency conflict: concurrent callId "${callId}" with different parameters`);
        }
        return inFlight.promise;
      }
    }

    const callCtx: ActionCallContext = {
      callId,
      caller,
      instanceId: target.instanceId,
      userId: effectiveUser
    };

    const runPromise = (async () => {
      // Defer handler execution until after inFlightMap.set so synchronous throws
      // always run finally() after insertion and never leave stale rejected entries.
      if (target.spec.idempotent) await Promise.resolve();
      try {
        assertCurrent(auth,target);
        const context=auth.session?guardedPluginContext(target.ctx,()=>assertCurrent(auth,target)):target.ctx;
        const rawOutput = await target.spec.handler(parsedData, context, callCtx);
        assertCurrent(auth,target);
        const output = target.spec.outputSchema ? target.spec.outputSchema.parse(rawOutput) : rawOutput;
        if (target.spec.idempotent) {
          if (idempotencyCache.size >= 200) {
            const oldest = idempotencyCache.keys().next().value;
            if (oldest) idempotencyCache.delete(oldest);
          }
          idempotencyCache.set(idemKey, { instanceId:target.instanceId, canonicalInput, output });
        }
        recordAudit({
          callId,
          action: target.spec.name,
          caller,
          ownerId: target.ownerId,
          instanceId: target.instanceId,
          status: 'ok',
          durationMs: Math.round(performance.now() - start),
          timestamp: new Date().toISOString()
        });
        return output;
      } catch (err) {
        const reason = err instanceof Error ? err.message : String(err);
        recordAudit({
          callId,
          action: target.spec.name,
          caller,
          ownerId: target.ownerId,
          instanceId: target.instanceId,
          status: 'error',
          reason,
          durationMs: Math.round(performance.now() - start),
          timestamp: new Date().toISOString()
        });
        throw err;
      } finally {
        if (target.spec.idempotent) inFlightMap.delete(idemKey);
      }
    })();

    if (target.spec.idempotent) {
      inFlightMap.set(idemKey, { canonicalInput, promise: runPromise });
    }
    return runPromise;
  }

  async function executeCore(name: string, input: unknown, opts: DispatchOptions = {}): Promise<unknown> {
    const start = performance.now();
    const callId = opts.callId ?? createCallId();
    const caller: ActionCaller = opts.caller ?? 'user';
    try {
      const auth=capture(opts.userId);
      const { target, parsedData } = validateTarget(name, input, caller, auth, opts.expectedInstanceId);
      if (target.spec.risk === 'dangerous' && caller === 'ai') {
        throw new Error(`Dangerous action "${name}" from AI requires human confirmation via requestAiAction()`);
      }
      return await invokeValidated(target, parsedData, caller, callId, auth);
    } catch (err) {
      const target = registry.get(name);
      recordAudit({
        callId,
        action: name,
        caller,
        ownerId: target?.ownerId ?? 'unknown',
        instanceId: target?.instanceId ?? 'unknown',
        status: 'rejected',
        reason: err instanceof Error ? err.message : String(err),
        durationMs: Math.round(performance.now() - start),
        timestamp: new Date().toISOString()
      });
      throw err;
    }
  }

  async function requestAiAction<T = unknown>(
    name: string,
    input: unknown,
    opts: Omit<DispatchOptions, 'caller'> = {}
  ): Promise<AiActionRequestResult<T>> {
    const callId = opts.callId ?? createCallId();
    const auth=capture(opts.userId);
    const { target, parsedData } = validateTarget(name, input, 'ai', auth, opts.expectedInstanceId);
    if (target.spec.risk === 'dangerous') {
      const ticket = confirmations.issueTicket({
        userId:auth.userId,
        ...(auth.session?{authorizationKey:auth.key}:{}),
        action: name,
        input: parsedData,
        ownerId: target.ownerId,
        instanceId: target.instanceId,
        callId
      });
      recordAudit({
        callId,
        action: name,
        caller: 'ai',
        ownerId: target.ownerId,
        instanceId: target.instanceId,
        status: 'pending_confirmation',
        durationMs: 0,
        timestamp: new Date().toISOString()
      });
      return { status: 'requires_confirmation', ticket };
    }
    const output = (await invokeValidated(target, parsedData, 'ai', callId, auth)) as T;
    return { status: 'executed', output, callId };
  }

  async function confirmAndExecute<T = unknown>(
    ticketId: string,
    params: { userId?: string; action: string; input: unknown }
  ): Promise<T> {
    const auth=capture(params.userId);
    const ticket = confirmations.consumeTicket(ticketId, {
      userId:auth.userId,
      ...(auth.session?{authorizationKey:auth.key}:{}),
      action: params.action,
      input: params.input
    });
    const { target, parsedData } = validateTarget(ticket.action, params.input, 'ai', auth, ticket.instanceId);
    return (await invokeValidated(target, parsedData, 'ai', ticket.callId, auth)) as T;
  }

  return {
    registerAction,
    unregisterByInstance,
    hasAction: (name: string) => registry.has(name),
    listActions: () => [...registry.keys()],
    getInFlightCount: () => inFlightMap.size,
    getAuditLogs: (): readonly ActionAuditRecord[] => [...auditLogs],
    requestAiAction,
    confirmAndExecute,
    rejectConfirmation: (ticketId: string) => confirmations.rejectTicket(ticketId),
    revokeConfirmations: () => confirmations.revokeAll(),
    revokeAuthorization:()=>{confirmations.revokeAll();idempotencyCache.clear();},
    async dispatch<K extends keyof NdsActionRegistry>(
      name: K,
      input: NdsActionRegistry[K]['input'],
      opts?: DispatchOptions
    ): Promise<NdsActionRegistry[K]['output']> {
      return (await executeCore(String(name), input, opts)) as NdsActionRegistry[K]['output'];
    },
    async dispatchDynamic<TOutput>(
      name: string,
      input: unknown,
      outputSchema: z.ZodType<TOutput>,
      opts?: DispatchOptions
    ): Promise<TOutput> {
      const raw = await executeCore(name, input, opts);
      return outputSchema.parse(raw);
    }
  };
}

export type ActionDispatcher = ReturnType<typeof createActionDispatcher>;
