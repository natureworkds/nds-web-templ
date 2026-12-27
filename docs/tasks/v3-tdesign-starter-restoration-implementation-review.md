# TDesign Starter v1.3 实现三方评审

> 2026-12-27 迁移注：原顶栏组件已进入 Shell 包；下文原审查行号与结论属于当时基线，现行链接指向新位置。

**结论：保留当前实现，允许内部预览，暂缓本期 A 稳定性签收及模板发布。** 单一 NDS 界面符合已选 B 范围。主仓列出的命令全部通过，补测仍发现独立生成应用构建失败、主题重置与切号竞态、大屏 AI 抽屉主题不一致。

2026-12-21 · 首次复核。依据[实施方案 v1.3](./v3-tdesign-starter-restoration-plan.md)第 20–29、68–88、98–115 行和[产品决策](./v3-tdesign-starter-restoration-review.md#L15-L26)。范围为 feat/v3-rebuild 工作区，HEAD 88788b01 加未提交修改与未跟踪文件，不能仅凭该提交复现。未要求实现最终 C 的服务端同步，也未将新增 AI、大屏、采购标题及工作台视为视觉偏差。

## 一、前端视觉与交互

**结构通过，视觉比例部分通过。** 实测两档生产页面，大屏和 AI 按钮均为 32×32，四区齐全，卡片水平宽度和 16px 间距符合上轮基线。六种布局切换回归通过。

| 默认展开侧栏，CSS 像素 | 1440×1080 官方 → 当前 | 1920×1080 官方 → 当前 |
| --- | --- | --- |
| 首卡左上角 | (256,80) → (256,170) | (256,80) → (256,170) |
| 单张指标卡 | 278×160 → 278×168 | 398×160 → 398×168 |
| 统计图 | 866×363 → 866×410 | 1226×464 → 1226×410 |
| 单张排行 | 572×467 → 572×374 | 812×467 → 812×374 |
| 出入库外卡 | 1160×489 → 1160×366 | 1640×489 → 1640×366 |

官方数据来自[上轮浏览器测量](./v3-tdesign-starter-restoration-review.md#L30-L41)。当前尺寸由生产页面 DOM 及两档截图核对。`test-results/dashboard-1440x1080.png` 与 `test-results/dashboard-1920x1080.png`为本地生成、被 Git 忽略的首屏图，不含完整页底，转交时需另附或重跑主题脚本。

- **P1 · 首屏密度。** 两档统计图行均高 410，排行从 y=780 开始。默认[标签和面包屑](../../src/config/style.ts#L20-L32)增加纵向占用，[统计图容器](../../src/pages/dashboard/base/components/MiddleChart.vue#L10-L17)固定 300px。建议按 B 范围保留入口，对齐可用宽度下的图表高度，分别核对开关标签和面包屑前后的首屏。出入库与排行卡若保留紧凑高度，补充差异签收。
- **P1 · 操作反馈不真实。** [出入库第 27 行](../../src/pages/dashboard/base/components/OutputOverview.vue#L25-L29)仅写入“已生成”提示。接入文件下载并校验内容，或标明仅演示。第 10 行固定 12 月日期，按月数据覆盖多月，时间口径应统一。[顶栏第 66–98 行](../../packages/shell/src/admin/AdminHeader.vue)通知、仓库、帮助、语言没有点击行为。未接入前应明确禁用或提示演示用途。此项不额外要求交付完整通知后端。

## 二、在线主题与跨 Shell 状态

**主题原理验证通过，稳定性未通过。** 已接入偏好存储、三态模式、配置抽屉、图表更新及[路由感知的插件主题](../../src/boot/plugins.ts#L41-L59)。以下问题须独立回归。

1. **P0 · 同帧改色后重置或切号会呈现上一笔颜色，已复现。** 在本地生产构建的隔离会话通过现有 Store 接口调用下方脚本。将重置替换为切换到无偏好的 Bob 也得到相同结果。此为确定性时序注入，不代表每次手动操作都触发。

```js
const s = window.__NDS_LAYOUT_STORE__
s.setBrandTheme('#FF0000')
s.resetStyleConfig()
await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
console.log(s.brandTheme, getComputedStyle(document.querySelector('[data-shell=admin]')).getPropertyValue('--td-brand-color'))
// 实测 #0052D9 与 #FF0000
```

[立即写入路径](../../src/stores/layout.ts#L127-L135)未撤销[上一帧延迟任务](../../src/theme/color.ts#L66-L95)。建议立即应用时取消待执行帧并同步最新状态。补测换色后紧接重置、切号、切模式，连续两帧后断言 Store、CSS、图表及刷新后偏好一致。

2. **P1 · 大屏 AI 抽屉仍为浅色，已复现。** 后台浅色进入 /screen/command，点击 AI 指令条。大屏最近的 theme-mode 为 dark，容器变量为 #0f172ae0；抽屉最近的主题为 light，变量为 #fff。[App.vue 第 2–5 行](../../src/App.vue#L2-L5)与[助手抽屉](../../src/ai/components/CopilotDrawer.vue#L2)应依据当前 Shell 指定挂载容器或主题域。测试应检查实际抽屉与其他弹层，并验证返回后台后的颜色。
3. **P1 · 本地隔离键与身份恢复。** [布局 Store 第 58 行](../../src/stores/layout.ts#L58)固定 appId，[存储键第 55–57 行](../../src/theme/storage.ts#L55-L57)不含部署路径。同源多应用若使用相同用户会生成相同键，建议部署时注入应用标识。实测切换 Bob 后刷新回到 Alice，与[演示身份默认值](../../src/stores/auth.ts#L5-L12)一致。按当前有效身份加载偏好，分别测双应用和同身份刷新。无需持久化登录凭证。
4. **P1 · 图表初始化期间换肤，静态风险。** [图表组合函数第 45–60 行](../../src/pages/dashboard/base/use-dashboard-chart.ts#L45-L60)先取色再等待图表库，期间更新可能被 initializing 跳过。建议在 setOption 前取最新色板，延迟首个分块并换肤验证。此项尚未动态复现。

## 三、工程交付与验收

**根工程回归通过，生成应用发布阻断。**

- **P0 · 仓库外新应用构建失败，已复现。** 临时目录生成 demo-check，复制 218 个文件。离线缓存缺包后正常联网安装成功。执行 pnpm build 报 Rolldown failed to resolve import "tvision-color" from src/theme/color.ts。[生成清单第 97–128 行](../../tools/create/app-scaffold.mjs#L97-L128)没有声明根工程新增的 tvision-color、echarts、tdesign-icons-vue-next。直接报错已确认的是 tvision-color。修订生成清单并在仓库外验收根路径和子路径的安装、类型、双构建与首页启动。
- **P1 · 现有稳定性测试覆盖不足。** [主题测试第 236–266 行](../../tests/theme-stability.e2e.mjs#L236-L266)20 次直接调用 Store，每四轮离开再返回一次，共 5 次完整往返，未实际拖动取色器。[第 57–86 行](../../tests/theme-stability.e2e.mjs#L57-L86)检查模块存在和按钮不超过 36px。建议增加真实输入事件、20 次完整往返、严格 32×32 与主要容器尺寸断言。把主题专项加入[质量工作流](../../.github/workflows/quality.yml)，保存全页和抽屉截图。
- **交付边界。** git status 显示仪表盘目录、主题模块、抽屉和专项测试等仍未跟踪。提交后应从干净检出复验。Windows 与远端 CI 本轮未验证。

### 本轮命令结果

macOS、Node 22.22.2、pnpm 10.29.2，根工程使用当前已装依赖，浏览器为 Chrome。各项均按方案第 102–115 行执行。

| 项目 | 实测结果 |
| --- | --- |
| SDK 类型、宿主类型、单测、治理 | 通过，21/21 单测 |
| pnpm build 与 pnpm build:plugin | 通过，插件基址 http://127.0.0.1:19541/ |
| M1–M4 浏览器回归 | 全部通过，pageErrors 为空 |
| test:theme:stability | 脚本通过，覆盖范围见上述限制 |
| M5 20 轮、100 轮 | 均通过，堆净增分别 0.14 MiB 与 0.53 MiB。仅代表插件装卸场景 |

## 四、放行建议

**若目标是模板发布**，先修独立构建和主题时序，再验大屏弹层、同源隔离、可用交互与两档视觉差异。**若目标是内部设计走查**，可用当前根工程展示 B 方案，标出演示操作和未验范围。最终 C 的服务端同步按原决策另行评审。
