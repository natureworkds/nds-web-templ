# NDS 3.0 M4 AI 运行时安全链与 Generative UI 联合验收报告（2026-12-20）

## 修订记录

| 版本 | 日期 | 修订内容 |
| --- | --- | --- |
| v1.0 | 2026-12-20 | 记录 M4 高危动作人工确认票据绑定、幂等重放去重、白名单卡片越权拦截与卸载后占位降级全量实测结果。 |

## 1. 用途与前提

本文记录 `nds-web-templ 3.0` 第五阶段（**M4 AI 运行时联合验收**）的实测验证结果，承接 [M3 实测报告](v3-m3-multi-shell-and-layouts-20261220.md)。

- **分支**：`feat/v3-rebuild`。
- **验证环境**：macOS（arm64）、Node `v22.22.2`、pnpm `10.29.2`、本机 Chrome（Playwright `@playwright/test@1.64.1`）。
- **关键实现**：
  - 高危确认票据与参数摘要绑定：[src/ai/confirmation.ts](../../packages/platform-runtime/src/ai/confirmation.ts)（签发一次性 `ConfirmationTicket` 绑定 `(userId, action, paramsHash, instanceId, callId, expiresAt)`，防伪造、篡改、跨用户、过期与重放，R06/R20）；
  - 二次校验与 `callId` 幂等去重：[src/ai/action-dispatcher.ts](../../packages/platform-runtime/src/ai/action-dispatcher.ts)（人工确认执行前二次校验权限与 `instanceId` 存活；`idempotent: true` 动作相同 `callId` 重放直接返回缓存结果不重复执行）；
  - 白名单卡片与失效占位：[src/ai/components/AiBlockRenderer.vue](../../src/ai/components/AiBlockRenderer.vue)、[src/ai/components/ConfirmCard.vue](../../src/ai/components/ConfirmCard.vue) 与 [src/ai/components/CopilotDrawer.vue](../../src/ai/components/CopilotDrawer.vue)（卡片按钮经 `BlockRegistry.canTriggerAction` 拦截越权；所属插件卸载/热更或渲染异常时自动降级为“组件已停用/不可用”，且通过 `aiDrawerMounted` 在首次按需加载后保留历史对话流，R10/R21）。

## 2. 复现命令与预期结果

在仓库根目录执行：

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
pnpm check:governance
```

预期结果：所有 10 条命令退出码均为 0；单元测试 11/11 通过；M1–M4 E2E 零 `pageErrors`；治理硬门禁通过。

## 3. 实测结果摘要（已验证）

| 检查项 | 结果 | 关键实测证据 |
| --- | --- | --- |
| `pnpm typecheck:sdk` & `pnpm typecheck` | **通过** | 0 错误 |
| `pnpm test:unit` | **通过（11/11）** | `ai-security-chain.test.ts` 全绿：AI 直调高危被拒、伪造票据/跨用户/篡改参数（`paramsHash`）/超时（TTL）/票据重放全部拒绝；等待确认期间插件热更（`instanceId` 失效）或权限回收被二次校验精准拦截；`idempotent: true` 相同 `callId` 重放仅执行 1 次 |
| `pnpm build` & `pnpm build:plugin` | **通过** | `quasar build` 3.89s、`build:plugin` 1.77s 均成功 |
| `pnpm test:m1:e2e` – `pnpm test:m3:e2e` | **通过** | M1、M2、M3 零回归 |
| `pnpm test:m4:e2e` | **通过** | 首屏 `preChatReqs = 0`；`ContextHub` 自动脱敏 `accessToken` 与手机号；白名单卡片 `demo-map.flyTo` 执行成功、越权动作被阻断（`BLOCKED: 卡片 "demo-map.card" 无权触发动作 "demo-map.resetAll"`）；`ConfirmCard` 确认执行返回 `CONFIRMED_OK` 并透传 `callId`；卸载 `demo-map` 后历史卡片自动切换为 `组件已停用/不可用（所属插件已卸载或已热更新）`；`pageErrors = []` |
| `pnpm check:governance` | **通过** | 硬门禁全绿 |

## 4. 尚未验证范围（待 M5 覆盖）

- 3.0 新项目与独立插件脚手架生成验收（空目录创建、根/子路径部署、独立运行与插件导出装入，R03）；
- 100 轮动态装卸无内存泄漏压力测试与 3.0 RL30 基线（R09/R11）；
- Windows 跨平台构建与浏览器实测（归属 M5）。
