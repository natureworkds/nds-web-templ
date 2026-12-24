# NDS v3 · TDesign 官方主题生成器完整功能复核与对齐实施计划

**版本 v1.0｜日期 2026-12-24｜状态：官方能力及当前工程差距复核，实施计划待确认。本轮不修改生产代码。**

## 1. 结论：必须按照官方契约重整主题系统，而不是继续补控件

用户指出的中性色缺少色阶及 Token 明细的问题属实。首版采用简化算法、全局比例和少量表单，具备五类主参数的初步能力，但不能视作官方完整主题编辑器。中后台应完整对齐官方 Web 版的预设、Token、映射算法、参数控件、交互及 CSS 导出；NDS 只在业务主题域、草稿保存、权限扩展方面增加自身能力。

以远端 [2fb9b0f2](https://github.com/natureworkds/nds-web-templ/commit/2fb9b0f2bf4ee3d76022ac83dcec68d39b1e575b) 为可回退基线。该版本三产品构建、主题隔离、M1–M5 已验证；此次未修改该提交及用户正在复核的云端页面。不要求引入 Mobile、MiniProgram、UniApp 编辑器。真实业务权限、AE 和插件契约保持不变。

## 2. 证据与版本基线

- [TDesign Web 主题配置文档](https://github.com/Tencent/tdesign-common/blob/develop/docs/web/theme.md)：主题 CSS Variables 五大类和 CSS 导出流程。
- [官方 npm 挂件 @tdesign/theme-generator 1.3.0](https://www.npmjs.com/package/@tdesign/theme-generator)：2026-12-24 重新查询 registry，当前版本 1.3.0；tarball SHA256 b641bb16f7e7a5f202254c8a2e07fad9217c5095a1f722d8391043f662bf7a99；MIT。
- [官方源码 Tencent/tdesign@67926e56762fd90965f116495ec987fd23ca2144](https://github.com/Tencent/tdesign/tree/67926e56762fd90965f116495ec987fd23ca2144/packages/theme-generator)：重新核对官方 main HEAD 一致。npm 未提供 gitHead，不宣称发行包与源码全量二进制完全相同；但实际 npm 挂件中 Default/Tencent Cloud 两套预设的 light/dark/extra 六份 CSS，与源码六份文件逐字节一致。
- NDS 当前锁定 tdesign-vue-next 1.21.1、tvision-color 1.6 系列，现有 Admin/Screen/Hybrid、Profile v1、单写入器、五类面板。
- **实际核验**：云端 Chromium 158.0.8127.0，在 1920×1080 隔离页面运行官方 npm 发行包，核对默认/腾讯云及明暗四状态色板，展开全部四个颜色分组，浏览五类面板，真实下载两份 CSS；另独立运行 NDS 生产构建，核对真实控件和同一批根变量。两次核验均 0 pageErrors。
- **边界**：未确认用户截图中在线 Starter 部署的确切插件构建号，先以已核验的正式 npm Web 挂件为可重复 oracle。当前复核是全量功能清点、四状态 Token 值对比、代表性交互核验，不冒充每个可编辑 Token 已完成实施验收；完整逐动作金标回归属于 P0–P5 的发布门禁。原生 Windows/macOS 未在本轮重验。

## 3. 全量 Token 和运行时差异

| 预设、模式 | 模式声明 | 共用根声明 | 根 Token 合计 | NDS 保存的原始快照差异 | 已定义 Token 浏览器计算值字符串差异 |
|---|---:|---:|---:|---:|---:|
| 默认浅色 | 129 | 114 | 243 | 0 | 44 |
| 默认深色 | 129 | 114 | 243 | 0 | 60 |
| 腾讯云浅色 | 125 | 112 | 237 | 0 | 0 |
| 腾讯云深色 | 129 | 112 | 241 | 0 | 0 |

四状态根 Token 并集 **243 个**。腾讯云浅色未定义并集中 6 项、深色未定义 2 项，NDS 基础库提供 fallback，不能将它们算成官方已定义值差异。运行时字符串不同不全部等于视觉差异（如 rgba/HEX 表示法或字体栈格式），但实际品牌色阶错误已经证实：

- 默认浅色官方 brand7=#0052d9，当前 NDS brand7=#366ef4；NDS 又将品牌色写入 brand8、原 brand8 写入 brand9，破坏十阶原始位置。
- 默认深色官方 brand8=#4582e6，当前 NDS 主色 #618dff；官方 brand1=#1b2f51，NDS #618dff20，语义 hover/active/light 也随之偏离。
- 原因是默认预设运行时只应用部分品牌覆盖，未以完整官方根快照编译；腾讯云初始根 Token 已一致，这是可保留的资产。
- 腾讯云 extra.css 除共用根声明外包含 **229 条非根 CSS 规则、241 个选择器分支**；官方真实下载亦有 229 条。NDS 目前因隔离考虑没有引入。根变量一致不等于组件皮肤和功能一致。

附件 243项根Token逐项对照.csv 逐项列出四状态官方源码、官方实际值、NDS 实际值、官方控制、差距和阶段。腾讯云229条非根样式规则审计清单.csv 是逐条选择器/声明的复核底表。

## 4. 官方五类面板的完整功能清单与差距

### 4.1 色彩（P1，第一可见实施阶段）

依据：[官方色彩面板、映射表](https://github.com/Tencent/tdesign/tree/67926e56762fd90965f116495ec987fd23ca2144/packages/theme-generator/src/color-panel)、[官方 core.ts 算法](https://github.com/Tencent/tdesign/blob/67926e56762fd90965f116495ec987fd23ca2144/packages/theme-generator/src/common/themes/core.ts)。

| 功能 | 官方 Web 挂件 | NDS 首版 | 对齐工作 |
|---|---|---|---|
| 主题色推荐 | 默认3色、官方推荐8色、场景4色，共15色；自定义卡显示HSV/RGB/HEX，TDesign ColorPickerPanel | 简单 HTML 色值输入；两个完整主题按钮 | 恢复15色、推荐弹层、颜色卡和官方选择器 |
| 生成策略 | 保留输入、智能推荐；区分输入、实际主色、色阶及模式 | 已有两选项，但旧近似映射 | 精确复用官方计算和实际主索引 |
| 品牌色阶 | 10阶；light/focus/disabled/hover/color/active 6语义行；点击色阶定位语义行，点击色块编辑映射色阶；断开/恢复 | 10阶、6行仅展示；不能单阶编辑/恢复；索引被改写 | 独立基础色阶、语义引用、显示值，按真实alias联动 |
| 中性色 | 14阶、自定义灰基色、关联主题色开关；解除关联恢复原灰基色；动态语义行并可修改 | 只有关联开关；无灰基色、14阶、语义表、单阶编辑，6%混色近似错误 | 完整恢复色阶/语义/编辑/恢复/持久化 |
| 成功、警告、错误 | 每组10阶和6语义行；基础色、色值复制、逐阶修改与恢复 | 三个基础色输入及重置，缺少30阶和18语义行 | 三组完全补齐；使用独立功能色算法，不能复用品牌索引 |

**中性色专项：** 官方 --td-gray-color-1 至 --td-gray-color-14。中性色有12个候选语义 Token（下列均带 --td- 前缀）：
bg-color-container-hover、bg-color-secondarycontainer、bg-color-secondarycontainer-hover、bg-color-component-disabled、bg-color-page、bg-color-container-active、bg-color-component、component-stroke、bg-color-secondarycontainer-active、bg-color-component-hover、component-border、bg-color-component-active。

官方不是写死12行，而是读取当前 light/dark stylesheet 的 var(--td-gray-color-N)，去除不引用该灰阶的固定值，按 N 排序。实际 npm 浏览器实测：

| 预设、模式 | 灰阶数 | 中性语义行 | 成功/错误/警告各语义行 |
|---|---:|---:|---:|
| 默认浅色 | 14 | 12 | 6 |
| 默认深色 | 14 | 12 | 6 |
| 腾讯云浅色 | 14 | 11 | 6 |
| 腾讯云深色 | 14 | 12 | 6 |

腾讯云浅色 bg-color-page=#ebeef2，是固定值，不引用 gray，因此官方过滤该行。不能为了齐12行强行关联。附件中性色12项语义映射.csv 提供四状态原始声明、对应索引、实际颜色、是否显示。

官方关联品牌色使用 Color.getNeutralColor；解除关联时用独立灰基色通过14阶功能色算法生成，明暗共享基础灰阶但语义映射各自依预设。样例 #0052D9：官方 gray1=#f3f3f4，当前 NDS gray1=#e4e9f1。NDS 6%混色只接受六位 HEX，默认预设 gray2/gray4/gray8 是短 HEX，实际只更新11/14阶。故这是算法和界面双重缺陷。

品牌色按官方规则：非腾讯蓝由 tvision-color 计算基础十阶及实际主索引，暗色反向并取第6阶；腾讯蓝使用官方专用暗色十阶和主索引8。功能色独立计算十阶，语义保持实际预设映射。覆盖一个色阶应影响引用它的所有语义，并可恢复原算法。

**官方自身的显示瑕疵要单独登记**：腾讯云浅色 brand-color-disabled 实际引用 brand2=#aacfff，官方界面却标为 brand3；腾讯云深色实际主色为 brand5=#2684ff，界面标为 brand6。建议以官方真实 CSS/计算值为准，准确显示实际引用；不为像素复刻而复制语义错误。此项应列为明确、有依据的行为差异。

### 4.2 字体

依据：[font-panel 配置与组件](https://github.com/Tencent/tdesign/tree/67926e56762fd90965f116495ec987fd23ca2144/packages/theme-generator/src/font-panel)。

1. 字号：五个预设（超小、小、默认、大、特大）和自定义状态，共16个字号 Token：link 3、mark 2、body 3、title 3、headline 3、display 2。阶梯模式按相同字值分组编辑；Token 模式逐项调整。默认 body-medium=14、headline-large=36、display-large=64px；超小为13/28/48px，不是全局加减偏移。
2. 行高：16个对应行高 Token。固定模式 font-size+N，五档2/4/8/12/16px，自定义1–99；递增模式 font-size×N，范围1–5、步长0.5、默认1.5。实际重算时机与编辑先后顺序按官方 oracle 验收。
3. 文字色：text-color-primary/secondary/placeholder/disabled/anti/brand/link 共7项，原生颜色选择可调整透明度，颜色更新联动预览。
4. 当前 NDS 只有字号整体偏移和字体族选择，不具备上述字号两模式、独立行高和文字色编辑。字体族是 NDS 扩展（不是官方 Web 主参数的独立控件），若保留，放在明确的 NDS 扩展区，不代替官方功能。

### 4.3 圆角

依据：[radius-panel](https://github.com/Tencent/tdesign/tree/67926e56762fd90965f116495ec987fd23ca2144/packages/theme-generator/src/radius-panel)。

官方6项 small/default/medium/large/extraLarge/circle。标准五档：
- 全直角 [0,0,0,0,0,50%]；
- 小圆角 [1,2,4,6,8,50%]；
- 默认 [2,3,6,9,12,50%]；
- 大圆角 [3,4,8,12,16,50%]；
- 超大 [4,6,12,18,24,50%]。

5个普通圆角可单独编辑，circle=50% 禁止修改；显示圆角形状、适用组件与自定义状态。radius-round=999px 是根基线，不属于直接编辑项。当前单 medium 滑块近似派生，缺全部详细列表与逐项调整。

### 4.4 阴影

依据：[shadow-panel](https://github.com/Tencent/tdesign/tree/67926e56762fd90965f116495ec987fd23ca2144/packages/theme-generator/src/shadow-panel)。

官方五档超轻、轻、默认、深、超深，以及自定义状态；3级 shadow-1/2/3 分别为 hover、下拉组件、提示/弹层，各档由官方多层数组组成。编辑器支持增删阴影层、x/y偏移、模糊、扩散、RGBA/透明度；预览实际阴影。当前只是一个全局强度选择及单层公式，不能独立等级或阴影层。应复用确切预设表并建立结构化阴影层 schema，不能允许任意 CSS 字符串直接写入。

### 4.5 尺寸

依据：[size-panel](https://github.com/Tencent/tdesign/tree/67926e56762fd90965f116495ec987fd23ca2144/packages/theme-generator/src/size-panel)。

16个基础尺寸 --td-size-1 至 --td-size-16（可视图示和值）；五个语义组共39行：组件大小11、上下边距7、左右边距7、弹层边距5、组件间距9。点击语义行实际修改其关联基础 size-N，共用同一基础值的其他语义组同步刷新。例如 comp-size-m 与 comp-margin-xxxl 同引用 size-10，不能维护两个数值。腾讯云某些 popup padding 为固定值，须记录预设实际规定，不用强制引用覆盖其意图。当前 NDS 仅一项密度百分比，无基础显示、逐个 Token 编辑及关联联动。恢复官方五组示意和尺寸编辑器。

## 5. 官方外层交互、样式与导出

依据：[FloatDock](https://github.com/Tencent/tdesign/tree/67926e56762fd90965f116495ec987fd23ca2144/packages/theme-generator/src/float-dock)、[PanelDrawer](https://github.com/Tencent/tdesign/tree/67926e56762fd90965f116495ec987fd23ca2144/packages/theme-generator/src/panel-drawer)、[wc-entry.ts](https://github.com/Tencent/tdesign/blob/67926e56762fd90965f116495ec987fd23ca2144/packages/theme-generator/src/wc-entry.ts)。

- 官方浮动 dock（居中，距底24px）可拖动；主题推荐、主参数调节、可选页面设置、下载、恢复默认且有确认。右侧348px抽屉：顶部预设标识、左侧纵向5个图标，右侧268px参数区域可独立滚动。官方<=960px隐藏生成器。
- 官方Web为两个完整预设 TDesign Original/腾讯云，切换加载 light/dark/extra、重置旧配置并刷新面板，而非只修改品牌色；生成器随宿主 theme-mode 更新。
- 官方通过 custom-theme-options、custom-theme-tokens 两个全局存储键与 custom-theme、custom-theme-dark、custom-theme-extra 全局样式节点工作。Web 下载 theme.css 由 light/dark/shared root 三块及额外样式组成。Shadow DOM只保护挂件UI，不保护宿主全局样式；直接装入NDS已实证污染大屏。
- NDS 的业务扩展（草稿/撤销、显式保存、取消、app/basePath/user隔离和单写入器）应保留，不把它们混成官方恢复默认。新增两个导出：①官方 theme.css 完整可移植导出，注明不得原样导入hybrid；②NDS admin.theme.css 同数据但按Admin作用域并审查可信的额外规则。JSON v2 保持唯一可再次编辑配置，任意CSS不作为用户输入。

## 6. 方案选择：复用官方 MIT 源码，不再近似重写

| 方案 | 评价 |
|---|---|
| 原样在 NDS 宿主 import npm Web Component | UI 与功能接近官方，但会写全局DOM/storage、内置第二套Vue/TDesign，已证实会污染Screen。否决。 |
| 独立 iframe 用官方挂件、导出桥接 | 作为金标准参照很好；用于正式宿主时全屏dock/弹层定位、跨域桥、实际页面实时编辑复杂，且先前NDS品牌写入器仍可能抢占。只作隔离复核页。 |
| **复用官方源码的面板、配置表、算法、SVG，适配读写层** | **推荐。** 统一现有Vue/TDesign运行时，避免自行近似设计。将官方直接读写DOM/storage逻辑替换为受控ThemeContext接口，并让预览状态、语义和编译器只有一个来源。 |

设计细则：

1. 锁定发行包与官方源，版本化 Registry（243根 Token、编辑映射、基础色阶/语义、明暗、官方预设与证据SHA），自动生成配置表。
2. Profile v2 记录 presetId，品牌输入/策略/各组色阶覆盖，灰基色/关联状态及功能色，字号档位/覆盖、行高公式、文字色/alpha，圆角档位和独立值，阴影层数组，基础尺寸覆盖；所有数据均有 schema 与类型边界。由“预设→参数→色阶/语义→覆盖→解析Token”单向编译。默认同样应用全部官方值，不只覆盖品牌色。现有14项 StyleConfig 兼容，v1 的已保存自定义迁移为显式差量，并测试旧配置、刷新、账号切换、失败写入，不悄悄丢用户偏好。
3. 拆分 ThemeStudio 入口为官方 dock、预设、五类独立面板、共用控件。复用官方组件和图标，隔离编辑器自己的私有组件样式与 Teleport 容器。TDesign 1.21.1 宿主不引入第二套Vue/TDesign；官方样式中含私有 .t-* 与 :deep，须在隔离编辑器皮肤中审查，不能通过规避保护目录绕过 ui-audit。
4. 对腾讯云额外229条进行正式评审：可信静态规则用CSS AST做Admin scope前缀/模式限定，保持语义和级联，覆盖用户授权的Admin弹层；拒绝任意外部CSS、URL、@import等。与 NDS 无对应的示例页面选择器，登记N/A或正式组件适配；不能静默删除后称官方一致。其原始规则可以保留于官方导出，NDS生产导出只应用审查通过规则。
5. Admin提供完整官方能力；Screen-only无编辑器chunk、不使用Admin主题；Hybrid切换路由前设置正确作用域并取消未保存草稿，返回已保存值。插件、图表和原生TDesign读同一resolved tokens；不改变AE、权限、API和插件架构。

## 7. 分阶段实施清单（复核通过后才动代码）

| 阶段 | 工作与关键文件 | 产物与验收门 |
|---|---|---|
| P0 官方基础引擎 | 锁定上游资产、数据表/算法；重整 src/theme/admin-profile、admin-compiler、palette、admin-state、storage，明确 raw value/alias/resolved value，建迁移、白名单与测试oracle | 四预设/模式下官方已定义根Token分别 243/243、243/243、237/237、241/241；CSS/值语义归一；无未解释差异；禁任意CSS、非法类型、别名环；旧14项和Profile迁移通过。**不通过不得继续补UI。** |
| P1 色彩完整（优先） | 官方15色/色卡/原生选择器；品牌10阶及6语义；中性14阶、灰基色、关联及12候选语义；三个功能色各10阶/6语义；改阶、复制、断开、恢复及同步色值 | 中性按四状态 12/12/11/12 行对齐；54基础阶逐值与官方对照；15推荐色×2生成策略×2模式及自定义极值；单阶编辑/关联和解除关联/恢复/暗模式/切换预设实际对照，不能写死映射。上游标签瑕疵以CSS正确映射为准并登记。 |
| P2 字体完整 | 官方FontSizeAdjust、LineHeightAdjust、FontColorAdjust、官方数据；16字号两编辑模式、16行高两规则、7文字色及alpha；字体族额外入口 | 5×16档位值、阶梯联动/单项、行高参数与重算次序、7颜色透明度及实际文字/图表预览；不再用近似字号偏移。 |
| P3 圆角/阴影/尺寸 | 独立 RadiusPanel/ShadowPanel/SizePanel、共用 SizeSlider/SegmentSelection；5档和逐项圆角、circle锁定、5档3阴影及层编辑、16基础与39语义组 | 5×6半径表、锁态/单调；5×3阴影数组、增删层及RGBA；39组映射与16基础更新（共享索引时其他组同步）；真实按钮、表格、表单、弹层与尺寸变化。 |
| P4 视觉与导出 | 官方dock、纵向tab、348px抽屉、预设标示、拖动、恢复确认、下载；腾讯云229条规则逐条审查与Admin化；官方CSS/NDS CSS/JSON导出 | 1920/1440两分辨率、<=960策略、组件样式同fixture验证；229规则全部标识通过/无对应N/A/阻塞；官方CSS包含完整原始3块及额外规则、NDS输出不越域、JSON往返和原生弹层。 |
| P5 工程验收 | 保留原StyleConfig、6布局、深色侧栏与折叠、用户隔离；图表、插件、AI弹层；Admin/Screen/Hybrid、生成应用/子路径、存储与生命周期 | SDK/host typecheck、unit、governance、SPA/plugin build；全套逐项主题测试、theme stability、M1–M5、20轮主题切换、100轮编辑/装卸，大屏核心及全量相关Token、弹层/地图/图表不变；zero pageErrors、无残留style/observer/listener；Windows/Mac/CI单独标记。 |

**每阶段闭环后单独提交。** P0 确立官方值和映射判定契约，P1 优先解决用户看见的色彩差距，再逐章推进 P2–P5。没有未解释的官方能力缺项，才称“官方一致”。

## 8. 最终验收方法与停止条件

- **值对齐**：以真实官方发行包导出和 DOM 计算值为金标准，原始值、alias、resolved 值分别断言；允许经审核的等价语法归一，不允许把不同颜色认作相同。对官方未定义的fallback Token、上游标注瑕疵与NDS额外功能分别登记。
- **功能对齐**：所有官方预设、调节入口、面板、色阶、字号模式、行高、透明色、圆角逐项、阴影层、尺寸联动、恢复和导出逐项测试。只显示不可编辑或输入无效视为失败。每项须有UI动作、实际Token差异、页面效果及重开/刷新后的证据。
- **视觉对齐**：固定同一浏览器、字体、分辨率及参数，官方发行包为黄金截图，控件次序/几何/文本/边距/图标/弹层/滑块/hover同对照；不要求NDS真实业务示例与官方销售示例逐像素相同，相同TDesign组件fixture必须保持一致。
- **业务不回退**：Admin改动不污染Screen；Screen-only不打包编辑器；Hybrid路由返回恢复已保存配置；一个样式元素、旧权限/AE/API/SDK/AI及插件装卸不变。冻结AE rc.1，禁止升级依赖掩盖差异。
- **导出安全**：两个CSS用途明确，JSON可回放；非法token、值、任意CSS、未知版本、存储失败、跨用户串扰等负例。可信TCloud规则用静态审查，非根样式不自动从用户文件执行。
- **签收约束**：P0–P5分别记录命令、退出码、版本、失败证据、截图及逐项 PASS / 业务扩展 / 上游已知瑕疵 / 未验 / 阻塞，不能把构建、截图或一次UI成功等同于全功能官方一致。

## 9. 交付

- 243项根Token逐项对照.csv：四状态官方声明/实际值/NDS实际值与功能差距。
- 中性色12项语义映射.csv：四状态真实引用、值和显示规则。
- 腾讯云229条非根样式规则审计清单.csv：所有选择器和声明。
- 隔离核验包：实际官方与NDS五类界面截图，逐Token采样JSON、实际官方下载CSS、源统计及实际操作结果。

**建议下一步：按 P0、P1 先交完整色彩对齐用于复核，其余四类与工具条按 P2–P5 完成闭环。不是只修中性色，最终五类官方功能完整覆盖。**

## 10. 补充：50项功能复核、真实操作与上游瑕疵

逐功能台账见 **官方50项功能逐项复核与验收清单.csv**。按当前实现分类：缺失23项、部分实现17项、明确不一致2项，其余8项为已有边界、扩展、差异、基线或不适用项。此分类不是简单的 UI 完成率，50项包含集成和NDS扩展契约；不能由此推算产品完成百分比。

除四状态、243根变量比较外，本轮在隔离真实官方发行包执行额外代表操作：

| 操作 | 观察到的真实结果 |
|---|---|
| 风信子蓝选择，智能推荐/保留输入 | 智能推荐 #0f95fb，保留输入 #0894fa |
| 中性色关联主题 | 默认14阶实际由原灰色表变为官方 Color.getNeutralColor 对应色表 |
| 中性色语义色块修改 | 编辑 gray1=#abcdef，同时 bg-color-container-hover、bg-color-secondarycontainer 真实变为 #abcdef |
| 字号特大档 | body-medium 17px、headline-large 47px、display-large 74px；Token模式列出16行 |
| 行高固定/倍数 | body-medium=14px 时，递增1.5得21px，固定+8得22px |
| 圆角超大档 | 4、6、12、18、24px、50% |
| 阴影超深档 | shadow-1/2/3 均切换到官方的3层阴影数组 |
| 尺寸语义关联 | 操作官方组件大小 comp-size-m 滑块，size10=32→33px，comp-size-m 与 comp-margin-xxxl 同步32→33px |
| 官方导出 | 两套实际 theme.css 已下载；根和229条额外规则完整统计 |

**上游行为异常（需要官方语义优先，而不是复制错误）**：在隔离干净默认主题中，开启中性色关联后关闭开关，官方发行包的14阶仍保持关联结果，未恢复初始灰阶；单阶编辑后触发色阶恢复，在本次实测中 gray1 仍为 #abcdef。独立重试记录同类现象，伴随官方打包脚本的 unexpected hex 信息。源码设计意图是保留独立灰基色并可恢复。在 P1 建立专门初始化/短HEX/解除关联/恢复测试，按预期真实恢复，明确记录与官方发行包该异常的差异；不要将两种“复刻到官方行为”与“符合官方语义”混为一谈。

第一轮自动化尝试在字体数字输入、后续面板因弹层未关闭出现探针失败，随后换独立干净页面复验字号档位、Token模式、行高、圆角、阴影和尺寸，实际观察如上。该失败不计入官方功能的通过，也不据此断言官方不支持直接输入；P0–P5 仍须完成全部每项输入/恢复/导出判定。详细原始结构化结果与差异表随附件保存。

**本次完整复核的界定**：全部50项功能归类、五类细分Token、4状态243个全量根Token及229额外规则已列齐，代表交互已真实核验。未通过的逐项操作用例不隐瞒，下一阶段须逐项补齐真实端到端证据后，才允许签收“官方完全一致”。无生产代码改动。
