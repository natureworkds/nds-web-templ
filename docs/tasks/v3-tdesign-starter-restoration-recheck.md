# TDesign Starter v1.3 整改复核

> 2026-12-27 迁移注：原顶栏组件已进入 Shell 包；下文原审查行号与结论属于当时基线，现行链接指向新位置。

**本地两个原 P0 通过，暂缓六布局及正式发布签收。** 顶部菜单布局有可复现的导航故障。审核依据为[上轮报告](./v3-tdesign-starter-restoration-implementation-review.md)和[实施计划第 98–101 行](./v3-tdesign-starter-restoration-plan.md#L98-L101)，采用已确认的 B 范围及本期本地主题 A，不要求服务端 C。

## 版本边界

本次 git rev-parse HEAD 和 git ls-remote origin refs/heads/feat/v3-rebuild 均为 88788b01f680607cc7ee14dbe6452a765a1bbf1f，最新提交仅更新 Windows 验证文档及索引。复核开始时 git diff --name-only 有 34 个文件，暂存区为空，git ls-files --others --exclude-standard src tests 有 14 个文件，包括仪表盘、主题模块、布局组件和专项测试。下述通过结果仅属于本地工作区。发布前应核对完整提交清单并从干净检出复跑。

## 一、需优先修复

**P0 · 顶部菜单不能到达业务页面。** 本次在仓库外生成的 audit-root 生产页面切换到 top，依次点击工作台和业务插件。两次 URL 都保持 /dashboard/base，无子菜单。此布局没有侧栏，用户无法从导航进入相应页面。

- [AdminShell.vue 第 156–165 行](../../src/layouts/admin/AdminShell.vue#L156-L165)生成含 children 的分组，根分组没有 path。[菜单切片第 55–60 行](../../src/layouts/admin/use-menu-slicer.ts#L55-L60)为 full 模式保留原分组。[顶栏第 36–46 行](../../packages/shell/src/admin/AdminHeader.vue)只展示一级项，[第 234–237 行](../../packages/shell/src/admin/AdminHeader.vue)只对命中一级 path 的项跳转。
- 建议 full 模式渲染子菜单，根据叶子路由导航。保留 first-level 模式的分组逻辑。只给分组补第一个子项的 path 仍无法访问其余页面。
- 验收应在六种布局中分别刷新、点选工作台和两个插件页、返回仪表盘，断言实际 URL、页面标识和激活项。覆盖动态安装与卸载后菜单增删。[现有测试第 214–231 行](../../tests/theme-stability.e2e.mjs#L214-L231)只检查布局模式和区块显隐。

**P1 · 切号后刷新未恢复相同身份。** 实测 Alice 设绿色 #00A870，切 Bob 设橙色 #ED7B2F，刷新显示 Alice 与绿色。符合[演示账号初始化逻辑](../../src/stores/auth.ts#L5-L13)，未发现 Bob 偏好丢失的证据。若要求同账号刷新，需先恢复当前身份再[加载偏好](../../src/boot/app.ts#L14-L18)。若仅模拟切换，应在验收中明确此边界。[当前用例](../../tests/theme-stability.e2e.mjs#L244-L277)验证 Alice 刷新和坏数据，未验证 Bob 刷新。

## 二、上轮 T01–T09 的复核结果

| 项目 | 结果 | 证据与剩余工作 |
| --- | --- | --- |
| T01 延迟换色 | 通过 | [立即应用会取消旧帧](../../src/theme/color.ts#L70-L101)。[重置、切号用例](../../tests/theme-stability.e2e.mjs#L120-L150)均通过，等待两帧后状态与 CSS 都是 #0052D9。 |
| T02 脚手架依赖 | 通过 | [生成清单](../../tools/create/app-scaffold.mjs#L97-L113)补齐三项依赖。仓库外创建 audit-root 和 audit-sub，分别安装、类型检查、SPA 构建、插件构建成功，Chrome 打开 /dashboard/base 与 /demo/dashboard/base。 |
| T03 大屏 AI 抽屉 | 通过 | [挂载点随 Shell 切换](../../src/ai/components/CopilotDrawer.vue#L114-L116)。[专项断言](../../tests/theme-stability.e2e.mjs#L174-L198)验证抽屉位于大屏内、底色非白、插件主题 dark。 |
| T04 应用隔离 | 主要场景通过 | 同源两个生成应用分用 audit-root:root 和 audit-sub:demo 键，修改后返回根应用仍为绿色。身份刷新见上。另有静态边界，[路径归一化](../../src/theme/storage.ts#L55-L64)会将 / 和 /root/ 都转为 root，同 appId 同用户时键相同。 |
| T05 图表异步取色 | 代码已修 | [初始化后重取色板](../../src/pages/dashboard/base/use-dashboard-chart.ts#L46-L65)。本轮未单独注入图表库加载延迟，建议补自动化用例。 |
| T06 视觉密度 | 部分改善 | 两档 KPI 高度均为 160，已对齐。统计图行高均为 370，官方分别为 363、464。首卡 y=170，官方为 80。排行高 374、出入库高 366，官方为 467、489。差异可按 B 单列签收。 |
| T07 操作反馈 | 部分通过 | 点击下载得到 nds-output-overview-week.csv，已核对表头和前两行。[出入库周期与导出](../../src/pages/dashboard/base/components/OutputOverview.vue#L64-L95)已实现。顶栏仍为演示提示。[近三月排行](../../src/pages/dashboard/base/components/RankList.vue#L85-L119)仍按周数据乘系数，列名仍为较上周。 |
| T08 自动化 | 部分通过 | [主题测试第 284–308 行](../../tests/theme-stability.e2e.mjs#L284-L308)完成 20 次完整往返和颜色输入。末次样式节点 1、图表、观察器及系统主题监听均 0。仍缺菜单行为和 1920 高度差异检查。[第 94 行](../../tests/theme-stability.e2e.mjs#L94)统一要求 340–390，若按官方 464 调整会误报。 |
| T09 发布环境 | 未签收 | [CI 已加入主题测试](../../.github/workflows/quality.yml#L52)。本轮无包含当前改动的新提交对应的 Windows 与远程 CI 通过证据。 |

尺寸来自本轮 Chrome 两档 DOM 测量，参照[上轮官方实测](./v3-tdesign-starter-restoration-review.md#L30-L41)。同一预览端口下根应用和子路径应用的 appId 不同，不能仅凭本次结果证明相同 appId 的任意路径均隔离。

## 三、本轮实测

macOS、Node 22.22.2、pnpm 10.29.2、Chrome。根工程使用已有依赖。SDK 与主仓类型检查、双构建、治理检查、21/21 单测、M1–M4 浏览器测试及主题稳定性专项均通过。M5 插件装卸 20 轮堆净增 0.15 MiB，100 轮净增 0.50 MiB。新项目在独立临时目录运行 pnpm install --prefer-offline 后分别构建。本次未修改产品代码，未创建提交或推送。
