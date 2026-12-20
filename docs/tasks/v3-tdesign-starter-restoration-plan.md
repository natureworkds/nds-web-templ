# TDesign Vue Next Starter 中后台 1:1 还原与在线主题配置方案

## 修订记录

| 版本 | 日期 | 修订内容 |
| --- | --- | --- |
| v1.0 | 2026-12-20 | 首次落盘：明确对齐官方 `tdesign-vue-next-starter` 的在线主题配置（`tvision-color`）、`AdminShell` 官方视觉质感升级与 `/dashboard/base` 1:1 还原方案；待三方对 M0–M5 现有成果审核通过后再启动实施。 |

## 状态

**待审核（暂未编码实施）** — 当前仓库 `feat/v3-rebuild` 保持 M0–M5 实测基线不变，待三方审核完现有成果与本方案后再启动升级。

## 1. 目标与对齐基准

对照官方演示站 [tdesign-vue-next-starter / dashboard/base](https://tdesign.tencent.com/starter/vue-next/dashboard/base) 与 [官方初始化指南](https://tdesign.tencent.com/starter/docs/vue-next/get-started)，在**不破坏 `nds-web-templ 3.0` 既有架构护栏**（纯 Less、零 `:deep(.t-*)`、6 种布局、多 Shell、插件热插拔、AI 懒加载）的前提下，对中后台外观、在线主题配置器与默认仪表盘进行 1:1 视觉与交互还原：

1. **官方级 UI 质感升级**：全面使用 TDesign 官方 `<t-menu>` / `<t-head-menu>` / `<t-tabs theme="card">` / `<t-breadcrumb>` / `tdesign-icons-vue-next` 图标与官方配色层次（浅灰画布 `#f3f3f3` + 纯白卡片 + 标准 16px/24px 栅格间距）。
2. **完整在线主题配置抽屉（`SettingDrawer`）**：
   - **主题模式**：浅色（`light`）、深色（`dark`）、跟随系统（`auto`，实时响应 `prefers-color-scheme`）；
   - **动态主题色（`tvision-color`）**：8 种官方预设主题色 + `<t-color-picker>` 自定义任意 HEX 色，通过 `tvision-color` 实时计算 10 阶色板并动态注入 `--td-brand-color-1`～`10` 与 `--td-brand-color-*` 变量，**同步联动 ECharts 图表主题色与暗色模式实时重绘**；
   - **6 种导航布局可视化切换**：保留官方 3 种（`side` / `top` / `mix`）+ 3.0 拓展 3 种（`dual-column` / `mix-vertical` / `mix-horizontal`），提供官方风格 SVG 布局缩略图卡片选择；
   - **元素显隐与行为开关**：侧边栏折叠（`isSidebarCompact`）、固定顶栏（`isHeaderFixed`）、固定侧栏（`isSidebarFixed`）、显示顶栏（`showHeader`）、显示面包屑（`showBreadcrumb`）、开启多标签页（`isUseTabsRouter`）、显示页脚（`showFooter`）、菜单分割（`splitMenu`）；
   - **配置持久化与一键复制**：自动持久化至 `localStorage`（刷新不丢失），提供「复制配置」按钮（直接复制 `src/config/style.ts` 格式 JSON）与「恢复默认」按钮。
3. **1:1 还原 `/dashboard/base` 概览仪表盘**：
   - 作为中后台默认首页，包含官方 4 大区块：`TopPanel`（4 张 KPI 卡片 + 首卡品牌色高亮 + 迷你 ECharts 图）、`MiddleChart`（统计数据折线图 + 销售渠道环形图）、`RankList`（销售/采购订单双排行 `t-table`）、`OutputOverview`（出入库概览柱状图 + 右侧统计汇总）；
   - 现有 3.0 插件与热插拔演示工作台完整保留于侧栏菜单「3.0 能力工作台」（`/workspace/workbench`），并在 `AdminShell` 顶栏保留「大屏壳」「AI 助手」入口，确保既有 M1–M5 全部自动化门禁零回归。

## 2. 计划新增依赖说明

本方案实施时将在根目录 `package.json` 新增 3 个依赖（零 SCSS，兼容 Vite 8 + Module Federation）：

- `tvision-color`：TDesign 官方动态色板算法库，用于在线计算 10 阶主题色 Token；
- `tdesign-icons-vue-next`：TDesign 官方 Vue 3 图标库（菜单、顶栏、设置抽屉、趋势箭头）；
- `echarts`：用于 1:1 还原 `/dashboard/base` 中的迷你趋势图、统计折线图、销售渠道环形图与出入库柱状图。

## 3. 分模块实施设计

### 3.1 官方风格配置与 `tvision-color` 动态换肤引擎

- **新增 `src/config/style.ts`**：保留官方 Starter 原始字段名（`showFooter`、`isSidebarCompact`、`showBreadcrumb`、`mode`、`layout`、`splitMenu`、`isSidebarFixed`、`isHeaderFixed`、`isUseTabsRouter`、`showHeader`、`brandTheme`），3.0 拓展字段统一收口到独立命名空间 `layoutExt`（`railWidth`、`subSiderWidth`、`showRailTitle`、`hideSubWhenEmpty`）。
- **新增 `src/theme/color.ts`**：封装 `generateColorMap` 与 `insertThemeStylesheet`，实时计算 10 阶色板并动态注入 `:root[theme-color='...']` CSS 变量；导出 8 种官方预设主题色与 ECharts 联动色板。
- **升级 `src/stores/layout.ts`**：支持全部 `style.ts` 字段、`auto` 系统暗色监听、`localStorage` 持久化、`exportConfigJson()` 与 `resetDefaults()`。

### 3.2 官方质感 `AdminShell` 与在线配置抽屉（`src/layouts/admin/`）

- **新增 `src/layouts/admin/components/SettingDrawer.vue`**：右侧「页面配置」抽屉（3 态主题模式、8 色预设 + 自定义取色器、6 布局缩略图、元素显隐开关、复制配置与恢复默认）。
- **新增 `src/layouts/admin/components/AdminHeader.vue` & `AdminSider.vue`**：
  - `AdminHeader.vue` 使用 `<t-head-menu>`、侧栏折叠按钮、搜索框、通知气泡、大屏壳入口、AI 助手入口、用户头像菜单与右上角齿轮设置入口；
  - `AdminSider.vue` 使用官方 `<t-menu>`（Logo、折叠态、官方图标与分组），双列模式继续使用轻量语义窄轨 + `<t-tooltip>`；
  - `AdminShell.vue` 外层继续保持纯 Flex/Grid 骨架、`<t-breadcrumb>`、`<t-tabs theme="card">` 与可选页脚，严格遵守 `build/plugins/ui-audit.ts` 零 `:deep(.t-*)` 门禁及 AR-02 单文件 200～300 行目标。

### 3.3 `/dashboard/base` 概览仪表盘 1:1 还原（`src/pages/dashboard/base/`）

- `components/TopPanel.vue`：4 列响应式 KPI 卡片（总收入品牌色高亮卡 + 总退款 + 活跃用户 + 产生订单）+ 迷你 ECharts 趋势图；
- `components/MiddleChart.vue`：9:3 栅格（统计数据折线/面积图 + 销售渠道环形图）；
- `components/RankList.vue`：6:6 栅格（销售订单排名 & 采购订单排名 `t-table`）；
- `components/OutputOverview.vue`：9:3 栅格（出入库概览柱状图 + 本月统计汇总与导出按钮）；
- 所有 ECharts 实例监听 `brandTheme`、暗色模式与 `ResizeObserver` 实时自适应重绘，并在卸载时执行 `chart.dispose()` 防内存泄漏。

## 4. 实施后验证门禁（待审核批准后执行）

1. **实时交互验收**：在 `http://127.0.0.1:9527/` 验证 `/dashboard/base` 4 大区块渲染、浅色/深色/跟随系统切换、8 种预设色与自定义取色器联动 ECharts 实时换肤、6 种布局切换与 `localStorage` 刷新持久化、一键复制配置 JSON。
2. **全仓门禁零回归**：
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
   pnpm test:m5:stress:ci
   pnpm check:governance
   ```
   确保全量门禁 100% 通过且零 `:deep(.t-*)` 覆写。
