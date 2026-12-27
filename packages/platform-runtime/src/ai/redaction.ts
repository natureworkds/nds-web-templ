const SENSITIVE_KEY_RE = /(?:token|password|passwd|secret|authorization|cookie|api[-_]?key|access[-_]?key|id[-_]?card|phone|mobile)/iu;
const BEARER_VALUE_RE = /\bBearer\s+[A-Za-z0-9._~+/=-]+/giu;
const CN_PHONE_RE = /\b1[3-9]\d{9}\b/gu;

export function sanitizeValue(value: unknown, maxItemChars: number, depth = 0): unknown {
  if (depth > 4) return '[MAX_DEPTH]';
  if (typeof value === 'string') {
    const masked = value.replace(BEARER_VALUE_RE, 'Bearer [REDACTED]').replace(CN_PHONE_RE, '[REDACTED_PHONE]');
    return masked.length > maxItemChars ? `${masked.slice(0, maxItemChars)}...[TRUNCATED]` : masked;
  }
  if (Array.isArray(value)) {
    return value.slice(0, 30).map(item => sanitizeValue(item, maxItemChars, depth + 1));
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      Object.defineProperty(out,k,{value:SENSITIVE_KEY_RE.test(k)?'[REDACTED]':sanitizeValue(v,maxItemChars,depth+1),enumerable:true,configurable:true,writable:true});
    }
    return out;
  }
  return value;
}
