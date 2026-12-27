import { sanitizeValue } from './redaction.js';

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
  authorizationKey?:string;
  canonicalInput:string;
}

function stableStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
  const entries = Object.entries(value as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b));
  return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${stableStringify(v)}`).join(',')}}`;
}

export function canonicalParams(input:unknown):string{return stableStringify(input??null);}

/** 确定性参数摘要（Fowler-Noll-Vo 64-bit 风格双 32 位哈希，浏览器与 Node 同步可用） */
export function computeParamsHash(input: unknown): string {
  const canonical = canonicalParams(input);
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
  authorizationKey?:string;
}

export interface ConsumeTicketCheck {
  userId: string;
  authorizationKey?:string;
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
      inputPreview: stableStringify(sanitizeValue(params.input??{},240)).slice(0,240),
      canonicalInput:canonicalParams(params.input),
      expiresAt,
      consumed: false,
      ...(params.authorizationKey?{authorizationKey:params.authorizationKey}:{})
    };
    tickets.set(ticketId, stored);
    const {authorizationKey:_sessionKey,canonicalInput:_input,consumed:_consumed,...ticket}=stored;
    return ticket;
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
    if(stored.authorizationKey!==check.authorizationKey)throw new Error('Confirmation authorization session mismatch');
    if (stored.action !== check.action) {
      throw new Error(`Confirmation action mismatch for ticket "${ticketId}"`);
    }
    const actualHash = computeParamsHash(check.input);
    if (stored.paramsHash !== actualHash||stored.canonicalInput!==canonicalParams(check.input)) {
      throw new Error(`Confirmation paramsHash mismatch (tampered input rejected) for ticket "${ticketId}"`);
    }
    stored.consumed = true;
    const {authorizationKey:_sessionKey,canonicalInput:_input,consumed:_consumed,...ticket}=stored;
    return ticket;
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
    getTicket: (ticketId: string) => {
      const stored=tickets.get(ticketId);
      if(!stored)return undefined;
      const {authorizationKey:_sessionKey,canonicalInput:_input,...ticket}=stored;
      return ticket;
    }
  };
}

export type ConfirmationStore = ReturnType<typeof createConfirmationStore>;
