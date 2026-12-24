# NDS Web Templ v3：中后台与大屏主题体系调研及落地方案

版本 v1.0 · 2026-12-24（UTC+8）

## 1. 结论

**可以实现，并建议按产品形态和运行期 Shell 两层控制。** 中后台支持官方主题生成器的全部五类参数、在线预览、还原、CSS 导出；大屏沿用当前固定科技风，不加载通用主题编辑器，不继承中后台个性化参数。

不建议把官方挂件直接嵌入现有 NDS 生产宿主。其编辑界面具备 Shadow DOM 隔离，但实际修改的是宿主文档的全局 CSS 变量和组件样式，并使用不区分应用、路径、用户的存储键。NDS 已有主题状态、插件 SDK 和屏幕壳，两个主体同时写主题会冲突。

推荐复用官方 MIT 面板、预设和纯算法，封装为 NDS 的 Admin ThemeStudio；运行时唯一的主题应用入口仍由 NDS 宿主负责。设计时可保留一个独立官方生成器工具，用于快速调参或导出后导入。两者共享同一个可验证的 NDS 主题模型，不维护第二套 UI 框架。

## 2. 截图中官方功能如何实现

- 官方组件为 [@tdesign/theme-generator](https://www.npmjs.com/package/@tdesign/theme-generator)，使用 `<td-theme-generator>` Web Component（并非 Starter 自带的简单页面配置抽屉）。[官方使用说明](https://github.com/Tencent/tdesign/blob/67926e56762fd90965f116495ec987fd23ca2144/packages/theme-generator/README.md)。
- [官方主题说明](https://github.com/Tencent/tdesign-common/blob/develop/docs/web/theme.md) 介绍通过 CSS 自定义属性覆盖设计参数；按颜色、字体、圆角、阴影、尺寸五大类组织。细粒度组件级 Less 变量是构建期扩展，不等同于实时 Token。
- 官方包本轮实查 npm 版本 1.3.0，MIT，归档解包约 1.75 MB；实际脚本包含 Vue/runtime 与组件样式。官方源码同版本取自 `Tencent/tdesign@67926e56762fd90965f116495ec987fd23ca2144`。原 npm 包和源码分别核验，未断言源码 commit 与发布归档可逐字节重建。
- 官方面板 [wc-entry.ts](https://github.com/Tencent/tdesign/blob/67926e56762fd90965f116495ec987fd23ca2144/packages/theme-generator/src/wc-entry.ts) 通过 Vue defineCustomElement 创建 Shadow DOM，内部包含自己的样式；[generator.vue](https://github.com/Tencent/tdesign/blob/67926e56762fd90965f116495ec987fd23ca2144/packages/theme-generator/src/generator.vue) 挂载后同步明暗状态、恢复本地主题。
- [core.ts](https://github.com/Tencent/tdesign/blob/67926e56762fd90965f116495ec987fd23ca2144/packages/theme-generator/src/common/themes/core.ts) 以 `custom-theme`、`custom-theme-dark`、`custom-theme-extra` 三个固定 style 节点保存浅色、深色、额外样式，颜色算法调用 tvision-color。对品牌色支持保留输入和智能推荐；中性色可与品牌色关联，功能色独立生成色阶；修改字号、行高、圆角、阴影、尺寸时，对应 Token 立即变更。
- 预设由 [built-in/index.ts](https://github.com/Tencent/tdesign/blob/67926e56762fd90965f116495ec987fd23ca2144/packages/theme-generator/src/common/themes/built-in/index.ts) 提供（默认 TDesign 与腾讯云等）；腾讯云不是只更换蓝色，还包含字重、字号、圆角、组件尺寸和大量组件 CSS。
- 生成器的 CSS 下载在 core.ts 的 exportCustomStyleSheet：合并上述三份样式，输出 light/dark 根选择器和 extra 规则，将内容转成 Blob，再触发浏览器下载 `theme.css`。UI 调节不需要服务器逐次编译。
- 本次在固定 Starter 0.14.0 源码树 `22589d1b` 中未找到该挂件调用，历史 [Starter 发布说明](https://github.com/Tencent/tdesign-vue-next-starter/releases) 记录过站点引入主题生成器。线上截图能确认其前台功能，但不能据此断言该实际部署页面使用 npm 1.3.0；本轮是在隔离副本中实测 npm 1.3.0。

## 3. 现有 NDS 约束及直接嵌入实测

本轮针对已交付 v1.1（原始基线 `41c4d156` 加累计补丁），使用实际生产 SPA 副本、Linux x64、Chromium 158.0.8127.0。没有改动用户当前预览、正式源代码、依赖锁、冻结 AE 包或远端仓库。试验账号、主题、经营数据均为合成示例。

NDS 现状：

| 模块 | 已有机制 | 扩展时必须维持 |
|---|---|---|
| src/config/style.ts | 14 个布局和主题基础参数 | 兼容已有默认值与旧配置 |
| src/stores/layout.ts | Pinia，mode/resolvedMode、sideMode/resolvedSideMode | 明暗、侧栏联动与账号切换单一状态源 |
| src/theme/color.ts | tvision-color、单 style 节点、rAF 合并 | 不增加另一套全局写入器；返回后台恢复主题 |
| src/theme/storage.ts | appId + basePath + user/guest 隔离 | 不使用官方不分应用用户的通用 key |
| AdminShell / ScreenShell | 路由 meta.shell；大屏固定 dark 科技风 | Admin 变量选择器排除大屏，弹层仍挂到对应 Shell |
| use-dashboard-chart.ts | ECharts 从品牌色和实际 mode 获取色板 | 新增主题字段后仍与原生组件同源，及时重绘 |
| 插件 SDK / PluginHost | 提供 shell.kind、themeMode，受宿主控制 | 插件只消费当前作用域主题，不自行覆盖文档根 |
| 项目治理 | 固定版本/依赖包，禁止随意覆写组件内部样式 | 维持 1 个主题 style、无额外运行时残余、不引入第二套 UI |

### 3.1 实测直接挂载官方生成器（反例）

在 NDS 副本先设置红色品牌 #E34D59（实际 CSS #d74753），挂载真实官方组件，点击「腾讯云」预设和圆角「超大」，再点击下载。

| 指标 | 直接挂载前 | 选择腾讯云并调整后 |
|---|---|---|
| NDS 中后台实际品牌主色 | #d74753 | 仍为 #d74753（官方蓝预设与 NDS 写入器冲突） |
| 中后台背景 | #eee | #ebeef2 |
| 中后台圆角 | 6px | 12px（实际圆角面板即时生效） |
| 中后台正文基础字号 | 14px | 12px |
| 中后台组件中号尺寸 | 32px | 30px |
| 大屏固定主色 | #38bdf8 | #38bdf8（固定主色仍在） |
| 大屏成功色 | #2ba471 | #0abf5b（发生串扰） |
| 大屏圆角 | 6px | 12px（发生串扰） |
| 大屏字号 | 14px | 12px（发生串扰） |
| 大屏组件中号尺寸 | 32px | 30px（发生串扰） |
| 宿主样式节点 | 1 个 NDS 主题 style | NDS 1 个 + 官方 3 个，卸下 Web Component 后官方 3 个仍保留 |

实际下载 `theme.css` 38,974 字节（241 个不同的 --td-* 名称，含亮/暗选择器以及额外非根选择器）。官方生成器使用 `custom-theme-options`、`custom-theme-tokens` 两个全局存储键。

因此，仅做「进入大屏时隐藏工具栏」不够；工具卸载后已有全局 CSS 仍可能污染大屏。Shadow DOM 隔离的是编辑器界面，不是它修改的宿主主题。

腾讯云全量 extra 样式还包含大量 .t-* 组件选择器和 Starter 页面类名，本轮输出中有 227 个非许可根规则（包括非根样式规则）。不应将整个 CSS 当任意可执行样式直接导入生产。这也解释了截图中的腾讯云并非单纯换品牌色。

### 3.2 实测隔离编辑器 + 宿主单写入器（正例）

使用两个不同 origin 的隔离测试页面：编辑器选择腾讯云，NDS 宿主 CSS、状态和存储完全不变。然后从实际下载的 CSS 解析根属性，仅接受有限的六个代表性 Token，拒绝 227 个非许可根规则，生成 NDS admin 作用域的 CSS。测试脚本将它合并到原有唯一 `nds-theme-stylesheet`，不挂载官方生成器到生产宿主。

| 实测项目 | 结果 |
|---|---|
| 两 origin 主题状态与 localStorage 隔离 | 通过 |
| 中后台 CSS 实时变化 | 6 个代表性 Token 被实际应用，包含中性色、成功色、字号、圆角、尺寸、阴影；品牌色继续由现有 NDS 引擎控制 |
| 圆角/字号/组件尺寸 | 6→12px / 14→12px / 32→30px |
| 连续主题预览 | 20 次，始终仅一个 NDS 主题 style |
| 进入大屏 | 对所采样 7 个 Token，修改前后全部一致（包括背景、主色、成功色、字号、圆角、尺寸、阴影） |
| 返回中后台 | 已应用的预览继续有效 |
| 取消编辑 | 原主题与存储恢复，官方 style 节点为零 |
| 页面错误 | 0 |

**证据范围：** 上述是实际生产副本中的可行性夹具，并非完整的 NDS ThemeStudio 已上线。仅验证有限 Token 子集和明/暗 CSS 序列化，实际渲染路径验证了浅色中后台—大屏—返回与取消；未验证每个 Token 的安全导入、全量暗色切换、完整 CSS/JSON 双向、跨设备同步、用户权限、全部插件或原生 Mac/Windows。因此不将 241 个 Token 或五类全部控件都标为已集成。两次阴影校验过严拒绝合法 px 值的试验原始日志保留，修正限定值语法后通过，而非放宽允许任意 CSS。

## 4. 推荐产品形态

区分产品级的 capability（决定构建/加载哪些功能）与路由级 shell（决定此刻的主题边界）。

| 产品形态 | 构建/默认能力 | 运行时 |
|---|---|---|
| admin（中后台） | Admin ThemeStudio 开启；官方五类参数可配置 | 可实时编辑、预览、取消、保存和导出；优先使用官方默认/腾讯云预设 |
| screen（大屏） | 默认不加载 ThemeStudio 或官方挂件 | 固定大屏方案与字号/尺寸，保留 1920×1080 缩放/流式 HUD；以后确有需求才单独定义 ScreenTheme |
| hybrid（混合产品） | 共用 NDS 基座，ThemeStudio 按需懒加载 | Admin 路由允许编辑和应用；Screen 路由关闭编辑入口，禁用 Admin 主题作用域，返回恢复 |
| blank（登录等） | 不加载 ThemeStudio | 可按产品决定是否继承发布的 Admin 默认主题，不继承未保存草稿或已登出用户偏好 |

不需要为不同产品维护两套代码，也不需要把大屏主题从当前 framework 中拆除。产品级能力配置建议独立于 UI 用户设置，不允许普通用户修改产品类型。

## 5. 设计与代码落点

### 5.1 界面与核心职责

1. 保留当前「页面配置」：布局、显隐、侧栏、标签、浅深模式、快速品牌色。
2. 增加「主题设计」入口：在 Admin 复用官方五类设计面板（参考其浮动工具条、右侧参数区域），与简单设置共用同一个状态，不复制第二套品牌选择逻辑。
3. 将官方颜色算法、Token 元数据、预设 CSS 中的许可 Token 提炼为纯数据/纯函数，面板只发出结构化变化。上游 MIT 代码素材保留许可。优先使用项目既有 TDesign Vue Next 1.21.1，一套组件 runtime；避免把原包内置 Vue/TDesign 再装进宿主。
4. 设计器支持未保存草稿、实时预览、撤销/恢复、显式保存与取消。进入大屏时编辑器不再渲染；草稿不应用于大屏，也不自动写入已保存配置。返回 Admin 可以恢复草稿或显式取消。

### 5.2 主题域模型

概念设计（非当前已存在 API）：

```ts
type ProductKind = 'admin' | 'screen' | 'hybrid';

interface AdminThemeProfile {
  schemaVersion: 1;
  presetId: 'tdesign-default' | 'tencent-cloud' | string;
  brandInput: string;
  brandStrategy: 'retain-input' | 'recommended';
  palette: PaletteParams; // 颜色、中性色关联、功能色
  typography: TypographyParams;
  radius: RadiusParams;
  shadow: ShadowParams;
  density: SizeParams;
}
```

现有 StyleConfig 14 项保持兼容，AdminThemeProfile 单独扩展。选择官方预设再叠加个性化值，输出明/暗两套已解析 Token；所有消费者（TDesign 原生组件、业务组件、图表、插件）都从这个解析结果取值。

固定的大屏配置不应引用 AdminThemeProfile。它可以有独立的 ScreenThemeProfile（例如固定深色、图表霓虹色、高对比、屏幕缩放等），但当前阶段不需要开放大屏编辑器或存储。

### 5.3 作用域及单写入器

```css
:root[data-active-shell="admin"][theme-mode="light"] {
  --td-radius-medium: 12px;
  --td-font-size-body-medium: 12px;
}
:root[data-active-shell="admin"][theme-mode="dark"] {
  --td-radius-medium: 12px;
  --td-font-size-body-medium: 12px;
}
```

宿主根据路由决定 active shell，最好在 route/boot 阶段同步而不是等页面挂载后才更新，以免闪烁或过渡期污染。增强现有 `nds-theme-stylesheet` 编译器，合并完整的 Admin Token；不新增另一个独立写入器。ScreenShell 仍持有自己的固定变量与弹层挂载点。Admin 弹窗可能 Teleport 到 body，故不能只在 AdminShell 容器写变量而遗漏弹层；使用宿主根 active shell 控制及必要的明确弹层挂载域。

图表改为消费同一 resolvedTheme 版本信号，而非仅监听旧 brandTheme/mode。插件 SDK 现有 shell.kind/themeMode 保持兼容；必要时新增只读主题快照/订阅，不让插件直接修改全局主题。对业务中硬编码的尺寸、颜色、字体和阴影逐项改用 TDesign Token / NDS 业务 Token，保证调节实际可见。

### 5.4 存储和 CSS 导入导出

优先级建议：版本固定的官方基线 → 已发布应用默认 → 用户已保存偏好 → 本次临时预览。仍按 appId + basePath + user/guest 隔离。初期沿用本地 Adapter（现阶段 A），预留服务端 C 的版本、租户/应用 ID、用户和发布权限；不因主题功能引入真实 RuoYi 权限联调。

导出两个产物：
- `theme-profile.json`：参数、预设、算法版本、schemaVersion，可编辑/迁移/回放的唯一持久化真源。
- `admin.theme.css`：经校验的明暗两套 Token，带 NDS Admin 作用域，不读取运行时 DOM 草稿；下载 Blob。

如果支持官方原始 CSS 导入，只提取允许的 `--td-*` 命名 Token，使用固定版本的白名单和按类型的校验/边界、颜色/尺寸函数及别名依赖图（循环检测）。拒绝 URL、@import、非法选择器、未知 Token、任意 !important 及远程引用；不要用正则直接拼接和执行第三方 CSS。对确有业务价值的腾讯云组件级差异，另行静态审查、按宿主组件规范封装，不允许任意额外 CSS 越过现有 UI 审计。

## 6. 如何落地、如何验收

**建议分四步，不推倒已完成的 v1.1。**

| 步骤 | 目标与交付物 | 验收门槛 |
|---|---|---|
| 1. ThemeProfile / TokenCompiler | 版本化模型、官方默认/腾讯云纯 Token、完整五类 registry、明暗输出、导入/导出器、单写入器 | 旧14项配置升级不丢失；预设/CSS/JSON 往返；非法输入及 CSS 注入负例；作用域通过 |
| 2. Admin ThemeStudio | 复用官方功能布局，增加浮动/设置入口；草稿、实时、撤销、保存、恢复 | 5 类参数在实际按钮/卡片/表格/表单/弹窗生效；主参数/色阶/图表同源；可导出，恢复正确；初始不加载编辑器模块 |
| 3. 三产品形态及插件隔离 | Admin、Screen、Hybrid；Screen-only 不打入编辑器模块；混合按 shell 加载/释放；自动退出编辑器 | 混合 Admin→Screen→Admin 完整恢复；大屏所有核心 Token、弹层、地图/图表、字体、布局不变；切号/登出/导入错误无串扰 |
| 4. 产品验收 | 现有 v1.1 的布局与深色反馈不倒退 | 1440/1920/4K、窄屏、系统主题、20轮快速编辑、style/监听器/图表释放；M1–M5（20/100轮）、生成应用、Windows/Mac原生和 CI；后续再做服务端主题 C |

## 7. 本次试验文件

证据目录：[v3-theme-generator-20261224](../verification/v3-theme-generator-20261224/)。原始试验脚本、日志曾作为独立证据包交付；仓库保留经核对的合成浏览器结果、导出 CSS 与截图。

- `official-theme-export.css`：真实官方组件导出的 CSS 证据，**不要直接全量引入 NDS 生产**。
- `nds-admin-scoped-preview.css`：六个代表性 Token 的隔离预览 CSS，仅概念验证，不作为生产主题文件。
- `direct-embed-results.json`、`scoped-results.json`：真实浏览器采样数据。
- `official-generator-radius.png`：官方挂件在 NDS 隔离副本工作，圆角已调至 12px；红色品牌与腾讯云面板显示的冲突也可见。
- `probe.log`、`scoped.log` 及试验脚本：验收与复现证据。实验复用现有构建，没有创建正式功能分支或改用户当前预览。

**最终判断：** 全量主题配置适用于中后台，且当前 NDS 架构具备可扩展基础。大屏不使用通用主题编辑器是正确的产品边界；混合产品的主题作用域和唯一写入器必须先实现，之后再追求官方五类控件的完整交互一致性。
