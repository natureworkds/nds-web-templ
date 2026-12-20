import type { App, Component, ComputedRef } from 'vue';
import type { Pinia } from 'pinia';
import type { RouteRecordRaw } from 'vue-router';
import type { z } from 'zod';

export type ShellType = 'admin' | 'screen' | 'blank';
export type ActionRiskLevel = 'read' | 'write' | 'dangerous';
export type ActionCaller = 'user' | 'plugin' | 'ai';

/** 调用级上下文契约（R06） */
export interface ActionCallContext {
  readonly callId: string;
  readonly caller: ActionCaller;
  readonly instanceId: string;
  readonly userId?: string;
}

/** 1. 面向 Generative UI 的白名单动态卡片契约（R21：未声明 allowedActions 默认拒绝触发任何动作） */
export interface AiBlockSpec<TProps = Record<string, unknown>> {
  type: string;
  title: string;
  description: string;
  propsSchema: z.ZodType<TProps>;
  component: Component | (() => Promise<Component>);
  shells?: ShellType[];
  allowedActions?: string[];
}

/** 2. 语义化动作契约（R06：write 与 dangerous 动作默认不包含 AI 调用者） */
export interface AiActionSpec<TInput = unknown, TOutput = unknown> {
  name: string;
  description: string;
  inputSchema: z.ZodType<TInput>;
  outputSchema?: z.ZodType<TOutput>;
  risk: ActionRiskLevel;
  permissions?: string[];
  resourceScope?: string;
  allowedCallers?: ActionCaller[];
  idempotent?: boolean;
  shells?: ShellType[];
  handler(input: TInput, ctx: NdsPluginContext, callCtx: ActionCallContext): Promise<TOutput> | TOutput;
}

/** 3. 页面/插件语义上下文 Provider（R19：支持异步与 AbortSignal 取消，300ms 超时忽略） */
export interface AiContextProvider {
  id: string;
  getContext(
    ctx: NdsPluginContext,
    signal: AbortSignal
  ): Promise<Record<string, unknown> | null> | Record<string, unknown> | null;
}

/** 动作注册表接口：输入输出成对声明（R23） */
export interface NdsActionRegistry {
  'map.flyTo': {
    input: { lng: number; lat: number; zoom?: number };
    output: { success: boolean; duration: number };
  };
}

/** 逻辑服务注册表接口（通过模块扩展声明强类型请求客户端） */
export interface NdsServiceRegistry {}

/** 4. 宿主注入给插件的受控上下文（R04/R05/R23） */
export interface NdsPluginContext {
  readonly instanceId: string;
  readonly app: App;
  readonly pinia: Pinia;
  readonly assetsBase?: string;
  readonly shell: {
    current: ComputedRef<ShellType>;
    themeMode: ComputedRef<'light' | 'dark'>;
  };
  getRequestClient<K extends keyof NdsServiceRegistry>(serviceName: K): NdsServiceRegistry[K];
  getRequestClient(serviceName: string): unknown;
  actions: {
    dispatch<K extends keyof NdsActionRegistry>(
      name: K,
      input: NdsActionRegistry[K]['input']
    ): Promise<NdsActionRegistry[K]['output']>;
    dispatchDynamic<TOutput>(name: string, input: unknown, outputSchema: z.ZodType<TOutput>): Promise<TOutput>;
  };
  events: {
    emit: (event: string, payload: unknown) => void;
    on: (event: string, handler: (payload: unknown) => void) => () => void;
  };
  ai: {
    openAssistant: (presetPrompt?: string) => void;
    provideContext: (provider: AiContextProvider) => void;
  };
  onDispose: (cleanup: () => void) => void;
}

/** 5. 独立插件入口契约 */
export interface NdsPlugin<TOptions = void> {
  id: string;
  version: string;
  shells?: ShellType[];
  mountPrefix?: string;
  requires?: Record<string, string>;
  optionalRequires?: Record<string, string>;
  install?: (ctx: NdsPluginContext, options?: TOptions) => void | Promise<void>;
  deactivate?: () => void | Promise<void>;
  routes?: RouteRecordRaw[];
  locales?: Record<string, Record<string, unknown>>;
  slots?: Record<string, Component>;
  aiBlocks?: AiBlockSpec[];
  actions?: AiActionSpec[];
  contextProviders?: AiContextProvider[];
}

/** 6. 远程热插拔清单契约（含 ADR-0003 锁定的版本限定容器命名字段） */
export interface RemotePluginManifest {
  id: string;
  version: string;
  sdkRange: string;
  entry: string;
  remoteName?: string;
  exposedModule?: string;
  assetsBase?: string;
  styles?: string[];
  requiredHostCapabilities?: string[];
  requires?: Record<string, string>;
  optionalRequires?: Record<string, string>;
  shells?: ShellType[];
  integrity: string;
  signature?: string;
}
