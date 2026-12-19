# NDS 3.0 M1 契约固化与可运行宿主实测报告（2026-12-19）

## 修订记录

| 版本 | 日期 | 修订内容 |
| --- | --- | --- |
| v1.0 | 2026-12-19 | 记录 M1 冻结 `@nds/plugin-sdk`、交付纯净 3.0.0 宿主与 AI 运行时核心，以及全部 6 项自动化验收门禁实测结果。 |

## 1. 用途与前提

本文记录 `nds-web-templ 3.0` 第二阶段（**M1 契约固化与可运行 3.0 宿主**）的实测验证结果，承接 [M0 实测报告](v3-m0-hotplug-prototype-20261219.md) 与 [ADR-0003](../decisions/ADR-0003-v3-m0-remote-plugin-runtime.md)。

- **分支**：`feat/v3-rebuild`（基于 `feat/v3-m0-prototype` 创建，未改动 `main`、`dev` 或 `feat/nds-api-rebuild`）。
- **验证环境**：macOS（arm64）、Node `v22.22.2`、pnpm `10.29.2`、本机 Chrome（Playwright `@playwright/test@1.64.1`）。
- **关键变更**：
  - 根仓升为 `3.0.0`，彻底移除 `naive-ui`、`ant-design-vue`、`sass`、`@elegant-router/vue`、`src/ui-libs/`、`src/router/elegant/`、`packages/color`、`packages/materials`；
  - 冻结 `packages/plugin-sdk`（`@nds/plugin-sdk`）强类型契约、`VoidOutputSchema`、`normalizeRemoteContainerName`、`createMockPluginContext` 与编译期正反例；
  - 实现独立于聊天引擎的 `ActionDispatcher`（R05/R06/R20/R23）、异步可取消与脱敏截断的 `ContextHub`（R19/R20）、默认拒权 `BlockRegistry`（R21）、显式模块化路由 `registerNdsRoutes`、双键 `PluginHost` 及纯 Less + TDesign 最小宿主壳层。

## 2. 复现命令与预期结果

在仓库根目录执行：

```sh
pnpm typecheck:sdk
pnpm typecheck
pnpm test:unit
pnpm build
pnpm test:m1:e2e
pnpm check:governance
```

预期结果：所有 6 条命令退出码均为 0；单元测试 4/4 通过；E2E 零 `pageErrors`；治理硬门禁无错误且 `src/`、`packages/` 下零新增行数警告。

## 3. 实测结果摘要（已验证）

| 检查命令 | 结果 | 关键实测证据 |
| --- | --- | --- |
| `pnpm typecheck:sdk` | **通过** | `packages/plugin-sdk/test/guard-examples.ts` 在 `tsc --strict --noEmit` 下 2 组正例 + 4 组 `@ts-expect-error` 反例全绿 |
| `pnpm typecheck` | **通过** | `vue-tsc --noEmit --skipLibCheck` 0 错误 |
| `pnpm test:unit` | **通过（4/4）** | `ActionDispatcher`（`write`/`dangerous` 默认拒绝 AI、显式放行、失效 `instanceId` 拒绝、Zod 校验与审计）、`ContextHub`（超时取消、脱敏、截断）、`BlockRegistry`（未声明 `allowedActions` 拒绝）、`registerNdsRoutes`（重名/冲突拒绝）全绿 |
| `pnpm build` | **通过** | `quasar build` 耗时 `3.78s`，产出 `dist/spa`（29 JS / 5 CSS / 1 HTML）；`ui-audit.ts` 拦截旧依赖与布局 `:deep(.t-*)` 覆写 |
| `pnpm test:m1:e2e` | **通过** | 首页渲染 `Origins: api`；首屏 `preAiChatReqs = 0`；深链接 `/workspace/detail/42` 直接访问与整页刷新通过；点击 AI 入口后按需加载 `postAiChatReqs = 1`；篡改 `config.js` 时展示 `应用配置错误` 并阻断启动；`pageErrors = []` |
| `pnpm check:governance` | **通过** | 目录政策与文档链接全绿，`src/` 与 `packages/` 零拆分提示 |

## 4. 尚未验证范围（待 M2–M5 覆盖）

- 同一业务入口三种运行方式（App-as-a-Plugin）与 `pnpm build:plugin` 双构建（归属 M2）；
- `AdminShell` 6 种导航布局与 `ScreenShell` 1080p/4K 弹层矩阵（归属 M3）；
- AI 高危确认卡 `(user, action, paramsHash, ttl)` 绑定与卸载卡片占位隔离（归属 M4）；
- 新工程/新插件生成器重建、Windows 平台与 100 轮装卸内存压测（归属 M5）。
