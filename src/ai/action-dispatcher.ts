import type { z } from 'zod';
import type {
  ActionCallContext,
  ActionCaller,
  AiActionSpec,
  NdsActionRegistry,
  NdsPluginContext
} from '@nds/plugin-sdk';

export interface ActionAuditRecord {
  readonly callId: string;
  readonly action: string;
  readonly caller: ActionCaller;
  readonly ownerId: string;
  readonly instanceId: string;
  readonly status: 'ok' | 'rejected' | 'error';
  readonly reason?: string;
  readonly durationMs: number;
  readonly timestamp: string;
}

export interface ActionDispatcherOptions {
  isInstanceActive?: (ownerId: string, instanceId: string) => boolean;
  getPermissions?: () => readonly string[];
  getCurrentUserId?: () => string | undefined;
  maxAuditLogs?: number;
}

export interface DispatchOptions {
  caller?: ActionCaller;
  expectedInstanceId?: string;
  callId?: string;
}

interface RegisteredAction {
  spec: AiActionSpec;
  ownerId: string;
  instanceId: string;
  ctx: NdsPluginContext;
}

function resolveAllowedCallers(spec: AiActionSpec): ActionCaller[] {
  if (spec.allowedCallers) return spec.allowedCallers;
  // R06: write 与 dangerous 动作默认不包含 AI 调用者
  return spec.risk === 'read' ? ['user', 'plugin', 'ai'] : ['user', 'plugin'];
}

function createCallId(): string {
  return `act-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function createActionDispatcher(options: ActionDispatcherOptions = {}) {
  const registry = new Map<string, RegisteredAction>();
  const auditLogs: ActionAuditRecord[] = [];
  const maxLogs = options.maxAuditLogs ?? 200;

  function recordAudit(entry: ActionAuditRecord) {
    auditLogs.push(entry);
    if (auditLogs.length > maxLogs) auditLogs.shift();
  }

  function registerAction(spec: AiActionSpec, ownerId: string, instanceId: string, ctx: NdsPluginContext) {
    const existing = registry.get(spec.name);
    if (existing && existing.ownerId !== ownerId) {
      throw new Error(`Action conflict: "${spec.name}" is already owned by "${existing.ownerId}"`);
    }
    registry.set(spec.name, { spec, ownerId, instanceId, ctx });
  }

  function unregisterByInstance(instanceId: string) {
    for (const [name, entry] of registry.entries()) {
      if (entry.instanceId === instanceId) registry.delete(name);
    }
  }

  async function executeCore(name: string, input: unknown, opts: DispatchOptions = {}): Promise<unknown> {
    const start = performance.now();
    const callId = opts.callId ?? createCallId();
    const caller: ActionCaller = opts.caller ?? 'user';
    const target = registry.get(name);

    const fail = (status: 'rejected' | 'error', reason: string): never => {
      recordAudit({
        callId,
        action: name,
        caller,
        ownerId: target?.ownerId ?? 'unknown',
        instanceId: target?.instanceId ?? 'unknown',
        status,
        reason,
        durationMs: Math.round(performance.now() - start),
        timestamp: new Date().toISOString()
      });
      throw new Error(reason);
    };

    if (!target) return fail('rejected', `Action not found: ${name}`);

    const allowed = resolveAllowedCallers(target.spec);
    if (!allowed.includes(caller)) {
      return fail('rejected', `Caller "${caller}" is not allowed for ${target.spec.risk} action "${name}"`);
    }

    if (opts.expectedInstanceId && opts.expectedInstanceId !== target.instanceId) {
      return fail('rejected', `Stale instanceId for action "${name}": expected ${target.instanceId}`);
    }

    if (options.isInstanceActive && !options.isInstanceActive(target.ownerId, target.instanceId)) {
      return fail('rejected', `Plugin instance is inactive for action "${name}"`);
    }

    const requiredPerms = target.spec.permissions ?? [];
    if (requiredPerms.length > 0) {
      const owned = new Set(options.getPermissions?.() ?? []);
      const missing = requiredPerms.filter(p => !owned.has(p));
      if (missing.length > 0) {
        return fail('rejected', `Missing permissions [${missing.join(', ')}] for action "${name}"`);
      }
    }

    const parsedInput = target.spec.inputSchema.safeParse(input);
    if (!parsedInput.success) {
      return fail('rejected', `Invalid input for action "${name}": ${parsedInput.error.message}`);
    }

    const callCtx: ActionCallContext = {
      callId,
      caller,
      instanceId: target.instanceId,
      userId: options.getCurrentUserId?.()
    };

    try {
      const rawOutput = await target.spec.handler(parsedInput.data, target.ctx, callCtx);
      const output = target.spec.outputSchema ? target.spec.outputSchema.parse(rawOutput) : rawOutput;
      recordAudit({
        callId,
        action: name,
        caller,
        ownerId: target.ownerId,
        instanceId: target.instanceId,
        status: 'ok',
        durationMs: Math.round(performance.now() - start),
        timestamp: new Date().toISOString()
      });
      return output;
    } catch (err) {
      fail('error', err instanceof Error ? err.message : String(err));
    }
  }

  return {
    registerAction,
    unregisterByInstance,
    hasAction: (name: string) => registry.has(name),
    listActions: () => [...registry.keys()],
    getAuditLogs: (): readonly ActionAuditRecord[] => [...auditLogs],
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
