import type { RouteGrant } from './contracts.js';

const stableId = /^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,127}$/;
const permissionCode = /^[a-zA-Z0-9][a-zA-Z0-9._:/-]{0,255}$/;

export class AccessContractError extends Error {
  constructor(field: string) {
    super('Invalid access contract: ' + field);
    this.name = 'AccessContractError';
  }
}

export function fail(field: string): never {
  throw new AccessContractError(field);
}

export function record(value: unknown, required: readonly string[], optional: readonly string[] = []): Record<string, unknown> {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) fail('record');
  const proto = Object.getPrototypeOf(value);
  if (proto !== Object.prototype && proto !== null) fail('record prototype');
  const keys = Reflect.ownKeys(value);
  for (const key of keys) {
    if (typeof key !== 'string' || (!required.includes(key) && !optional.includes(key))) fail('unexpected field');
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (!descriptor || !('value' in descriptor)) fail('record accessor');
  }
  for (const key of required) if (!Object.hasOwn(value, key)) fail('missing field');
  return value as Record<string, unknown>;
}

export function id(value: unknown, field: string): string {
  return typeof value === 'string' && stableId.test(value) ? value : fail(field);
}

export function code(value: unknown): string {
  return typeof value === 'string' && permissionCode.test(value) ? value : fail('permission');
}

export function label(value: unknown): string {
  return typeof value === 'string' && value.trim() === value && value.length > 0 && value.length <= 160 &&
    !/[\x00-\x1f\x7f]/.test(value) ? value : fail('menu label');
}

export function list(value: unknown, max: number, field: string): unknown[] {
  if (!Array.isArray(value) || value.length > max) fail(field);
  // Read only own data properties; no sparse/overridden map or getter execution.
  if (Object.getPrototypeOf(value) !== Array.prototype) fail(field);
  if (Reflect.ownKeys(value).length !== value.length + 1) fail(field);
  const result: unknown[] = [];
  for (let i = 0; i < value.length; i++) {
    const descriptor = Object.getOwnPropertyDescriptor(value, i);
    if (!descriptor || !('value' in descriptor)) fail(field);
    result.push(descriptor.value);
  }
  return result;
}

export function grant(value: unknown): RouteGrant {
  if (!value || typeof value !== 'object') fail('grant');
  const kind = Object.getOwnPropertyDescriptor(value, 'kind')?.value;
  if (kind === 'page') {
    const v = record(value, ['kind', 'pageKey']);
    return Object.freeze({ kind, pageKey: id(v.pageKey, 'pageKey') });
  }
  if (kind === 'iframe') {
    const v = record(value, ['kind', 'resourceId']);
    return Object.freeze({ kind, resourceId: id(v.resourceId, 'resourceId') });
  }
  if (kind === 'external') {
    const v = record(value, ['kind', 'linkId']);
    return Object.freeze({ kind, linkId: id(v.linkId, 'linkId') });
  }
  return fail('grant kind');
}

export function grantKey(value: RouteGrant): string {
  switch (value.kind) {
    case 'page': return 'page:' + value.pageKey;
    case 'iframe': return 'iframe:' + value.resourceId;
    case 'external': return 'external:' + value.linkId;
  }
}
