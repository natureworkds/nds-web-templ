# NDS 3.0 M2 App-as-a-Plugin 与事务装卸实测报告（2026-12-20）

## 修订记录

| 版本 | 日期 | 修订内容 |
| --- | --- | --- |
| v1.0 | 2026-12-20 | 记录 M2 事务化 `PluginHost`、依赖拓扑与防环、`pnpm build:plugin` 双构建及 App-as-a-Plugin 三种运行方式全量验收结果。 |

## 1. 用途与前提

本文记录 `nds-web-templ 3.0` 第三阶段（**M2 业务组装与事务装卸**）的实测验证结果，承接 [M1 实测报告](v3-m1-sdk-and-host-20261219.md) 与 [ADR-0003](../decisions/ADR-0003-v3-m0-remote-plugin-runtime.md)。

- **分支**：`feat/v3-rebuild`。
- **验证环境**：macOS（arm64）、Node `v22.22.2`、pnpm `10.29.2`、本机 Chrome（Playwright `@playwright/test@1.64.1`）。
- **关键实现**：
  - 依赖拓扑与防环引擎：[src/plugins/host/dependency-graph.ts](../../packages/platform-runtime/src/plugins/dependency-graph.ts)（Kahn 拓扑排序、环路拒绝、`requires` 缺失原子拒绝、`optionalRequires` 优雅降级，R22）；
  - 跨插件冲突预检：[src/plugins/host/preflight.ts](../../packages/platform-runtime/src/plugins/preflight.ts)（路由 `name`/`path`、动作、卡片、槽位跨插件冲突预检，放行同 `pluginId` 升级进入 Shadow Staging，R08）；
  - 事务化 `PluginHost`：[src/plugins/host/plugin-host.ts](../../packages/platform-runtime/src/plugins/plugin-host.ts)（Shadow Staging 暂存安装、失败 LIFO 逆序回滚保旧实例、原子交接与双键异步清理，R08/R12）；
  - 双构建能力：[build/vite.plugin.config.ts](../../build/vite.plugin.config.ts)、[build/scripts/emit-plugin-manifest.mjs](../../build/scripts/emit-plugin-manifest.mjs) 与 [src/plugin-export.ts](../../src/plugin-export.ts)（`pnpm build` 产独立 SPA、`pnpm build:plugin` 产带真实 SHA-256 `integrity` 的远程插件包与 `manifest.json`，R16）；
  - 无壳示例业务域：`src/features/demo-map/` 与 `src/features/demo-dispatch/`（全链路命名空间前缀、零直接互相 import、通过 `ctx.actions.dispatchDynamic` 与 `ctx.events` 联动）。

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
pnpm check:governance
```

预期结果：8 条命令全部退出码 0；单元测试 7/7 通过；双构建产出 `dist/spa` 与 `dist/plugin/manifest.json`；M1 与 M2 E2E 零 `pageErrors`；治理硬门禁通过。

## 3. 实测结果摘要（已验证）

| 检查命令 | 结果 | 关键实测证据 |
| --- | --- | --- |
| `pnpm typecheck:sdk` & `pnpm typecheck` | **通过** | `--strict` SDK 正反例与全仓 `vue-tsc` 均 0 错误 |
| `pnpm test:unit` | **通过（7/7）** | 新增 3 项事务/拓扑单测全部通过：逆序批量 `[B, A]` 自动拓扑排序并记录可选依赖降级；环路/缺失 `requires` 拒绝；跨插件同名路由/动作拒绝且不破坏已有插件；同 `pluginId` 升级中途抛错执行 LIFO 回滚并保持旧 `v1.0.0` 平稳运行 |
| `pnpm build` | **通过** | `quasar build` 3.77s 成功产出 `dist/spa`（37 文件） |
| `pnpm build:plugin` | **通过** | 1.84s 产出 `dist/plugin/remoteEntry.js` 与 `manifest.json`（容器名 `nds_demo_bundle__v3_0_0`，真实 SHA-256 `integrity`） |
| `pnpm test:m1:e2e` | **通过** | M1 首屏、深链接刷新、配置错误阻断与 AI 懒加载零回归 |
| `pnpm test:m2:e2e` | **通过** | 方式 1/2 静态逆序清单自动激活 `demo-map` + `demo-dispatch` 并完成跨模块 `demo-map.flyTo` 调度与事件回传；方式 3 免重构建远程加载 `nds-demo-bundle@3.0.0` 成功，宿主 `dist/spa` 37 文件 SHA-256 不变，`pageErrors = []` |
| `pnpm check:governance` | **通过** | 目录政策与文档链接全绿，`src/` 与 `packages/` 零行数警告 |

## 4. 尚未验证范围（待 M3–M5 覆盖）

- `AdminShell` 6 种布局与 `ScreenShell` 1080p/4K 弹层矩阵及活跃页面卸载离开守卫（归属 M3）；
- AI 高危确认卡 `(user, action, paramsHash, ttl)` 绑定与卸载后历史卡片占位隔离（归属 M4）；
- 新项目/新插件脚手架、Windows 平台与 100 轮动态装卸无内存泄漏压测（归属 M5）。
