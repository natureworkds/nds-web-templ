# NDS 3.0 三方审核意见专项整改复核报告（2026-12-20）

## 修订记录

| 版本 | 日期 | 修订内容 |
| --- | --- | --- |
| v1.0 | 2026-12-20 | 逐条回应三方架构师走查报告（5 项 P0、2 项发布阻断项、M0 真冲突补测与 M3 路由树派生），记录同提交实测证据与剩余外部环境前置项。 |

## 1. 用途与前提

本文针对三方架构师走查评审意见（`nds-web-templ-3.0升级过程与成果审核.md`）记录全部整改落地与同提交实测复核结果。

- **分支**：`feat/v3-rebuild`。
- **验证环境**：macOS（arm64）、Node `v22.22.2`、pnpm `10.29.2`、本机 Chrome（Playwright `@playwright/test@1.64.1`）。

## 2. 逐条 P0 与发布阻断项整改闭环表

| 审核项 | 原反例 / 问题 | 整改实现 | 实测回归证据 |
| --- | --- | --- | --- |
| **P0-1 · 事务提交半写与旧实例 `deactivate` 隔离** | 升级 `c@1.0.0`→`1.1.0` 第 2 条路由 `:broken(` 抛错后 `c.old` 丢失、`c.one` 残留；`prev.deactivate()` 抛错可能误删新样式 | [src/plugins/host/plugin-host.ts](../../packages/platform-runtime/src/plugins/plugin-host.ts)：将路由/动作/卡片/Provider/槽位提交整体纳入 `commitRollback` 栈，任一失败逆序撤销并恢复 `prev` 全套路由与所有权；`cleanupInstance(prev)` 内部 `try/catch` 隔离 `deactivate()` 异常 | `tests/unit/plugin-host-transaction.test.ts`（`Review P0-1` 通过：`c.old` 恢复、`c.one` 清除、`prev deactivate boom` 不影响 `1.2.0` 激活） |
| **P0-2 · 远程准入、SemVer 与 fail-closed** | `requires.a: ^9.0.0` 对 `a@1.0.0` 放行；先加载模块/CSS 后预检；空 `allowedOrigins` 放行；未校验 `sdkRange` 与导出 `id`/`version` | 新增 [src/plugins/host/semver.ts](../../packages/platform-runtime/src/plugins/semver.ts)；升级 [dependency-graph.ts](../../packages/platform-runtime/src/plugins/dependency-graph.ts) 与 [remote-loader.ts](../../packages/platform-runtime/src/plugins/remote-loader.ts)：空来源列表 fail-closed 拒绝；在加载远程脚本和挂载 CSS **之前**完成来源、`sdkRange`、`requiredHostCapabilities` 与 `requires` SemVer 校验；模块加载后强核对导出 `id`/`version` | `tests/unit/plugin-host-transaction.test.ts`（`Review P0-2` 通过） |
| **P0-3 · 并发同 `callId` 双次执行** | 并发两次 `dispatch`（`idempotent: true`、`callId: 'same'`）导致 `handler` 执行 2 次 | [src/ai/action-dispatcher.ts](../../packages/platform-runtime/src/ai/action-dispatcher.ts)：按 `${userId}::${action}::${instanceId}::${callId}` 维护在途 `inFlightMap`（含 `paramsHash`）与已完成 `idempotencyCache`；并发同参复用同一 Promise，同键异参立即拒绝 | `tests/unit/ai-security-chain.test.ts`（`Review P0-3` 通过：并发 2 次 `count === 1`，同键异参报 `Idempotency conflict`） |
| **P0-4 · 应用即插件同一业务入口** | `plugin-export.ts` 另写 `RemoteBundleView`，与 `registry.ts` 不是同一业务 | [src/plugin-export.ts](../../src/plugin-export.ts) 直接导出同一个 `demoMapPlugin`；`build:plugin` 产出 `demo_map__v3_0_0` 远程包；`m2-plugin.e2e.mjs` 用完全一致的路由、动作与 AE 请求用例验证静态模式与 `?mode=remote-only` 远程热插拔模式 | `pnpm test:m2:e2e` 通过（`samePluginId: 'demo-map@3.0.0'`、`staticAndRemoteBehaviorIdentical: true`、Host SPA 40 文件 SHA-256 不变） |
| **P0-5 · AI 与 AE 受管运行时贯通** | `boot/plugins.ts` 手写 `fetch`；`CopilotDrawer` 未接入真实传输与模型端断言；未注入用户与权限提供者 | [src/boot/plugins.ts](../../src/boot/plugins.ts) 接入 `createHttp(getNdsRequest())`（`allowAnonymous` 显式透传 `auth: 'none'`）；新增 [src/stores/auth.ts](../../src/stores/auth.ts) 注入 `userId`/`permissions`；[CopilotDrawer.vue](../../src/ai/components/CopilotDrawer.vue) 接入 `createChatTransportAdapter` 对接本地 Mock SSE/AG-UI 模型服务端 | `pnpm test:m2:e2e` 验证 AE 同域 Bearer 注入与第三方域零泄漏；`pnpm test:m4:e2e` 在 Mock 模型服务端实收报文中断言白名单脱敏、工具调用、中断、500 熔断及确认期间切换用户拒绝 |
| **发布阻断 · CI 与 3.0 脚手架** | `quality.yml` 引用 7 条旧 2.x 脚本；`app-scaffold.mjs` 仅产出 4 个文件缺应用入口与插件构建配置 | 更新 [.github/workflows/quality.yml](../../.github/workflows/quality.yml) 为全套 3.0 门禁 + `test:m5:stress:ci`；升级 [tools/create/app-scaffold.mjs](../../tools/create/app-scaffold.mjs) 完整复制 14 项可运行 3.0 入口与插件构建配置 | `tests/unit/m5-scaffold.test.ts` 校验生成产物含 `quasar.config.ts`、`build/vite.plugin.config.ts` 与 `emit-plugin-manifest.mjs` |
| **M0 / M3 补充项** | M0 冲突范围 `^3.4.0` 包含 `3.5.34`；M3 `AdminShell` 静态构造工作台菜单；`src/router/index.ts` 未提交 SSR 修复 | M0 `plugin-a` 冲突变体改为真不相交 `~3.4.0`；[AdminShell.vue](../../src/layouts/admin/AdminShell.vue) 改为从 `router.getRoutes()` 动态派生导航树；纳入 `src/router/index.ts` `import.meta.env.SSR` 修复 | M0 `pnpm verify` 在 `~3.4.0` vs `3.5.34` 下单例全 `true`；`pnpm test:m3:e2e` 全绿 |

## 3. 同提交全量复测命令与实测结果（macOS 已验证）

```sh
pnpm typecheck:sdk
pnpm typecheck
pnpm test:unit
pnpm build
NDS_PLUGIN_BASE=http://127.0.0.1:19541/ pnpm build:plugin
pnpm test:m1:e2e
pnpm test:m2:e2e
pnpm test:m3:e2e
pnpm test:m4:e2e
pnpm test:m5:stress:release
pnpm check:governance
```

- `pnpm typecheck:sdk` & `pnpm typecheck`：0 错误
- `pnpm test:unit`：**16/16 通过**（0 失败、0 跳过）
- `pnpm build` & `pnpm build:plugin`：均成功（`dist/plugin/manifest.json` 导出 `demo_map__v3_0_0`）
- `pnpm test:m1:e2e` – `pnpm test:m4:e2e`：全部通过，0 `pageErrors`
- `pnpm test:m5:stress:release`（10 轮预热 + 100 轮连续 `demo-map` 远程加载/卸载）：`warmupHeapMiB = 6.81` → `finalHeapMiB = 7.31`（**`deltaMiB = +0.50 MiB`**，远低于 `4 MiB` 阈值），`residualStyleLinks = 0`、`residualRemoteAction = false`、`activePluginIds = []`
- `tests/m0-prototype` `pnpm verify`（真不相交 `vue: ~3.4.0`）：V1–V6 全绿
- `pnpm check:governance`：硬门禁全绿

## 4. 仍需外部环境补齐的发布前置项（诚实声明）

以下 3 项受限于当前单机 macOS 环境，**尚未在本机闭环，3.0.0 正式发版前必须补齐**：

1. **Windows 原生构建与浏览器全套回归**（含 M1–M4 E2E 与 100 轮压测）；
2. **3.0 RL30 联合资源压力测试**（HTTP/SSE/WS 长连接联合压力基线，不等同于单插件装卸测试）；
3. **真实托管 GitHub Actions CI 工作流实跑**（在远端 `ubuntu-latest` + `windows-latest` 矩阵取得绿色日志）以及在独立空目录对脚手架生成工程执行完整 `pnpm install && pnpm build`；
4. 在服务端尚未完成真实业务断流重放幂等验证前，生产环境维持改造方案第 314 行的 AI 写入限制。
