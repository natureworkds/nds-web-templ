# NDS 3.0 M5 规范固化、脚手架与 100 轮装卸压测基线报告（2026-12-20）

## 修订记录

| 版本 | 日期 | 修订内容 |
| --- | --- | --- |
| v1.0 | 2026-12-20 | 记录 M5 3.0 脚手架验收、ESM Module Map 泄漏定位与根治（100 轮净增从 12.23 MiB 降至 0.46 MiB）及 Windows 原生待验交接清单。 |

## 1. 用途与前提

本文为 `nds-web-templ 3.0` 架构升级收官阶段（**M5 规范固化与基线发布准备**）的实测验证报告，承接 [M0](v3-m0-hotplug-prototype-20261219.md)、[M1](v3-m1-sdk-and-host-20261219.md)、[M2](v3-m2-app-as-a-plugin-20261220.md)、[M3](v3-m3-multi-shell-and-layouts-20261220.md) 与 [M4](v3-m4-ai-runtime-security-20261220.md)。

- **分支**：`feat/v3-rebuild`。
- **验证环境**：macOS（arm64）、Node `v22.22.2`、pnpm `10.29.2`、本机 Chrome（Playwright `@playwright/test@1.64.1`）。

## 2. 100 轮动态装卸无内存泄漏压测与根治记录（R11）

### 2.1 首次压测捕获的真实泄漏
- 首次执行 10 轮预热 + 100 轮远程热插拔装卸循环时，堆内存呈现线性增长：`7.78 MiB`（预热）→ `10.30`（20 轮）→ `12.74`（40 轮）→ `15.18`（60 轮）→ `17.62`（80 轮）→ `20.01 MiB`（100 轮），净增 **`12.23 MiB`**。
- **根因**：`src/plugins/host/remote-loader.ts` 每次拉取 `remoteEntry.js` 时追加随机查询参数 `?v=${instanceId}`，导致浏览器 ESM Module Map 按规范为每个唯一 URL 永久保留一份模块记录，无法被 GC 回收。

### 2.2 根治与复测基线（已验证）
- **修复**：移除 `remote-loader.ts` 中的随机 `?v=${instanceId}`，使用版本化且受 `integrity` SHA-256 保护的稳定 `manifest.entry` URL。
- **复测命令**：`pnpm build && pnpm test:m5:stress:release`（10 轮预热 + 100 轮压测 + CDP `HeapProfiler.collectGarbage`）。
- **复测数据**：

| 采样节点 | 修复前 `JSHeapUsedSize` | 修复后 `JSHeapUsedSize` |
| --- | --- | --- |
| 预热后基线（10 轮） | `7.78 MiB` | `6.79 MiB` |
| 第 20 轮 | `10.30 MiB` | `6.96 MiB` |
| 第 40 轮 | `12.74 MiB` | `7.04 MiB` |
| 第 60 轮 | `15.18 MiB` | `7.13 MiB` |
| 第 80 轮 | `17.62 MiB` | `7.21 MiB` |
| 第 100 轮 | `20.01 MiB` | `7.25 MiB` |
| **100 轮净增长 (`deltaMiB`)** | **`+12.23 MiB`** | **`+0.46 MiB`（降幅 96.2%）** |

- **零残留断言**：`residualStyleLinks = 0`、`residualRemoteAction = false`、`activePluginIds = ['demo-dispatch', 'demo-map']`、`pageErrors = []`。
- **锁定阈值**：`tests/m5-stress-memory.e2e.mjs` 阈值收紧为 `deltaMiB <= 4 MiB`（常规 CI 使用 `pnpm test:m5:stress:ci` 跑 20 轮，发版前使用 `pnpm test:m5:stress:release` 跑 100 轮）。

## 3. 全量 11 项门禁实测汇总（macOS 已验证）

| 门禁命令 | 结果 | 摘要 |
| --- | --- | --- |
| `pnpm typecheck:sdk` | **通过** | `--strict` 下 2 正例 + 4 `@ts-expect-error` 反例全绿 |
| `pnpm typecheck` | **通过** | `vue-tsc` 0 错误 |
| `pnpm test:unit` | **通过（13/13）** | 含 `ActionDispatcher`、`ContextHub`、`BlockRegistry`、M4 安全链、`LAYOUT_REGISTRY`/`sliceMenuTree`、M5 插件/应用脚手架（根路径与子路径）、拓扑排序与 R18 离开守卫 |
| `pnpm build` & `pnpm build:plugin` | **通过** | 独立 SPA 与远程插件包 + `manifest.json` 双构建成功 |
| `pnpm test:m1:e2e` | **通过** | 首屏、深链接刷新、配置错误阻断与 AI 首屏零加载 |
| `pnpm test:m2:e2e` | **通过** | 静态拓扑装配、跨模块调度与免重建远程热插拔 |
| `pnpm test:m3:e2e` | **通过** | 6 布局切换、跨 Shell 状态保持、1080p/4K 弹层矩阵与活跃卸载 |
| `pnpm test:m4:e2e` | **通过** | 脱敏、卡片越权拦截、`ConfirmCard` 确认与卸载后历史卡片占位 |
| `pnpm test:m5:stress:release` | **通过** | 100 轮装卸净增 `0.46 MiB`、零残留句柄、零 `pageErrors` |
| `pnpm check:governance` | **通过** | 硬门禁全绿（目录政策、文档链接全绿） |

## 4. 尚未验证范围与 Windows 原生交接清单（发版前必跑）

以下事项尚未在本机 macOS 环境验证，**3.0.0 正式发版前必须在 Windows 原生环境执行并回填结果**：

1. 在 Windows 11（Node `22.22.2` / pnpm `10.29.2`）克隆 `feat/v3-rebuild` 并执行 `pnpm install --frozen-lockfile`；
2. 依次运行：`pnpm typecheck:sdk && pnpm typecheck && pnpm test:unit && pnpm build && NDS_PLUGIN_BASE=http://127.0.0.1:19541/ pnpm build:plugin`；
3. 在 Windows 原生 Chrome/Edge 运行 `pnpm test:m1:e2e`、`pnpm test:m2:e2e`、`pnpm test:m3:e2e`、`pnpm test:m4:e2e` 与 `pnpm test:m5:stress:release`（100 轮压测）；
4. 真实托管 GitHub Actions CI 工作流运行与 npm/私有源发版验证。
