export interface ConfirmationTicket {
  readonly ticketId: string;
  readonly userId: string;
  readonly action: string;
  readonly ownerId: string;
  readonly instanceId: string;
  readonly callId: string;
  readonly paramsHash: string;
  readonly inputPreview: string;
  readonly expiresAt: number;
}

interface StoredTicket extends ConfirmationTicket {
  consumed: boolean;
}

function stableStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
  const entries = Object.entries(value as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b));
  return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${stableStringify(v)}`).join(',')}}`;
}

/** 确定性参数摘要（Fowler-Noll-Vo 64-bit 风格双 32 位哈希，浏览器与 Node 同步可用） */
export function computeParamsHash(input: unknown): string {
  const canonical = stableStringify(input ?? null);
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < canonical.length; i += 1) {
    const ch = canonical.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `ph-${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

export interface IssueTicketInput {
  userId: string;
  action: string;
  input: unknown;
  ownerId: string;
  instanceId: string;
  callId: string;
  ttlMs?: number;
}

export interface ConsumeTicketCheck {
  userId: string;
  action: string;
  input: unknown;
}

export function createConfirmationStore(defaultTtlMs = 60_000, now: () => number = () => Date.now()) {
  const tickets = new Map<string, StoredTicket>();

  function issueTicket(params: IssueTicketInput): ConfirmationTicket {
    const ticketId = `cfm-${now()}-${Math.random().toString(36).slice(2, 8)}`;
    const paramsHash = computeParamsHash(params.input);
    const expiresAt = now() + (params.ttlMs ?? defaultTtlMs);
    const stored: StoredTicket = {
      ticketId,
      userId: params.userId,
      action: params.action,
      ownerId: params.ownerId,
      instanceId: params.instanceId,
      callId: params.callId,
      paramsHash,
      inputPreview: stableStringify(params.input ?? {}).slice(0, 240),
      expiresAt,
      consumed: false
    };
    tickets.set(ticketId, stored);
    return { ...stored };
  }

  function consumeTicket(ticketId: string, check: ConsumeTicketCheck): ConfirmationTicket {
    const stored = tickets.get(ticketId);
    if (!stored) throw new Error(`Invalid or unknown confirmation ticket: "${ticketId}"`);
    if (stored.consumed) throw new Error(`Confirmation ticket already consumed (replay rejected): "${ticketId}"`);
    if (now() > stored.expiresAt) {
      stored.consumed = true;
      throw new Error(`Confirmation ticket expired: "${ticketId}"`);
    }
    if (stored.userId !== check.userId) {
      throw new Error(`Confirmation user mismatch for ticket "${ticketId}"`);
    }
    if (stored.action !== check.action) {
      throw new Error(`Confirmation action mismatch for ticket "${ticketId}"`);
    }
    const actualHash = computeParamsHash(check.input);
    if (stored.paramsHash !== actualHash) {
      throw new Error(`Confirmation paramsHash mismatch (tampered input rejected) for ticket "${ticketId}"`);
    }
    stored.consumed = true;
    return { ...stored };
  }

  function rejectTicket(ticketId: string) {
    const stored = tickets.get(ticketId);
    if (stored) stored.consumed = true;
  }

  return {
    issueTicket,
    consumeTicket,
    rejectTicket,
    revokeAll: () => tickets.clear(),
    getTicket: (ticketId: string) => tickets.get(ticketId)
  };
}

export type ConfirmationStore = ReturnType<typeof createConfirmationStore>;
