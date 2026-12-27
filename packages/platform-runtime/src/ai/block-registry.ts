import type { AiBlockSpec } from '@nds/plugin-sdk';
import { capabilityAllowed, type AuthorizationProvider } from './authorization.js';

export interface RegisteredBlock {
  spec: AiBlockSpec;
  ownerId: string;
  instanceId: string;
}

export function createBlockRegistry(getAuthorization?:AuthorizationProvider) {
  const blocks = new Map<string, RegisteredBlock>();

  function registerBlock(spec: AiBlockSpec, ownerId: string, instanceId: string): () => void {
    const existing = blocks.get(spec.type);
    if (existing && existing.ownerId !== ownerId) {
      throw new Error(`AI block conflict: "${spec.type}" is already owned by "${existing.ownerId}"`);
    }
    blocks.set(spec.type, { spec, ownerId, instanceId });
    return () => {
      if (blocks.get(spec.type)?.instanceId !== instanceId) return;
      if (existing) blocks.set(spec.type, existing);
      else blocks.delete(spec.type);
    };
  }

  function unregisterByInstance(instanceId: string) {
    for (const [type, entry] of blocks.entries()) {
      if (entry.instanceId === instanceId) blocks.delete(type);
    }
  }

  function canAccessBlock(blockType:string,instanceId?:string){
    const block=blocks.get(blockType);
    return !!block&&(!instanceId||block.instanceId===instanceId)&&capabilityAllowed(getAuthorization,'block:'+blockType);
  }

  /** R21: 未声明 allowedActions 时默认拒绝触发任何动作 */
  function canTriggerAction(blockType: string, actionName: string): boolean {
    const entry = blocks.get(blockType);
    if (!entry||!canAccessBlock(blockType)) return false;
    const allowed = entry.spec.allowedActions;
    if (!allowed || allowed.length === 0) return false;
    return allowed.includes(actionName);
  }

  return {
    registerBlock,
    unregisterByInstance,
    getBlock: (type: string) => blocks.get(type),
    canAccessBlock,
    canTriggerAction,
    listBlocks: () => [...blocks.keys()]
  };
}

export type BlockRegistry = ReturnType<typeof createBlockRegistry>;
