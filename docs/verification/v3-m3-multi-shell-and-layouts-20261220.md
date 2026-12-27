# NDS 3.0 M3 多 Shell、6 种布局与活跃卸载防护实测报告（2026-12-20）

## 修订记录

| 版本 | 日期 | 修订内容 |
| --- | --- | --- |
| v1.0 | 2026-12-20 | 记录 M3 `AdminShell` 6 种导航布局、`ScreenShell` 1080p/4K 双模式弹层矩阵与 R18 活跃页面卸载防护全量实测结果。 |

## 1. 用途与前提

本文记录 `nds-web-templ 3.0` 第四阶段（**M3 多 Shell 与 6 种布局**）的实测验证结果，承接 [M2 实测报告](v3-m2-app-as-a-plugin-20261220.md)。

- **分支**：`feat/v3-rebuild`。
- **验证环境**：macOS（arm64）、Node `v22.22.2`、pnpm `10.29.2`、本机 Chrome（Playwright `@playwright/test@1.64.1`）。
- **关键实现**：
  - 声明式 6 布局矩阵：[src/layouts/admin/layout-registry.ts](../../src/layouts/admin/layout-registry.ts) 与纯函数菜单切片器 [src/layouts/admin/use-menu-slicer.ts](../../src/layouts/admin/use-menu-slicer.ts)（`side`、`top`、`mix`、`dual-column`、`mix-vertical`、`mix-horizontal` 一次性交付，R14）；
  - 纯净 `AdminShell`：[src/layouts/admin/AdminShell.vue](../../src/layouts/admin/AdminShell.vue)（外层纯 Flex/UnoCSS 骨架、语义双列窄轨 + `<t-tooltip>`、经 `ui-audit.ts` 实测零 `:deep(.t-*)` 私有类覆写）；
  - 双模式大屏壳：[src/layouts/screen/ScreenShell.vue](../../src/layouts/screen/ScreenShell.vue) 与 [src/theme/screen.less](../../src/theme/screen.less)（`scale` 1920×1080 等比缩放 / `fluid-hud` 物理像素铺满、`theme-mode="dark" data-shell="screen"`、函数式 `attach` 弹层挂载容器，R13）；
  - 活跃页面卸载安全防护：[src/plugins/host/plugin-host.ts](../../packages/platform-runtime/src/plugins/plugin-host.ts)（卸载活跃插件先安全导航至兜底路由 `/`，离开守卫取消时中止卸载不销毁资源，R18）。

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
pnpm check:governance
```

预期结果：所有 9 条命令退出码 0；单元测试 10/10 通过；M3 E2E 6 种布局与 4 组 1080p/4K × `scale`/`fluid-hud` 弹层矩阵全部通过且 `pageErrors = []`。

## 3. 实测结果摘要（已验证）

| 检查项 | 结果 | 关键实测证据 |
| --- | --- | --- |
| `pnpm typecheck:sdk` & `pnpm typecheck` | **通过** | 0 错误 |
| `pnpm test:unit` | **通过（10/10）** | `LAYOUT_REGISTRY` 6 布局断言、`sliceMenuTree` 切片与 `hideSubWhenEmpty`、`PluginHost` R18 离开守卫取消中止卸载与放行安全重定向全绿 |
| `pnpm build` & `pnpm build:plugin` | **通过** | `quasar build` 3.73s 成功（`ui-audit.ts` 在构建期确认 `src/layouts/` 零 `:deep(.t-*)` 覆写） |
| `pnpm test:m1:e2e` & `pnpm test:m2:e2e` | **通过** | M1、M2 零回归 |
| `pnpm test:m3:e2e` | **通过** | 全部 6 种 `AdminShell` 布局自由切换通过；`AdminShell` ↔ `ScreenShell` 跨壳切换 Pinia 计数与 SSO Token 保持不中断；`1080p`/`4K` × `scale`/`fluid-hud` 共 4 组矩阵下 `t-select` 与 `t-dialog` 均挂载于 `[data-shell='screen']` 暗色域内且位于视口边界内；`/demo-map/view` 活跃卸载自动安全跳转至 `/` 不白屏，`pageErrors = []` |
| `pnpm check:governance` | **通过** | 目录政策与文档链接全绿（`plugin-host.ts` 319 行提示，后续 M4/M5 按需拆分） |

## 4. 尚未验证范围（待 M4–M5 覆盖）

- AI 高危确认卡 `(user, action, paramsHash, ttl)` 绑定、卡片越权拦截与卸载后历史卡片占位隔离（归属 M4）；
- 新项目/新插件创建脚手架、Windows 跨平台构建与 100 轮动态装卸无内存泄漏压力基线（归属 M5）。
