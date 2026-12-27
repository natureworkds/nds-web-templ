import { z } from 'zod';
import type { NdsPlugin } from './types.js';

export * from './types.js';

/** 内置无返回值指令动作 Schema，降低 dispatchDynamic 样板代码（R23） */
export const VoidOutputSchema = z.void();

/** 共享运行时单例身份标识（供宿主与远程插件校验单例一致，R01） */
export const SDK_RUNTIME_IDENTITY = Object.freeze({
  token: Symbol('nds-plugin-sdk-v3-singleton'),
  sdkVersion: '3.0.0'
});

/**
 * 按 ADR-0003 规范生成版本限定的 Module Federation 远程容器名。
 * 例如: normalizeRemoteContainerName('nds-plugin-map', '1.1.0') -> 'nds_plugin_map__v1_1_0'
 */
export function normalizeRemoteContainerName(pluginId: string, version: string): string {
  const normId = pluginId.replace(/[^a-zA-Z0-9]/g, '_').replace(/^_+|_+$/g, '');
  const normVer = version.replace(/[^a-zA-Z0-9]/g, '_').replace(/^_+|_+$/g, '');
  return `${normId}__v${normVer}`;
}

export function defineNdsPlugin<TOptions = void>(plugin: NdsPlugin<TOptions>): NdsPlugin<TOptions> {
  return plugin;
}
