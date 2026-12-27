# NDS v3 官方主题升级与产品域适配契约

版本 v1.0 · 2026-12-25 · 首次建立升级入口、依赖组合锁、实际发布包对照及差异登记。

## 为什么不直接在宿主加载官方挂件

官方组件库、Token 名称和语义、预设、色板算法是设计系统的上游契约。官方生成器的 Web Component 会写入全局样式和自身 localStorage，并内置另一份 Vue/TDesign，直接在宿主加载会破坏 NDS 的账号、草稿、路由及大屏隔离；它的 npm 发行物也没有独立公开纯编译 API。因此仅把它作为开发期真实参照，不将其 JS/CSS 加入产品运行时。现有纯算法适配调用同一 tvision-color，六份纯映射数据直接来自官方源码；源指纹和浏览器行为门禁防止适配漂移，不承诺任意上游版本自动兼容。

当前组合（npm registry 实际 latest 核对 2026-12-25）：
- [@tdesign/theme-generator 1.3.0](https://www.npmjs.com/package/@tdesign/theme-generator/v/1.3.0)，仅 devDependency。
- [tdesign-vue-next 1.21.1](https://www.npmjs.com/package/tdesign-vue-next/v/1.21.1)，运行时唯一组件库。
- [tvision-color 1.6.0](https://www.npmjs.com/package/tvision-color/v/1.6.0)，精确固定共享算法。
- [上游源码固定提交](https://github.com/Tencent/tdesign/tree/67926e56762fd90965f116495ec987fd23ca2144/packages/theme-generator)。发行包与源码是两个独立证据；不把源码 HEAD 自动认作发行版。

`packages/theme-core/src/official/upstream-lock.json` 锁定版本、JS/CSS SHA-256 与八份源码指纹；pnpm-lock 锁定依赖树。生成器不作为业务组件库或远程插件的 shared 依赖。

## 每次升级怎么做

1. 在独立工作树，从仓库根目录执行 `pnpm install --frozen-lockfile`。Node 22.22.x、pnpm 10.29.2，需安装 Chrome（可用 NDS_TEST_EXECUTABLE 指定 Chromium 路径）。先执行 `pnpm theme:upstream`，验证当前锁和实际发行包，不依赖历史快照的自我比较。
2. 阅读目标版本官方发行说明；仅在候选工作树使用 `pnpm add -D -E @tdesign/theme-generator@<版本>`、`pnpm add -E tdesign-vue-next@<版本> tvision-color@<版本>`。锁文件变化须审查。下载/checkout 官方对应源提交，确认发行身份。
3. 执行 `pnpm theme:upstream:candidate --source <官方仓库>/packages/theme-generator/src`。输出 `test-results/theme-upstream/report.json`（新增、删除、值/引用变化、组件规则、包/源码指纹、大屏映射缺失），`candidate-tokens.json`、两份实际发行 CSS、额外规则清单及六份官方映射数据。改名不能仅根据同值自动推断。若上游新增预设/调整挂件 DOM，候选脚本会失败，需要适配并重新验收。未传 --source 时仍核对 NDS 已复制映射指纹；升级必须传匹配源码。候选仅写 test-results，不直接更新产品或用户数据。
4. 逐项审查候选：采用官方基线和映射数据，核对新增/删除的可编辑 Token 白名单、尺寸/色板语义、组件额外规则作用域及新规则处置。按需修改纯算法适配；新增 Token 采用官方默认值。对历史用户配置做显式迁移或拒绝不支持版本，不静默丢字段。核对官方 CSS 及 NDS 独立导出，保留上次依赖组合、配置和 Git 提交供回退。更新 lock 的版本和指纹只在复核后进行。禁止通过换掉断言或扩大例外掩盖差异。
5. 重新执行 `pnpm theme:upstream`（应 zero drift）、`pnpm typecheck`、`pnpm typecheck:sdk`、`pnpm test:unit`、`pnpm build`、`pnpm test:theme:studio`、`pnpm test:theme:stability`。发行前再按现有产品矩阵说明验证 admin/screen/hybrid 独立构建、生成工程与 M1–M5；Windows/macOS/托管 CI 独立留证。本轮不打开或修改托管 CI，用户明确要求时再跑。
6. 仅在门禁通过、人工 review 且授权时推送。失败则保留候选报告并留在上一组正式版本，不能自动更新生产主题。上游新稳定版本监测只提醒，不自动升级。

## NDS 产品域和布局

- Admin：官方明暗/腾讯云基线 + 受控配置；`admin-token-registry.ts` 区分原始值、引用、解析值及实际编辑目标，面板读取当前基线与草稿，不重复静态定义语义值。字体字号与行高是两个独立操作。旧 v1/v2 profile 按原策略解析；旧动态行高在首次字号编辑时冻结当前值；显式行高操作把结果存入 overrides 并标记 frozen，再改字号不改变行高。v2 增加可选 frozen 标记；旧应用可能拒绝新版扩展字段，回退必须保留升级前导出。旧无 profile 的已保存非默认品牌按旧推荐策略迁移，新记录有 policy 标记，读取时不覆盖存储。
- Screen：`src/theme/screen.less` 只在 `[data-shell='screen']` 定义 `--nds-screen-*` 独立语义变量，再映射 8 个必要的 `--td-*`；未映射官方变量仍沿用组件库基础暗色值。自定义业务大屏通过此域覆盖 NDS 变量，而不是全局 :root。弹层挂载到 ScreenShell。升级工具检查 8 个映射目标仍存在。不得加载主题工作室或继承 Admin 草稿。
- Hybrid：现有单主题写入器、Shell 切换及卸载复用，优先验证同一页面的草稿 → Screen → Admin、浮层与用户隔离。
- 六种导航布局、递归菜单、路由、注册表、业务插件、Tab 与 ABI 归 NDS 管理，Starter 只是对照。结构尺寸变量和必要选择器留在 Admin 适配，不能将业务导航交给官方样例。升级检测菜单公开插槽、尺寸、选中/展开和分级缩进；现有稳定性测试覆盖六布局、明暗预设与动态导航。

## 已知有意差异（适用上游 1.3.0）

- 官方品牌色操作在部分序列会再生成未关联的中性色；NDS 保持独立中性色及恢复自定义值。实际官方 widget 的新增序列测试会记录灰阶及其语义引用差异，且要求 NDS 独立灰不变，其他 Token 不允许差异。官方取消中性色关联后的残留不照搬。
- 官方行高公式在字号后改、再切换明暗时可能按新字号重放；NDS 冻结用户最后明确设置的 16 项行高，保持草稿、导出、保存与刷新一致。首次字号改动不隐式设置行高，显式再次调整才重算。
- 腾讯云尺寸面板静态映射不同于其实际 CSS：LR/TB 的 xs(size-2 → size-3)、l(size-6 → size-7)、xxl(size-10 → size-8)，pop-padding s/m/l(size-2/3/4 → 字面值 0)，共 9 项。NDS 使用真正的有效引用，编辑后组件对应尺寸变化，而非面板误指的间距。
- 官方腾讯云 font-body-medium shorthand 指向 small；现有 NDS 对自定义字体/行高执行特定语义修复，保留默认官方基线。不将它误认作 Token 漏实现。
- 官方推荐策略切换可能丢失原输入；NDS 保留用户输入，以免反复切换漂移。官方静态字体色/语义色面板和真实 CSS 值若不同，NDS 显示活动语义 Token。
- 编辑控件稳定主题、底部跟随草稿、主题预览/保存/撤销、账号隔离、NDS scoped CSS、屏幕与业务插件边界是产品扩展；不得以官网挂件全局污染为测试目标。

每次上游升级必须重新核对这些例外，已修复的官方行为应撤除相应例外。未验证的新差异不能直接加入名单。
