import type { App, Component, ComputedRef } from 'vue';
import type { Pinia } from 'pinia';
import type { RouteRecordRaw } from 'vue-router';

export type ShellType = 'admin' | 'screen' | 'blank';
export type ActionRiskLevel = 'read' | 'write' | 'dangerous';
export type ActionCaller = 'user' | 'plugin' | 'ai';

/** Runtime singleton identity token for M0 verification */
export const SDK_RUNTIME_IDENTITY = Object.freeze({
  token: Symbol('nds-plugin-sdk-singleton'),
  createdAt: Date.now()
});

export interface ActionCallContext {
  readonly callId: string;
  readonly caller: ActionCaller;
  readonly instanceId: string;
  readonly userId?: string;
}

export interface AiActionSpec<TInput = unknown, TOutput = unknown> {
  name: string;
  description: string;
  risk: ActionRiskLevel;
  allowedCallers?: ActionCaller[];
  handler(input: TInput, ctx: NdsPluginContext, callCtx: ActionCallContext): Promise<TOutput> | TOutput;
}

export interface RequestClientLike {
  get<T = unknown>(path: string, init?: RequestInit): Promise<T>;
}

export interface NdsPluginContext {
  readonly instanceId: string;
  readonly app: App;
  readonly pinia: Pinia;
  readonly assetsBase?: string;
  readonly shell: {
    current: ComputedRef<ShellType>;
    themeMode: ComputedRef<'light' | 'dark'>;
  };
  getRequestClient(serviceName: string): RequestClientLike;
  actions: {
    dispatch<TInput = unknown, TOutput = unknown>(name: string, input: TInput): Promise<TOutput>;
  };
  events: {
    emit: (event: string, payload: unknown) => void;
    on: (event: string, handler: (payload: unknown) => void) => () => void;
  };
  onDispose: (cleanup: () => void) => void;
}

export interface SharedRuntimeSnapshot {
  vueRef: unknown;
  piniaCreate: unknown;
  routerCreate: unknown;
  tdesignButton: unknown;
  sdkIdentity: typeof SDK_RUNTIME_IDENTITY;
  pluginVersion: string;
}

export interface NdsPlugin<TOptions = void> {
  id: string;
  version: string;
  shells?: ShellType[];
  install?: (ctx: NdsPluginContext, options?: TOptions) => void | Promise<void>;
  deactivate?: () => void | Promise<void>;
  routes?: RouteRecordRaw[];
  slots?: Record<string, Component>;
  actions?: AiActionSpec[];
  inspectSharedRuntime?: () => SharedRuntimeSnapshot;
}

export interface RemotePluginManifest {
  id: string;
  version: string;
  sdkRange: string;
  entry: string;
  /** Optional container / remote name for Module Federation */
  remoteName?: string;
  /** Optional exposed module key for Module Federation */
  exposedModule?: string;
  assetsBase?: string;
  styles?: string[];
  requiredHostCapabilities?: string[];
  shells?: ShellType[];
  integrity: string;
}

export function defineNdsPlugin<TOptions = void>(plugin: NdsPlugin<TOptions>): NdsPlugin<TOptions> {
  return plugin;
}
