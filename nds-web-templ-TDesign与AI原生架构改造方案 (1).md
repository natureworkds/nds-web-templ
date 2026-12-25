# 

# `nds-web-templ 3.0` 全新建设：TDesign 与 AI 原生架构方案（v2.0 · 三方评审修订版）

- **版本**：v2.1（封版基线 · 回应二轮复核，供 M0 启动与工程规划使用）  
- **日期**：2026-12-19  
- **范围**：从 3.0.0 全新建设，不迁移、不维护、不兼容 2.x；不预设历史补丁，仅在新工程复现对应问题后再评估。  
- **状态**：架构文档已封版，直接进入 M0 生产级原型规划与验证（暂缓冻结 SDK 与 AI 写操作，待 M0/M4 实测签收）  
- **涉及仓库**：  
  - 主框架模板：`https://github.com/natureworkds/nds-web-templ`（当前分支：`feat/nds-api-rebuild`）  
  - 配套后端契约扩展：`https://github.com/natureworkds/nds-request-api-ae`（当前分支：`feat/nds-api-rebuild`）  
  - 目标 UI 参考底座：`https://github.com/tencent/tdesign-vue-next-starter`  
  - AI 组件与引擎：`@tdesign-vue-next/chat`（TDesign 官方 Vue 3 AI 包，基于 `0.7.0` 调研）

---

## 一、背景与改造意图

### 1.1 为什么发起本次改造

过去，`nds-web-templ` 的核心定位是“基于 Quasar 的插件化前端基座”，`nds-request-api-ae` 的定位是“对接后端、生成强类型客户端与 API 文档的 Quasar App Extension（AE）”。这套组合在**传统人工作业模式**下已经非常成熟，但面对 AI 时代的新需求，底层假设已经发生变化：

| 维度 | 传统前端框架假设 | AI 时代新假设 |
| :---- | :---- | :---- |
| 代码生产者 | 主要是人类开发者 | 人类 \+ Coding Agent（如 Codex / Cursor / OpenCode） |
| 界面消费者 | 主要是人类（视觉 \+ 鼠标/键盘） | 人类 \+ 业务 Agent（需要读取上下文、调用动作） |
| 界面形态 | 编译期静态确定 | 确定性骨架 \+ 运装行时动态组（Generative UI） |

因此，本次架构设计确立为**从 3.0.0 全新建设面向 AI 原生的高内聚前端基座**，不背负 2.x 历史包袱：

1. **降低框架熵值**：放弃多 UI 库适配和隐式路由代码生成，从第一行代码起全面采用单一成熟的 TDesign 体系与显式路由，让人和 Coding Agent 都能用更低的认知成本产出稳定代码。  
2. **打通 AI 原生能力**：默认集成 `@tdesign-vue-next/chat`，依托其内置的 `ChatEngine`（支持 AG-UI / A2UI 协议、流式更新与无头 EventBus）以及 `zod` \+ `@json-render/core` 渲染机制，让业务组件“一次沉淀，人机双端复用”。  
3. **支持多端产品形态**：突破单纯中后台管理系统的限制，通过“同底座、多 Shell”架构，同时覆盖传统中后台（`AdminShell`）与大屏端等非中后台产品（`ScreenShell`）。  
4. **建立独立插件生态**：为后续大量独立维护的地图组件、业务组件和领域模块确立统一的接入契约（`@nds/plugin-sdk`），实现主框架与业务插件的解耦演进。

### 1.2 与 `nds-request-api-ae` 的架构协同

在 `nds-web-templ 3.0` 中打通 TDesign、统一插件契约与 AI 运行时层，直接复用 `nds-request-api-ae` 已成熟的请求运行时底座（HTTP/SSE/WebSocket、认证双链与有界资源管理）。随后在 `nds-request-api-ae` 的 `model/` \+ `projection/` 管线上平滑扩展面向 Agent 的 Tool / MCP Schema 导出，完成前后端一体化 AI 闭环。

---

## 二、架构基线与核心目标

本方案确立 3.0.0 为全新工程起点，不执行任何 2.x 旧代码迁移与清理包袱阶段，直接继承已有沉淀并确立清晰边界：

### 2.1 直接延续的优质工程资产

- **开发期 AI 治理完善**：两仓均已建立统一的 `AGENTS.md`（覆盖 Codex/Cursor/OpenCode）、`config/directory-policy.json` 以及 AR-01~~AR-09 工程约束（单文件目标 200~~300 行、规则单一来源、可追溯验证）。  
- **Quasar 构建宿主层克制清晰**：`nds-web-templ` 继续以 Quasar（`@quasar/app-vite`）作为宿主外壳，复用其跨平台打包能力与 Boot 生命周期（含 `app.onUnmount` 与 HMR `dispose`），并通过 `@nds/plugin-sdk` 屏蔽 Quasar 启动细节。  
- **请求运行时能力扎实**：`nds-request-api-ae`（`3.0.0-rc.1` / `rc.2` 演进中）已具备 HTTP / SSE / WebSocket、认证双链、有界资源控制、幂等与投影助手，且 CLI 侧已打通 `sources → model → comparison（破坏性检测）→ generation → projection`。  
- **已有策略与白名单基因**：`nds-api.config.json` 已支持 `operationAliases` 和 `operationPolicy`（如显式声明 `auth` 及原因）；`src/ui-libs/` 的 `whitelist.ts` 也体现了受控组件白名单思维。

### 2.2 3.0 架构聚焦解决的系统目标

- **纯粹的单一组件库生态**：全新工程直接接入标准 `tdesign-vue-next`，不引入任何多库抽象层，使人和 Coding Agent 均能精准生成无歧义的 TDesign 组件。  
- **工业级运行期 AI 协同运行时**：内置统一动作调度总闸（`ActionDispatcher`）、敏感数据脱敏与上下文剪枝汇聚器（`ContextHub`）、白名单动态组件渲染（`BlockRegistry`）及人工确认绑定原语。  
- **同底座多 Shell 架构**：一套核心状态与长连接底座，无缝支撑中后台（`AdminShell`）、科技大屏（`ScreenShell`）与独立/嵌入页（`BlankShell`）。  
- **显式模块化路由与独立插件生态**：纯粹基于标准 Vue Router 路由模型，实现现场免重建热插拔与业务模块自由组装（App-as-a-Plugin）。

---

## 三、已拍板的核心架构边界与决策

| 决策领域 | 架构师最终拍板结论 | 实施规范与边界要求 |
| :---- | :---- | :---- |
| **UI 与样式体系** | **全面收敛至 `tdesign-vue-next`**；样式默认使用 Less 或纯 CSS Variables，彻底不使用 SCSS | 参考 `tdesign-vue-next-starter`；去除 SCSS 依赖与注入；UnoCSS 仅作为轻量原子布局胶水层，禁止硬编码主题色或覆写控件私有样式。 |
| **宿主技术栈定位** | **继续保留 Quasar（`@quasar/app-vite`）+ `nds-request-api-ae`** | 复用跨平台构建与经过长期实战检验的 HTTP/SSE/WS 底座；通过 `@nds/plugin-sdk` 屏蔽 Quasar 启动细节，业务模块不依赖 Quasar 具体启动流程。 |
| **路由与多 Shell** | **显式模块化 Vue Router `RouteRecordRaw`；同底座多 Shell 架构** | 原生支持 `AdminShell`（含官方 3 种 \+ 拓展 3 种共 6 种布局）、`ScreenShell`（`scale / fluid-hud`）与 `BlankShell`。跨 Shell 跳转保持认证与长连接不中断。 |
| **业务自由组装** | **“同一业务入口，三种运行方式”（App-as-a-Plugin）** | 业务全部收口至 `src/features/<domain>/`，通过 `plugin-export.ts` 导出标准插件。既可作为独立应用运行，也可静态或远程动态装入宿主 C。 |
| **现场热插拔机制** | **首发采用 Vite Module Federation；主工程不重构建热插拔为硬性要求** | 首发仅维护 Module Federation 一套标准；若 M0 实测与 Quasar Vite 存在不可控冲突则受控回退 Remote ESM。严禁同时维护两套运行时。 |
| **插件信任边界** | **首期明确为“仅加载审核通过的可信内部/生态插件（同页运行）”** | 明确不做不受信任第三方代码的硬沙箱隔离；通过受控 SDK API、静态 Lint 规则与 Manifest SRI/哈希签名实现协同管控。 |
| **AI 集成策略** | **默认提供助手入口 \+ 按需懒加载初始化 `ChatEngine`** | 默认集成 `@tdesign-vue-next/chat`，用户不打开 AI 时不初始化引擎；AI 模块故障或网络超时绝不阻塞主业务界面与传统操作。 |
| **动作与事件解耦** | **动作调度（`ctx.actions`）与事件总线（`ctx.events`）独立于聊天引擎** | 即使关闭或未引入 AI 模块，人类点击界面触发的动作及跨插件联动完全正常可用。 |
| **版本与验收门禁** | **3.0.0 全新起建，不维护 2.x 分支；建立 3.0 自身跨平台与压力基线** | 不预设历史补丁，出现问题按全新工程复现并修复；沿用 macOS \+ Windows 与 RL30 资源压力测试，CI 跑 10\~20 轮，发版前跑 100 轮动态装卸无内存泄漏。 |

---

## 四、目标架构设计

### 4.1 总体分层视图

```
flowchart TB
  subgraph Ecosystem["独立插件生态（独立仓库 / SemVer 发版）"]
    P1["@nds-plugin/map-gis（地图组件 / 动作 / AI 卡片）"]
    P2["@nds-plugin/biz-*（领域业务组件 / 动作 / AI 卡片）"]
    AE["Quasar AE（仅构建期 / 底层能力，如 nds-request-api-ae）"]
  end

  subgraph Contract["统一协议层"]
    SDK["@nds/plugin-sdk（defineNdsPlugin / Types / zod Schema / Testing Mock）"]
  end

  subgraph Host["nds-web-templ 主框架（Quasar Vite 外壳）"]
    Shells["多壳层布局：AdminShell / ScreenShell / BlankShell"]
    AIRuntime["AI 原生运行时：ChatEngine 桥接 / ActionDispatcher / BlockRegistry / ContextHub"]
    PluginHost["PluginHost：兼容性校验 / 路由与槽位挂载 / 生命周期 dispose"]
    Base["共享底座：Vue 3.5 + Pinia + Vue Router 5 + TDesign + @tdesign-vue-next/chat + nds-request-api"]
  end

  P1 --> SDK
  P2 --> SDK
  PluginHost --> SDK
  P1 --> PluginHost
  P2 --> PluginHost
  AE --> Base
  PluginHost --> Shells
  PluginHost --> AIRuntime
  Shells --> Base
  AIRuntime --> Base
```

### 4.2 核心契约定义（`@nds/plugin-sdk`）

在 `packages/plugin-sdk/` 中定义标准类型契约，全面修复 R04、R05、R06、R15、R17、R20、R22、R23 评审意见。该包不含重运行时逻辑，仅负责强类型定义、Schema 校验工具与 Testing Mock。

```ts
// packages/plugin-sdk/src/types.ts
import type { App, Component, ComputedRef } from 'vue';
import type { Pinia } from 'pinia';
import type { RouteRecordRaw } from 'vue-router';
import type { z } from 'zod';

export type ShellType = 'admin' | 'screen' | 'blank';
export type ActionRiskLevel = 'read' | 'write' | 'dangerous';
export type ActionCaller = 'user' | 'plugin' | 'ai';

/** 调用级上下文契约（R06） */
export interface ActionCallContext {
  readonly callId: string; // 调用级幂等键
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
  /** 白名单：限制该卡片允许触发的动作名；未声明时默认拒绝任何动作触发 */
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
  /** 允许的调用者来源：write/dangerous 默认仅 ['user', 'plugin']，需显式声明 'ai' */
  allowedCallers?: ActionCaller[];
  idempotent?: boolean;
  shells?: ShellType[];
  handler(input: TInput, ctx: NdsPluginContext, callCtx: ActionCallContext): Promise<TOutput> | TOutput;
}

/** 3. 页面/插件语义上下文 Provider（R19：支持异步与 AbortSignal 取消，300ms 超时忽略） */
export interface AiContextProvider {
  id: string;
  getContext(ctx: NdsPluginContext, signal: AbortSignal): Promise<Record<string, unknown> | null> | Record<string, unknown> | null;
}

/** 动作注册表接口：升级为成对输入输出声明（R23） */
export interface NdsActionRegistry {
  'map.flyTo': {
    input: { lng: number; lat: number; zoom?: number };
    output: { success: boolean; duration: number };
  };
}
export interface NdsServiceRegistry {}

/** 4. 宿主注入给插件的受控上下文（R04：仅可信插件受控访问 app/pinia，副作用必须由 onDispose 清理） */
export interface NdsPluginContext {
  readonly instanceId: string;
  readonly app: App;
  readonly pinia: Pinia;
  readonly shell: {
    current: ComputedRef<ShellType>;
    themeMode: ComputedRef<'light' | 'dark'>;
  };
  getRequestClient<K extends keyof NdsServiceRegistry>(serviceName: K): NdsServiceRegistry[K];
  getRequestClient(serviceName: string): unknown;
  /** 独立动作调度总闸（R23 选项 A：拆分为静态成对推导与强制 Schema 的动态调用） */
  actions: {
    dispatch<K extends keyof NdsActionRegistry>(name: K, input: NdsActionRegistry[K]['input']): Promise<NdsActionRegistry[K]['output']>;
    dispatchDynamic<TOutput>(name: string, input: unknown, outputSchema: z.ZodType<TOutput>): Promise<TOutput>;
  };
  events: {
    emit: (event: string, payload: unknown) => void;
    on: (event: string, handler: (payload: any) => void) => () => void;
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
  install?: (ctx: NdsPluginContext, options?: TOptions) => void | Promise<void>;
  deactivate?: () => void | Promise<void>;
  routes?: RouteRecordRaw[];
  locales?: Record<string, Record<string, unknown>>;
  slots?: Record<string, Component>;
  aiBlocks?: AiBlockSpec[];
  actions?: AiActionSpec[];
  contextProviders?: AiContextProvider[];
}

/** 6. 远程热插拔清单契约 */
export interface RemotePluginManifest {
  id: string;
  version: string;
  sdkRange: string;
  entry: string;
  assetsBase?: string;
  styles?: string[];
  requiredHostCapabilities?: string[];
  requires?: Record<string, string>;
  optionalRequires?: Record<string, string>;
  shells?: ShellType[];
  integrity: string;
  signature?: string;
}
```

**远程插件可执行示例清单 JSON（格式占位示例 · 非真实构建摘要）：** 注：`integrity` 须由真实构建产物生成，校验范围覆盖可信清单来源、入口脚本、样式表及动态分块。

```json
{
  "id": "nds-plugin-map",
  "version": "1.2.0",
  "sdkRange": "^3.0.0",
  "entry": "https://static.cdn.internal/plugins/map/1.2.0/remoteEntry.js",
  "assetsBase": "https://static.cdn.internal/plugins/map/1.2.0/",
  "styles": ["https://static.cdn.internal/plugins/map/1.2.0/style.css"],
  "requiredHostCapabilities": ["canvas-webgl", "storage-indexeddb"],
  "requires": { "@nds-plugin/gis-core": "^2.1.0" },
  "optionalRequires": { "@nds-plugin/weather": "^1.0.0" },
  "shells": ["screen", "admin"],
  "integrity": "sha256-47DEQpj8HBSa+/TImW+5JCeuQeRkm5NMpJWZG3hSuFU="
}
```

**SDK 类型推导与编译期护栏（正反例）：**

```ts
// packages/plugin-sdk/test/guard-examples.ts
import { z } from 'zod';
import type { NdsPluginContext } from '@nds/plugin-sdk';

declare const ctx: NdsPluginContext;

// ✅ 正例 1：已注册动作成对推导输入与输出，严格类型匹配
const res1 = await ctx.actions.dispatch('map.flyTo', { lng: 116.4, lat: 39.9, zoom: 12 });
console.log(res1.duration); // TypeScript 识别为 number

// ✅ 正例 2：未预注册动作通过 dispatchDynamic 强制传入 outputSchema，无返回值传入 z.void()
const res2 = await ctx.actions.dispatchDynamic('dynamic.action', {}, z.object({ count: z.number() }));
console.log(res2.count); // 识别为 number

// ❌ 反例 1：入参类型错误编译失败
// @ts-expect-error Type 'boolean' is not assignable to type '{ lng: number; lat: number; zoom?: number | undefined; }'
await ctx.actions.dispatch('map.flyTo', false);

// ❌ 反例 2：未在注册表声明的动作名称编译失败
// @ts-expect-error Argument of type '"unregistered"' is not assignable to parameter of type '"map.flyTo"'
await ctx.actions.dispatch('unregistered', {});

// ❌ 反例 3：伪造返回类型编译失败（dispatch 返回类型由注册表严格推导）
const res3 = await ctx.actions.dispatch('map.flyTo', { lng: 0, lat: 0 });
// @ts-expect-error Property 'customField' does not exist on type '{ success: boolean; duration: number; }'
console.log(res3.customField);

// ❌ 反例 4：dispatchDynamic 缺少 outputSchema 编译失败（彻底杜绝无 Schema 的 unknown 裸调用）
// @ts-expect-error Expected 3 arguments, but got 2
await ctx.actions.dispatchDynamic('dynamic.action', {});
```

- **内置便捷常量**：`@nds/plugin-sdk` 内置导出 `export const VoidOutputSchema = z.void();`，供无返回值的指令类动作直接复用，降低调用样板代码。  
- **设计意图**：彻底堵死人工或 Coding Agent 在动态调用处使用 `as any` 绕过类型检查的逃生舱，并在独立发版远程插件跨版本升级出现返回结构漂移时，于边界处第一时间抛出结构化 Zod 校验错误，防止异常向下游静默扩散。

### 4.3 多 Shell 布局与大屏端处理策略

- **`AdminShell`**：移植自 `tdesign-vue-next-starter`，提供侧边菜单、顶栏、面包屑、多标签页及右侧滑出式 `CopilotDrawer`。  
  - **AdminShell 拓展导航布局与向上兼容设计**：  
    - **设计目标**：在保留 `tdesign-vue-next-starter` 官方 `side` / `top` / `mix` 布局的基础上，原生一次性交付**双列菜单（`dual-column`）、混合垂直（`mix-vertical`）、混合水平（`mix-horizontal`）**共 6 种布局能力，并保证后续升级 `tdesign-vue-next` 版本时改动成本最小。  
    - **骨架与组件分离**：外层区域切分（`Rail` 一级窄轨、`Sider` 侧边栏、`Header` 顶栏、`Main` 主体区）采用纯 CSS Grid / Flex 与 UnoCSS 布局类绘制，不依赖 `<t-layout>` 内部私有 DOM；`<t-menu>` / `<t-head-menu>` 仅作为槽位填充组件并通过公开 Props 和 `--td-*` Token 接入。双列菜单的左侧窄轨采用语义列表 \+ `<t-tooltip>` 轻量化实现，避免魔改 `<t-menu collapsed>`。  
    - **声明式布局能力矩阵（`LAYOUT_REGISTRY`）**：将所有导航布局抽象为 4 个正交字段：`headerScope`（`full-width` \| `content-only`）、`topNav`（`none` \| `full` \| `first-level`）、`sideNav`（`none` \| `single` \| `dual-rail`）、`menuSplit`（`none` \| `top-to-side` \| `rail-to-sub`）。新增布局只需增加描述配置与缩略图，避免在组件中散落 `if/else`。  
    - **纯函数菜单切片器（`useMenuSlicer`）**：将“完整路由树（宿主 \+ 插件路由）→ 顶栏菜单 / 左侧窄轨一级菜单 / 当前激活子菜单树”的计算逻辑抽离为不依赖 TDesign 的纯 Composable，天然兼容热插拔动态路由增删且易于单测。  
    - **配置与样式向上兼容护栏**：保留 Starter `src/config/style.ts` 原始字段名，拓展布局专属参数统一收口到独立命名空间 `layoutExt`（如 `railWidth`、`subSiderWidth`、`showRailTitle`、`hideSubWhenEmpty`）；布局尺寸使用 `--nds-*` 变量，颜色一律消费 `--td-*` 语义变量（自动适配亮暗模式与 `tvision-color` 动态换肤）；在 `build/plugins/ui-audit.ts` / Lint 中限制 `src/layouts/` 下的 `:deep(.t-*)` 私有类覆写。  
- **`ScreenShell`（大屏端）**：`100vw × 100vh` 无滚动条全屏壳层，内置底图/画布槽位（GIS / WebGL / 3D）、顶栏槽位、左右悬浮 HUD 面板槽位及底部/顶部悬浮 `ScreenCommandBar`（指令条）。  
  - **两种缩放模式**：提供 `scale`（纯数据看板等比缩放）与 `fluid-hud`（底图真实物理像素铺满，仅悬浮面板响应式缩放，避免 `transform: scale` 导致的 GIS 地图鼠标拾取坐标偏移与画布模糊）。  
  - **弹窗挂载与多分辨率验证（回应 R13）**：在 `ScreenShell` 内层包裹 `<t-config-provider>` 并指定弹出层挂载容器（`attach` 到大屏视口容器内）。按 R13 评审意见实测验证：`t-dialog` 全局挂载与 `t-select`、`t-tooltip`、`t-dropdown` 的浮层在 `scale` 模式下须同步计算父级缩放矩阵，并在「1080p 100%、4K 125%、全屏切换及跨 Shell 切换」代表性组合矩阵下确保无坐标偏移、弹层不逃逸暗色主题域。  
  - **大屏语义主题**：在壳层根节点挂载 `theme-mode="dark" data-shell="screen"`，集中覆写 TDesign CSS Variables（`--td-bg-color-*`、`--td-text-color-*`、`--td-brand-color` 等）与少量宿主扩展变量（`--nds-panel-bg`、`--nds-panel-border`），让交互控件自然融入深色科技风大屏。  
- **`BlankShell`**：用于登录页、独立 AI 工作台或被 iframe / 微前端嵌入的子页面。

同一个系统内从 `AdminShell` 跳转至 `ScreenShell` 路由时，认证态、Pinia 缓存、`nds-request-api` 的 SSE/WebSocket 长连接及 AI 会话均不会中断。

### 4.4 AI 原生运行时层（`src/ai/`）

1. **engine.ts（按需懒加载与适配隔离，回应 R10、R21）**：对 `@tdesign-vue-next/chat` 的 `ChatEngine` 实行按需懒加载；助手未打开前不执行初始化。协议细节严格封装在内部适配器，对外仅暴露稳定流式回调，隔绝 0.7.x 等后续小版本及协议改动；流式连接、取消中断与 Token 刷新由 `nds-request-api-ae` 托管，引擎报错或网络中断直接熔断降级，绝不影响常规界面。  
2. **action-dispatcher.ts（统一动作总闸与实例校验，回应 R05、R06、R20）**：独立于聊天引擎。调度流程为：校验调用者来源（`allowedCallers`，明确规则：**write 与 dangerous 动作默认不包含 AI 调用者**，必须显式在 `allowedCallers` 授权；后端未完成幂等重放验证的写动作继续禁用 AI 写入）与权限 → 核对插件 `instanceId`（若插件已被卸载或热更新，旧会话在途指令直接拒绝） → 执行 `zod` 入参校验 → 触发 `dangerous` 人工确认卡并绑定 `(user, action, paramsHash, ttl)`，高危确认后执行前进行二次权限与 `instanceId` 校验，透传 `ActionCallContext.callId`（调用级幂等键） → 执行动作并写入结构化审计日志。  
3. **block-registry.ts（Generative UI 边界与失效保护，回应 R19、R20、R21）**：维护白名单卡片与其允许触发的动作列表（`allowedActions`，**未声明时默认拒绝触发任何动作**），卡片内部按钮一律走 `ActionDispatcher`。当所属插件被卸载或升级后，历史会话中残留的卡片由 ErrorBoundary 捕获，显示“组件已停用/不可用”友好占位，禁止非法触发在途交互。  
4. **context-hub.ts（安全剪枝与异步数据脱敏，回应 R19、R20）**：按当前路由与 Shell 提取上下文，通过 `AbortSignal` 支持异步可取消采集，单个 Provider 超时（默认 300ms）通过 signal 取消并直接忽略超时项；同步逻辑禁止长耗时阻塞。发包前执行白名单字段过滤、敏感数据自动脱敏、单项及总字符截断，严控上下文体积与防外泄安全。

### 4.5 显式模块化路由与 `RouteMeta` 扩展

放弃 `@elegant-router/vue` 后，宿主页面统一在 `src/router/modules/*.ts` 中使用标准 `RouteRecordRaw[]` 声明；插件通过 `plugin.routes` 传入同样标准的数组，统一由 `registerNdsRoutes()` 装配，并在开发期启动检查重名 `name` 和冲突 `path`。

```ts
// src/typings/router.d.ts
import 'vue-router';

declare module 'vue-router' {
  interface RouteMeta {
    title?: string;
    shell?: 'admin' | 'screen' | 'blank'; // 默认 'admin'
    icon?: string;
    hidden?: boolean;
    permissions?: string[];
    /** 供宿主 ContextHub 使用的页面级 AI 语义摘要 */
    ai?: {
      summary?: string;
      defaultActions?: string[];
    };
  }
}
```

---

## 五、3.0 全新目录结构与工程配置

### 5.1 3.0.0 目标架构目录树

- 

```
nds-web-templ/
├── packages/
│   ├── plugin-sdk/              # @nds/plugin-sdk 核心契约 + types + testing mock
│   ├── hooks/                   # 通用组合式 API
│   ├── utils/                   # 纯工具函数库
│   ├── scripts/                 # 工程自动化脚本
│   └── uno-preset/              # 收敛为 Nds 语义原子布局 Shortcuts，无旧样式残留
├── build/
│   └── plugins/
│       ├── unplugin.ts          # @tdesign-vue-next/auto-import-resolver (vue-next + chat)
│       ├── federation.ts        # Vite Module Federation 共享运行时配置
│       └── ui-audit.ts          # 插件代码边界审计与 layouts 内部私有类 :deep(.t-*) 防覆写规则
├── src/
│   ├── boot/
│   │   ├── runtime-config.ts    # 宿主运行时配置装载
│   │   ├── app.ts               # Vue 3 应用基础初始化
│   │   ├── ai.ts                # AI 助手懒加载入口注册
│   │   └── plugins.ts           # 启动 PluginHost，挂载预装/远程插件并绑定 dispose
│   ├── ai/                      # 工业级 AI 原生运行时
│   │   ├── engine.ts            # ChatEngine 懒加载与 nds-request-api 传输适配器
│   │   ├── action-dispatcher.ts # 权限/参数校验、instanceId 核对、高危确认与审计日志
│   │   ├── block-registry.ts    # Generative UI 白名单注册表与卸载失效隔离
│   │   ├── context-hub.ts       # 路由/Shell 语义上下文裁剪与敏感脱敏汇聚器
│   │   └── components/          # CopilotDrawer / ScreenCommandBar / ConfirmCard
│   ├── layouts/                 # 同底座多 Shell 布局
│   │   ├── admin/               # LAYOUT_REGISTRY + useMenuSlicer 支撑 6 种企业级导航布局
│   │   ├── screen/              # 100vw×100vh 双模式大屏壳 + ConfigProvider 弹层挂载容器
│   │   └── blank/               # 极简空白壳（登录/微前端/独立卡片页）
│   ├── features/                # 业务域唯一收口目录（页面/Store/aiBlocks/actions）
│   ├── plugins/                 # 宿主插件装配与宿主容器
│   │   ├── core/                # dayjs / nprogress / iconify 等基础工具插件
│   │   ├── host/                # PluginHost 事务装卸载、冲突查重与资源隔离
│   │   └── registry.ts          # 构建期预装静态插件清单
│   ├── theme/                   # TDesign Token、tvision-color 换肤与 screen 暗色覆写
│   ├── router/                  # 显式模块化路由 modules/*.ts 与动态插件路由挂载
│   ├── api/                     # nds-request-api 受管 API 契约生成目录
│   ├── nds-request.config.ts    # 多 origin 服务网关与请求拦截配置
│   ├── plugin-export.ts         # App-as-a-Plugin 双构建导出入口（defineNdsPlugin）
│   └── pages/                   # 宿主基础骨架与演示页
```

### 5.2 `quasar.config.ts` 与工程构建配置

- **样式预处理器配置**：仅启用 `less` 预处理器，不包含任何 SCSS 依赖与配置，全面依托 CSS Variables 与 TDesign Token。  
- **Module Federation 共享运行时配置**：在 Vite 配置中声明 `shared: ['vue', 'pinia', 'vue-router', 'tdesign-vue-next', '@tdesign-vue-next/chat', '@nds/plugin-sdk']`，保证单例运行并禁止插件重复打包框架内核。  
- **Boot 执行序列锁定**：严格按照 `runtime-config` → `app` → `~quasar-app-extension-nds-request-api/quasar/boot` → `ai`（仅注册入口） → `plugins` → `uno` 执行。  
- 模板提供双构建命令：`pnpm build` 产出独立部署 SPA 应用；`pnpm build:plugin` 以 `src/plugin-export.ts` 为入口，external 公共框架内核，产出可供其他宿主构建期安装或运行期热插拔的标准 ESM/远程插件包及 `manifest.json`。

---

## 六、插件交付、热插拔与 App-as-a-Plugin 组装机制

### 6.1 插件交付与免重建现场热插拔（回应 R01、R08、R12、R15、R17、R18、R22）

- **第一级（约 80%）：业务/地图/图表/AI 卡片插件 → 独立维护的纯 ESM npm 包**  
  - 独立 Git 仓库、独立 SemVer 发版，采用标准 npm 包规范，**同时兼容私有 npm 源（如 Verdaccio / GitLab / GitHub Packages / Gitea）与 npm 官方源**。  
  - 强制将 `vue`、`pinia`、`vue-router`、`tdesign-vue-next`、`@tdesign-vue-next/chat`、`quasar-app-extension-nds-request-api`、`@nds/plugin-sdk` 声明为 `peerDependencies`，保证与宿主共享同一实例和主题上下文。  
- **第二级（约 20%）：构建期/底层能力插件 → 继续使用 Quasar AE**  
  - 仅在必须修改 `quasar.config.ts`、注入 Vite 插件、处理 WASM/静态资产拷贝或提供本地 CLI 时采用（如 `nds-request-api-ae`、重型 GIS 静态资源包等）。  
- **免重编译现场热插拔与事务化生命周期（回应 R01、R08、R12、R18、R20）**：主工程不重构建热插拔为硬性要求。热插拔严格遵循事务流程：**校验 → 加载 → 安装 → 激活 → 停用 → 释放**。  
  - **双键资源管理与原子交接（回应 R08、R12、R15、R17、R20）**：宿主资源句柄表按 `(pluginId, instanceId)` 双键索引。冲突预检时仅拒绝与其他 `pluginId` 的重名冲突，允许同一 `pluginId` 的候选新版本进入暂存表（Shadow Staging）。升级交接严格按照：候选实例校验与安装通过 → 原子切换活动 `instanceId` 指针 → 触发旧 `instanceId` 异步清理（旧清理延迟到达时因 `instanceId` 不匹配绝不误删新实例）。安装中途任一报错执行 LIFO 逆序回滚，恢复原状。  
  - **平滑升级与版本回滚（回应 R12）**：升级新版本插件失败时丢弃暂存表，保留当前活动旧实例；激活后的完整版本回退由发布端切换 Manifest 并校验旧版资源仍可获取达成。  
  - **活跃页面卸载安全防护（回应 R18）**：若用户正处于即将被停用插件的页面路由，`PluginHost` 先将路由安全导航至兜底宿主路由。若用户离开守卫（beforeRouteLeave）取消了导航，则中止正常卸载流程，不强行销毁页面资源；导航成功后再释放插件资源并清理挂载的专属 `<link>` 样式标签。  
  - **共享运行时单例与 Module Federation 配置（回应 R01）**：若采用 `@module-federation/vite`，其 `shared` 配置中 `singleton` 默认关闭，因此必须显式对 `vue`、`pinia`、`vue-router`、`tdesign-vue-next`、`@tdesign-vue-next/chat`、`@nds/plugin-sdk` 配置 `singleton: true`、版本兼容策略与回退规则；M0 须用同版本与版本冲突两组生产包验证单例身份一致且宿主 C 产物摘要不变；具体插件版本号与容器暴露命名规则在 M0 实测验证后锁定。  
  - **精准卸载与防泄漏**：`PluginHost` 需维护按 `plugin.id` 索引的资源句柄表，热卸载时自动移除该插件的动态路由、槽位、`aiBlocks`、`actions` 与 `contextProviders`，并触发 `onDispose`；  
  - **加载安全与故障隔离**：远程加载需校验 Manifest 版本兼容（`sdkRange`）、`integrity` 摘要及来源白名单，单插件加载失败或运行时异常必须被 ErrorBoundary 隔离，不影响宿主及其他插件运行。

### 6.2 独立插件仓库标准骨架与护栏

```
nds-plugin-map/
├── src/
│   ├── index.ts          # defineNdsPlugin(...) 出口
│   ├── components/       # 常规 Vue 组件（样式只消费 --td-* 与 --nds-* Token）
│   ├── ai-blocks/        # 供 AI 对话流渲染的组件 + zod Schema
│   └── actions/          # 供 ActionDispatcher 调度的动作（如 flyTo / toggleLayer）
├── playground/           # 脱离主框架的独立调试沙箱（@nds/plugin-sdk/testing + TDesign）
├── plugin-skill.md       # 随包发布的精简 AI 使用说明（供主工程 Coding Agent 检索）
└── package.json          # 公共框架依赖全部放入 peerDependencies
```

### 6.2 同一业务入口的三种运行方式（回应 R07、R16）

基于本架构，业务模块只在 `src/features/<domain>/` 编写一次并通过 `src/plugin-export.ts` 导出为标准插件，天生具备三种运行方式：

```
flowchart LR
  Biz["唯一业务入口：src/features/<domain>/ + src/plugin-export.ts"]
  Biz -->|方式 1| M1["独立 App A：轻量宿主外壳直接装载自身业务插件（pnpm build）"]
  Biz -->|方式 2| M2["宿主 C 构建期静态安装：npm 引入并通过 registry.ts 装配（pnpm build）"]
  Biz -->|方式 3| M3["宿主 C 运行期远程热插拔：Module Federation 远程拉取加载（现场免重建）"]
```

**多后端服务隔离（回应 R07）**：宿主将插件声明的逻辑服务名映射到具体运行时配置：`{ baseURL, authDomain, refreshStrategy, allowAnonymous }`。业务代码通过 `ctx.getRequestClient('service-a')` 发起调用。若与宿主同在统一单点登录域，自动共享认证凭据与 Token 刷新；若属于独立第三方域，则由对应网关配置独立凭据，避免凭据污染与跨域越权。  
**双入口机制**：业务全部收口至 `src/features/<domain>/` 并由 `src/plugin-export.ts` 导出；独立部署走 `pnpm build`（套自身 Shell 与登录页），作为插件交付走 `pnpm build:plugin`（剥离外壳与框架内核）。  
**A \+ B 装入 C 不冲突的 5 条硬约束：**

1. **全链路命名空间隔离**：路由 `name`、Pinia Store ID、`aiBlocks.type`、`actions.name`、i18n 前缀强制带插件域前缀（如 `app-a.*` / `app-b.*`）；路由 `path` 使用相对路径，由宿主 C 统一分配挂载前缀（如 `/app-a/*`）并启动查重。  
2. **页面“无壳化”**：A、B 业务页面只渲染内容区，不自带侧边栏/顶栏，仅通过 `meta.shell` 声明适配壳层，进入 C 后自动融入 C 的统一菜单、大屏壳与主题 Token。  
3. **多后端服务隔离（复用 `nds-request-api-ae` 的 `origin` 机制，回应 R07）**：宿主将插件声明的逻辑服务名映射到具体运行时配置：`{ baseURL, authDomain, refreshStrategy, allowAnonymous }`。A、B 业务代码分别通过 `ctx.getRequestClient('service-a')` / `ctx.getRequestClient('service-b')` 发起调用。若与宿主同在统一单点登录域，自动共享认证凭据与 Token 刷新；若属于独立第三方域，则由对应网关配置独立凭据，避免凭据污染与跨域越权。  
4. **跨模块解耦联动**：A 与 B 之间严禁直接互相 import，跨模块联动统一通过宿主 `ctx.actions.dispatch(...)` 或事件总线完成，使跨模块业务联动与 AI 跨模块编排走同一通道。  
5. **AI 能力天然合体与上下文裁剪**：C 装入 A \+ B 后自动融合两者的 `aiBlocks` 与 `actions`，支持跨模块 AI 协同，同时由宿主 `ContextHub` 按当前路由裁剪上下文，避免 Token 膨胀。

### 6.3 Quasar 规范合规性与底座 AE 边界

- **Quasar 规范合规性**：完全遵循 `@quasar/app-vite` 的标准 Boot 生命周期、`quasar.config.ts` 与构建规范。3.0.0 不预设任何历史历史补丁，若在全新工程启动时遇到特定依赖问题，再针对性分析解决。首期明确以 SPA 为交付基线。  
- **模板工程定位**：清理旧双 UI 层与隐式路由后，新项目克隆只需配置运行时环境、插件装配清单与路由 `meta.shell` 即可启动；模板内仅保留最小示例页，真实业务全部沉淀到独立插件或 `features`。  
- **不整体打包成 AE 的边界**：不把页面布局与业务壳塞进 Quasar AE（避免黑盒注入导致下游定制冲突）。若存量 Quasar 工程需接入本体系，可按需拆出极轻量的 `quasar-app-extension-nds-platform`，仅注入 `boot/ai.ts`、`boot/plugins.ts`、构建配置与 Manifest 校验 CLI。

---

## 七、分阶段实施路线图（M0–M5）与 P0 责任矩阵

**工程规划执行门禁（适用于人工与 AI 规划工具，如 Antigravity）：**

- 首轮工程规划**仅允许展开 M0（生产级热插拔原型）的详细执行计划与编码任务**，禁止在 M0 实测完成前提前展开 M1–M5 的详细编码规划；  
- 必须待 M0 实测产出并回填 `@module-federation/vite` 与 `@quasar/app-vite` 的锁定版本、远程容器暴露命名规范、共享单例实测日志及 `ChatEngine` 传输适配结论后，再基于实测基线启动 M1 契约冻结与后续阶段规划。

| 阶段 | 核心目标 | 主要动作 | 验收标准 |
| :---- | :---- | :---- | :---- |
| **M0 生产级热插拔原型验证** | 消除最大技术不确定性 | 搭建最小宿主 C \+ 独立远程插件 A（含地图与 CSS） \+ 消费方 B；实测 Vite Module Federation 与 Quasar Vite 兼容性、共享单例、样式作用域与 `ChatEngine` 懒加载 | 主工程不重构建成功动态加载/卸载远程插件；单例无重复；样式无逃逸；若 Module Federation 实测不可控，在 M0 立即受控回退 Remote ESM |
| **M1 契约固化与可运行宿主** | 交付纯净 3.0 宿主基线，完成首屏与路由刷新验证 | 交付 `packages/plugin-sdk` 强类型契约、类型正反例与 Mock；搭建标准 3.0 目录；实现 `ActionDispatcher` 统一总闸与 `instanceId` 校验；接入 `ContextHub` 脱敏 | `pnpm build` 成功；首页渲染、深链接刷新与请求初始化全绿（回应 R02）；SDK 类型正反例在 `--strict` 下全部表现符合预期；无旧依赖引入 |
| **M2 业务组装与事务装卸** | 跑通 App-as-a-Plugin | 验证同一业务入口的三种运行方式；完善 `PluginHost` 事务化流程（路由查重、动作预检、LIFO 回滚）；支持升级保旧实例与依赖降级 | 业务 A、B 可独立运行也可组装装入 C；故意注入同名路由/动作时准确拒绝并不破坏宿主；升级失败时旧版本平稳继续工作 |
| **M3 多 Shell 与 6 种布局** | 完整交付企业级布局 | 在 `AdminShell` 中一次性交付全部 6 种布局；实现 `ScreenShell` 双模式并实测 `ConfigProvider` 弹层矩阵；实现活跃页面卸载安全重定向导航 | 6 种导航布局自由切换且无 `:deep(.t-*)` 私有样式覆写；大屏在 1080p/4K 组合下弹窗无错位；卸载活跃插件时不白屏 |
| **M4 AI 运行时联合验收** | 人机一体化生产闭环 | 先只读后写操作；对接 AI 会话、白名单动态卡片与 `ActionDispatcher`；验证高危确认绑定与幂等重放；验证卡片越权拦截与插件卸载后卡片占位隔离 | AI 数据外发无敏感信息；高危动作伪造无法执行；插件热更新后旧对话在途指令被精准拦截拒绝；卡片越权调用被阻断 |
| **M5 规范固化与基线发布** | 形成企业级交付生产力 | 固化新项目与新插件创建脚手架；建立 3.0 跨平台与 RL30 基线；CI 跑 10\~20 轮装卸，发版前执行 100 轮动态装卸无内存泄漏压力测试 | 100 轮动态装卸内存稳定无泄漏（预热对照后确定堆内存阈值）；跨平台（macOS/Windows）与 3.0 RL30 基线全绿；新插件 10 分钟内完成接入 |

**P0 关键项责任矩阵：**

| P0 关键验证项 | 所属阶段 | 责任角色 | 验证状态 | 失败应急预案 |
| :---- | :---- | :---- | :---- | :---- |
| Vite Module Federation 兼容性与共享单例 | M0 | 架构师 / 构建工程负责人 | 待验证 | 立即回退至 Remote ESM，首发仅保留一套标准 |
| 热插拔现场免重构建与事务回滚 | M0 / M2 | 核心运行时开发者 | 待验证 | 阻断合入，限期修正 LIFO 回滚机制与资源句柄 |
| ActionDispatcher 安全拦截与 instanceId 失效 | M1 / M4 | AI 架构师 / 安全负责人 | 待验证 | 禁止 AI 写操作与动态卡片上线，仅保留只读 |
| 跨平台构建与 100 轮装卸防内存泄漏 | M5 | 质量负责人 / 架构组 | 待验证 | 推迟 3.0 正式发版，阻断直至泄漏点排查闭环 |

---

## 八、三方评审意见（R01–R23）逐条处置回复表

1.   
2. 

| 编号 | 原优先级 | 处置结论 | 准确处置说明与落地阶段（M0–M5） |
| :---- | :---- | :---- | :---- |
| R01 | P0 | **全盘采纳** | 前置 M0 原型验证 Vite Module Federation；配置 shared singleton: true；验证单例身份一致且宿主 C 产物摘要不变，不可控则受控回退 Remote ESM（落地阶段：M0） |
| R02 | P0 | **全盘采纳** | 确立从 3.0.0 全新建设，彻底移除所有 2.x 维护/迁移旧包袱表述，不预设历史补丁；M1 退出条件包含首页、深链接刷新与请求初始化验证（落地阶段：M1） |
| R03 | P0 | **全盘采纳** | 固化新项目与独立插件创建流程验收（空目录创建、根/子路径部署、独立运行与导出插件装入）（落地阶段：M5） |
| R04 | P1 | **轻量采纳** | 首期面向受信任内部/生态插件，受控访问 app 与 pinia，路由/槽位/动作走受控 API，通过 onDispose 自行释放定时器、DOM/WebGL 监听、Worker 与地图实例等副作用（落地阶段：M1） |
| R05 | P0 | **全盘采纳** | 将 ctx.ai.dispatchAction 拆分为 ctx.actions.dispatch、ctx.events 与 ctx.ai，动作与事件调度完全独立于聊天引擎（落地阶段：M1） |
| R06 | P1 | **轻量采纳** | handler 引入 ActionCallContext，write 与 dangerous 动作默认排除 AI 调用者；确认卡绑定 (user, action, paramsHash, ttl) 并透传 callId 幂等键，执行前二次校验权限与 instanceId（落地阶段：M1, M4） |
| R07 | P1 | **全盘采纳** | 明确网关映射包含 { baseURL, authDomain, refreshStrategy, allowAnonymous }，清晰界定单点登录共享凭据与第三方独立凭据边界（落地阶段：M0, M2） |
| R08 | P0 | **全盘采纳** | 事务化装卸与 (pluginId, instanceId) 原子交接：冲突预检仅针对跨插件，升级候选进暂存表，激活切换指针后异步清理旧实例，失败逆序回滚，离开守卫取消时中止卸载（落地阶段：M2） |
| R09 | P1 | **轻量采纳** | 不背负 2.x 历史数据，直接建立 3.0 自身跨平台与 RL30 压力测试性能基线（落地阶段：M5） |
| R10 | P1 | **全盘采纳** | 在 src/ai/engine.ts 中建立协议适配层，隔离 0.7.x 等后续小版本及底层协议变动（落地阶段：M0, M4） |
| R11 | P1 | **轻量采纳** | 常规 CI 运行 10\~20 轮装卸，正式发版前专项运行 100 轮动态装卸无内存泄漏压测，堆内存阈值经预热对照后确定（落地阶段：M5） |
| R12 | P1 | **轻量采纳** | 热更新失败时丢弃暂存表并保留当前活动旧实例；激活后完整版本回退由发布端重新下发旧 Manifest 达成（落地阶段：M2） |
| R13 | P1 | **轻量采纳** | 实测验证 ConfigProvider 弹层挂载，并在 1080p 100%、4K 125%、全屏及跨 Shell 组合下确保无错位与逃逸，实测锁定误差标准（落地阶段：M3） |
| R14 | P2 | **不采纳** | 基于 LAYOUT\_REGISTRY \+ useMenuSlicer 架构，6 种布局在 M3 同批交付，具体工时在规划阶段评估，无需拆批（落地阶段：M3） |
| R15 | P1 | **全盘采纳** | 区分宿主预装能力（requiredHostCapabilities）与插件自带 Worker/WASM/Chunk 资源（assetsBase），前置检查缺失直接原子拒绝（落地阶段：M0, M2） |
| R16 | P1 | **全盘采纳** | 统一构建命令为 pnpm build（独立应用）与 pnpm build:plugin（插件产物），补全同一业务入口三种运行方式架构流程图（落地阶段：M2） |
| R17 | P1 | **全盘采纳** | 远程插件自编译局部作用域 CSS 并在清单声明 styles，宿主统一挂载与卸载，实测验证独有原子类与无样式残留（落地阶段：M0, M3） |
| R18 | P1 | **全盘采纳** | 停用活跃插件时先安全导航至兜底宿主路由；离开守卫取消时中止卸载；导航成功后再释放插件资源与样式标签（落地阶段：M3） |
| R19 | P1 | **全盘采纳** | ContextHub 外发字段白名单、脱敏与截断；异步 getContext 支持 AbortSignal 并在 300ms 超时直接取消忽略（落地阶段：M1, M4） |
| R20 | P0 | **全盘采纳** | 全面收紧 AI 安全链：ContextHub 脱敏截断、卡片动作白名单防越权、instanceId 拦截热更在途指令、双键所有权保障（落地阶段：M1, M4） |
| R21 | P1 | **全盘采纳** | 卡片 allowedActions 未声明时默认拒绝授权、卡片内部按钮走 ActionDispatcher、所属插件卸载后历史卡片显示不可用占位（落地阶段：M4） |
| R22 | P1 | **轻量采纳** | 清单声明必需/可选依赖与能力，启动拓扑检查与防环；不做复杂多版本并存隔离引擎，细粒度映射在 M1/M2 实测锁定（落地阶段：M2） |
| R23 | P0 | **全盘采纳** | NdsActionRegistry 升级为输入输出成对推导，ctx.actions 拆分为 dispatch 与 dispatchDynamic（强制 outputSchema），移除裸 unknown 调用（落地阶段：M1） |

3. 