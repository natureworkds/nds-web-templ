# TDesign Vue Next Starter 中后台 1:1 还原与在线主题配置方案

## 修订记录

| 版本 | 日期 | 修订内容 |
| --- | --- | --- |
| v1.3 | 2026-12-20 | 落地 [v1.2 实施准入复核](./v3-tdesign-starter-restoration-review-v1.2.md) 全部技术修正与分阶段门禁：1) 布局键统一复用 `LAYOUT_REGISTRY` 既有 6 键（`dual-column`/`mix-vertical` 等），顶栏导航按 `topNav !== 'none'` 驱动（含 `mix-vertical`）；2) `src/boot/plugins.ts` 同时按当前路由透传 `getShell` 与 `getThemeMode`（大屏恒返 `'screen'`/`'dark'`，中后台返 `'admin'`/`resolvedMode`），限定品牌变量作用域不污染大屏；3) 明确 Step 1 同步提供最小可访问 `/dashboard/base`、Step 3 补齐切号/登出/损坏配置用例、Step 4 明确独立主题稳定性测试命令及与 `stress:ci`（20 轮）/ `stress:release`（100 轮）的分开执行。 |
| v1.2 | 2026-12-20 | 收敛为单态统一架构：移除 `uiPreset`（`official-starter` / `nds-extended`）双态开关与条件分支，消除长期维护负担；以官方 TDesign Starter `0.14.0` 为视觉与主题基准，直接融入 NDS 3.0 能力。 |
| v1.1 | 2026-12-20 | 回应三方评审 [v3-tdesign-starter-restoration-review.md](./v3-tdesign-starter-restoration-review.md) 与用户视觉决策：大屏壳与 AI 助手统一改为 32×32 纯图标按钮 + Tooltip 放置于顶栏最右侧图标区；明确路由重定向保留 query/hash 与命名路由；补齐 `mode`/`resolvedMode` 分离、独立悬浮设置入口与偏好存储 Adapter；明确主题配置分期（本期 A / 最终 C）与 `ui-audit.ts` 扩展范围。 |
| v1.0 | 2026-12-20 | 首次落盘：明确对齐官方 `tdesign-vue-next-starter` 的在线主题配置（`tvision-color`）、`AdminShell` 官方视觉质感升级与 `/dashboard/base` 1:1 还原方案。 |

## 状态

**v1.3 已在 macOS 完整实施并通过全部门禁（待人工交互确认与 Windows/CI 独立验证）** — 产品范围 B 与分阶段门禁已全部落地闭环。

---

## 1. 已拍板的核心产品与架构决策

1. **还原策略（单态统一，无双态分支）**：
   - 不维护 `official-starter` / `nds-extended` 双态开关，全工程仅维护**一套干净的 NDS 3.0 官方质感中后台**，避免在顶栏、侧边栏、设置抽屉、仪表盘与测试中引入死分支；
   - **视觉与主题引擎**：以 [TDesign Starter 0.14.0 / dashboard/base](https://tdesign.tencent.com/starter/vue-next/dashboard/base) 为基准，1:1 对齐布局比例、视觉层次、卡片密度、菜单质感与在线动态主题体验；
   - **NDS 3.0 能力自然融入**：左侧菜单直接提供「工作台」入口（`/workspace/workbench`），顶栏最右侧纯图标区提供大屏与 AI 入口，设置抽屉直接展示全部 6 套导航布局（官方 3 套 + NDS 扩展 3 套）。
2. **顶栏扩展入口规范（用户视觉决策）**：
   - **严禁**在顶栏放入文字按钮（如「大屏壳」「AI 助手」文字按钮）破坏官方顶栏的清爽比例；
   - 「大屏壳」与「AI 助手」统一采用与官方完全一致的 **32×32 纯图标按钮（`<t-button variant="text" shape="square">` + `<t-tooltip>`）**，放置于顶栏**最右侧图标工具栏**（与邮件、GitHub、帮助、语言、用户下拉、设置齿轮保持同一图标密度与线条风格）。
3. **在线主题配置分期（本期 A，最终 C）**：
   - **本期 A（原理验证与稳定性测试）**：通过独立存储 Adapter（`src/theme/storage.ts`，按 `appId + userId/guest` 隔离键名）在浏览器 `localStorage` 持久化用户偏好，支持即时换肤、刷新恢复、恢复默认与连续操作稳定性验证；本期不依赖服务端配置与跨设备同步。
   - **最终 C（后续阶段独立验收）**：接入服务端系统默认主题与用户账号级跨设备同步；本期代码严格分离“偏好存储读写”与“界面渲染”，确保升级至 C 零返工。

---

## 2. 计划新增依赖（安装后实测锁定版本）

在根目录 `package.json` 新增 3 个依赖（零 SCSS，安装后必须经 `pnpm build` / `pnpm build:plugin` 实测验证兼容 Vite 8 + Module Federation，不预设兼容已通过）：

- `tvision-color`：TDesign 官方动态 10 阶色板算法库；
- `tdesign-icons-vue-next`：TDesign 官方 Vue 3 图标库（顶栏/菜单/抽屉/大屏/AI 纯图标）；
- `echarts`：用于 `/dashboard/base` 图表渲染（随页面异步加载，卸载时严格 `dispose`）。

> 参考工程对照方式：如需对照 `tdesign-starter-cli`（`0.14.0`），仅在本地已忽略目录 `.workbuddy/starter-ref/` 按需生成，不提交进主仓，避免违反 `config/directory-policy.json`。

---

## 3. 分模块实施设计

### 3.1 路由、命名规范与 M1–M5 用例平滑迁移（P0）

- **根路径与命名路由**：
  - `/` 重定向至命名路由 `dashboard-base`（`/dashboard/base`），**显式保留 `query` 与 `hash`**（保障 `?mode=remote-only`、`?aiEndpoint=...` 穿透不丢失）；
  - 原 3.0 插件与热插拔工作台迁至命名路由 `workspace-workbench`（`/workspace/workbench`）；
  - 菜单高亮、首页常驻标签、关闭标签回退、插件卸载兜底与面包屑统一引用命名路由，取消对 `/` 字符串的硬编码。
- **M1–M5 E2E 同步对齐**：
  - `m1-host.e2e.mjs`：验证新首页 `/dashboard/base` 加载、AI 首屏零预加载、`/workspace/workbench` 与 `/workspace/detail/42` 深链接刷新、非法 `config.js` 阻断；
  - `m2-plugin.e2e.mjs`：在 `/workspace/workbench` 验证同一 `demo-map@3.0.0` 静态与 `?mode=remote-only` 远程热插拔及 AE 同域/独立域隔离；
  - `m3-layouts.e2e.mjs`：验收目标首页与 6 布局、1080p/4K 弹层矩阵、活动插件卸载兜底与取消导航；
  - `m4-ai-runtime.e2e.mjs`：验证 `?aiEndpoint=...` 穿透、顶栏纯图标触发 AI 助手及隐藏顶栏后悬浮设置可恢复；
  - `m5-stress-memory.e2e.mjs`：保留 100 轮装卸压测，另增主题/布局/取色器/仪表盘往返稳定性测试。

### 3.2 在线主题引擎、状态分层与跨 Shell/插件一致性（P0）

- **新增 `src/config/style.ts`**：保留官方 Starter 核心字段（`showFooter`、`isSidebarCompact`、`showBreadcrumb`、`mode`、`layout`、`splitMenu`、`isSidebarFixed`、`isHeaderFixed`、`isUseTabsRouter`、`showHeader`、`brandTheme`），其中 `layout` 严格复用 `src/layouts/admin/layout-registry.ts` 既有 6 键（`'side' | 'top' | 'mix' | 'dual-column' | 'mix-vertical' | 'mix-horizontal'`），缩略图、存储与渲染共用同一注册表。
- **新增 `src/theme/storage.ts`**：隔离本地偏好读写（按 `appId + userId/guest` 隔离键名），仅持久化用户偏好（不存 `openTabs`、插件实例或系统实时明暗值），内置坏 JSON / 未知枚举 / 无存储权限容错回退，并覆盖同浏览器切换账号与退出登录隔离。
- **新增 `src/theme/color.ts`**：
  - 复用**单个固定节点** `<style id="nds-theme-stylesheet">` 注入 CSS Variables（杜绝拖动取色器时无限追加 `<style>`），并限定品牌色变量作用域为中后台（如 `:root:not([data-shell='screen'])` 或 `[data-shell='admin']`），确保不污染大屏壳；
  - 将「官方推荐主题（默认主题 / 腾讯云）」与「NDS 增强（8 色预设 / 自定义 HEX 取色器 / 恢复默认）」清晰分层；
  - 连续拖动取色器与侧栏过渡合并刷新（rAF 节流），同步导出 ECharts 联动色板。
- **升级 `src/stores/layout.ts` 与 `src/boot/plugins.ts`**：
  - 严格区分 `mode`（`'light' | 'dark' | 'auto'`）与计算后的 `resolvedMode`（`'light' | 'dark'`）；退出 `auto` 立即解绑 `matchMedia` 监听；
  - 首屏挂载前（`boot/app.ts`）同步应用初始主题，避免明暗闪烁（FOUC）；
  - 在 `src/boot/plugins.ts` 向 `createPluginHost` **同时按当前路由**显式传入 `getShell` 与 `getThemeMode`：当前路由为 `screen` 壳时恒返回 `'screen'` 与 `'dark'`，中后台路由返回 `'admin'` 与 `layoutStore.resolvedMode`，确保插件 `ctx.shell.kind` / `ctx.shell.themeMode` 与实际外壳、弹层 100% 一致；
  - 明确 `ScreenShell` 边界：大屏壳固定暗色科技风（`theme-mode="dark" data-shell="screen"`），不继承中后台自定义品牌色；联调时必须验证「浅色自定义品牌 → 进入大屏 → 返回后台」全链路插件读值、实际颜色、弹层与偏好恢复。

### 3.3 官方质感 `AdminShell` 与 `SettingDrawer`（P0）

- **`AdminHeader.vue`**：左侧 Logo + 搜索框（`请输入搜索内容`）；顶栏导航严格依据 `LAYOUT_REGISTRY[mode].topNav !== 'none'` 渲染 `<t-head-menu>`（覆盖 `top`、`mix`、`mix-vertical` 一级导航与 `mix-horizontal`）；右侧统一采用 32×32 纯图标按钮工具栏（邮件通知徽标、GitHub、帮助、语言、用户头像菜单、设置齿轮），并在**最右侧图标区**以同等 32×32 纯图标 + Tooltip 形式放置「大屏壳」与「AI 助手」入口。
- **`AdminSider.vue`**：采用官方 `<t-menu>`（Logo、折叠态 `isSidebarCompact`、`tdesign-icons-vue-next` 图标与分组），直接包含「仪表盘」与「工作台」常规菜单；双列模式继续使用轻量语义窄轨 + `<t-tooltip>`；`splitMenu` 仅在混合布局生效并保留用户偏好。
- **`AdminShell.vue`**：纯 Flex/Grid 外层骨架 + `<t-breadcrumb>` + `<t-tabs theme="card">` + 可选页脚；当 `showHeader === false` 或组合隐藏导致设置入口不可见时，在页面右侧边缘渲染**独立悬浮设置图标按钮**确保随时可恢复。
- **`SettingDrawer.vue`**：分组展示「官方推荐主题」「主题模式（浅色/深色/跟随系统）」「主题色（预设色块 + 自定义取色器）」「导航布局（6 套缩略图：官方 3 套 + NDS 扩展 3 套）」「元素显隐开关」「复制配置 JSON（含剪贴板失败兜底提示）与恢复默认」。

### 3.4 `/dashboard/base` 概览仪表盘还原（对齐 `0.14.0` 视觉结构）

对齐官方 `0.14.0` 实测 DOM 结构（内容区间距 `16px`，外边距 `24px`，响应式自适应不硬编码整页宽度）：
- `components/TopPanel.vue`：4 张 KPI 指标卡（首卡品牌色高亮、同比趋势徽标、迷你 ECharts 图）；
- `components/MiddleChart.vue`：统计数据折线/面积图（带日期范围切换）+ 销售渠道环形图；
- `components/RankList.vue`：左右双排行 `t-table`（使用清晰业务标题：左榜「销售订单排名」、右榜「采购订单排名」，含本周/近三月切换、增长趋势与详情操作）；
- `components/OutputOverview.vue`：**单张外卡内左右分区**（左侧出入库分组柱状图，右侧本月入库/出库总览与导出按钮），不拆成独立第四列；
- 图表公共组合函数 `useDashboardChart`：容器尺寸非零后再初始化，监听 `brandTheme` / `resolvedMode` / `ResizeObserver`（合并刷新），卸载时严格断开监听并 `chart.dispose()`。

### 3.5 `ui-audit.ts` 工程约束升级（P1）

- 将 `build/plugins/ui-audit.ts` 的 `:deep(.t-*)` 拦截范围扩展至 `src/layouts/`、`src/pages/dashboard/` 与 `src/theme/`，并补充单元测试负例，确保文档宣称与实际门禁完全一致。

---

## 4. 分步实施与验收门禁

1. **Step 1（依赖与路由迁移）**：安装 `tvision-color`、`tdesign-icons-vue-next`、`echarts` 并验证 `pnpm build` / `pnpm build:plugin` 双构建；完成 `/` → 命名路由 `dashboard-base` 重定向（保留 `query`/`hash`）、提供最小可访问 `/dashboard/base` 占位页并将工作台迁至 `workspace-workbench`（`/workspace/workbench`）；按当前阶段更新并跑通 M1–M5 回归（不提前断言 Step 2/3 尚未交付的抽屉功能）；
2. **Step 2（官方质感外壳与仪表盘）**：统一复用 `LAYOUT_REGISTRY` 6 键，交付官方质感 `AdminShell`、`AdminHeader`（含 `topNav !== 'none'` 顶栏导航与最右侧 32×32 纯图标大屏/AI 入口）、`AdminSider` 与 `/dashboard/base` 4 大区；逐项验证 6 套布局的选择、刷新和菜单激活，校验 1440×1080 与 1920×1080 两档 DOM 盒模型几何比例与无截断/溢出并留图签收；
3. **Step 3（在线主题引擎与跨 Shell 一致性）**：接入 `tvision-color`、`src/theme/storage.ts`、`SettingDrawer`、路由感知的 `getShell`/`getThemeMode` 透传、大屏品牌色作用域隔离、图表联动、悬浮恢复入口与 `ui-audit.ts` 扩展；补齐同浏览器切换账号、退出登录、损坏配置、刷新恢复、重置、退出 `auto` 解绑与「浅色自定义品牌 → 大屏 → 返回后台」联调验证；
4. **Step 4（专项稳定性与全量门禁）**：新增可执行主题稳定性测试脚本 `pnpm test:theme:stability`（连续 20 轮切换明暗/拖色/换布局/往返仪表盘，断言 `<style id="nds-theme-stylesheet">` 恒为 1、离开页面后该页图表与监听器释放、宿主常驻监听器回到基线）；分别执行 `pnpm test:m5:stress:ci`（20 轮）与 `pnpm test:m5:stress:release`（100 轮）及全套门禁：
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
   pnpm test:theme:stability
   pnpm test:m5:stress:ci
   pnpm test:m5:stress:release
   pnpm check:governance
   ```
