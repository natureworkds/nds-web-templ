# NDS v3 Monorepo 渐进式架构升级与实施方案

**V1.4｜2026-12-27｜已确认实施方案（补充资源、外部导航、应用互为插件与 Shell 独立路由/主题域）**

基线：natureworkds/nds-web-templ / feat/v3-rebuild / [f5560e6127c351861888ee9299202ba17eba4a0a](https://github.com/natureworkds/nds-web-templ/tree/f5560e6127c351861888ee9299202ba17eba4a0a)。

本方案整合前期主题独立技术方案、Monorepo 与独立版本策略，落实最新顺序：**主题独立 → 布局与 Shell 独立 → 框架集成与发包验证 → 权限体系接入**。用户已批准按顺序实施并要求纳入统一资源能力。本方案为执行基线；阶段的实际完成情况由任务台账与验证证据记录。未经授权不推送、不发布 npm、不触发托管 CI。

## 1. 总体决策

NDS 从“复制模板源码创建应用”，逐步演进为“独立消费框架包、配置宿主、开发业务”。继续使用当前 pnpm Workspace 和单仓库治理；独立的是包职责、公共 API、构建产物、版本、发布周期，不是把工程拆成多个 Git 仓库。

**原则是增量升级，不是先推倒重来。** 现有根应用作为标准集成和回归宿主；首期不移动根应用到 apps/starter，不改变现行 Quasar 启动、AE 运行时、插件 ABI、Module Federation 共享集合或 AI 动作框架。只有已证明两个真实消费者确实需要公共宿主装配时，才将相关部分提取为 platform-runtime，避免先建空包和过多抽象。

五条不可变约束：

1. 一套 TDesign Vue Next 设计体系和组件运行时，官方主题组合依赖固定，禁止恢复 Naive/Ant/Quasar UI。
2. 单向依赖，主题、布局、路由、授权各自只有一个事实来源。禁止重复算法、双 Store、多个全局主题写入器。
3. 先主题和 Shell，最后接真实权限后台；前三阶段保留明确标识的现有演示/测试 Adapter，不把 demo 当成生产鉴权。
4. UI 与历史行为等价优先，功能优化另立任务。所有阶段要求官方对照、不同主题/布局、实际独立消费、插件和产品边界回归。
5. 独立包发布与业务应用部署分离；不自动推送、在线发包、公共 npm 发布或修改托管 CI。正式发布目标和权限另行确认。

## 2. 真实基线与改造重点

| 当前源码事实 | 风险 | 本方案处理 |
|---|---|---|
| 根 3.0.0，Workspace 已包含 packages/*、tools/* | 独立发布机制未建立 | 继续同仓，以包为单位 build/pack/version |
| 五个包独立 manifest，普遍直接导出 src/*.ts | 根仓 hoist/TypeScript 可能掩盖消费缺陷 | 独立 JS、.d.ts、公开 exports、clean-room 安装 |
| packages/scripts/src/commands/release.ts 使用 bumpp 全仓 bump 且默认 push | 独立包也被强行提升版本，可能误推 | 隔离旧命令，建立版本计划与发布审批 |
| src/theme 26 文件，studio/ 36 文件 | 编译已接近纯函数，但 UI/Store/DOM/存储耦合 | Core → Runtime → Studio 逐步抽取 |
| layout.ts 同时管理主题、布局、Tab、账号、Screen、持久化 | 主题与布局拆开容易变成两个写入器 | 统一设置适配器保留单记录兼容，运行时职责分离 |
| layout-registry.ts 和 use-menu-slicer.ts 已是能力表和纯函数 | 菜单显示无需为六种布局重写 | 原有功能等价搬迁，先测试再优化 |
| AdminShell 从 router.getRoutes()、PluginHost.activeMap 形成菜单，Header/Sider/Tabs 直接用路由和 Store | 普通项目不能独立使用；无法只替换菜单来源 | 核心 Shell 接 NavTree，导航由宿主注入 |
| ScreenShell 持有缩放、弹层根、AI 命令、返回 Admin | 复制组件可能丢隔离和生命周期 | 独立 Screen/Blank entry，应用命令走 slot/callback |
| auth.ts 演示账号；router/index.ts 只做产品限制；PluginHost 已注入权限与用户回调，动作分发检查权限 | 没有真实菜单/路由授权 | M4 接统一 Access Runtime；沿用已有 SDK 挂接点 |
| 生成器复制公共 src、SDK；tvision-color 范围 ^1.6.0 且不复制根 lock | 公共实现分叉和上游版本漂移 | M3 改依赖包、兼容清单和可复现安装 |
| Quality 当前 Ubuntu/Windows 质量矩阵，不发布 | 绿色历史 CI 不等于实际 tarball 消费 | 新增包消费与发布 Gate，保留现有质量工作流及运行授权 |
| directory-policy 已登记现有五包 | 新目录可能触发治理，如果绕过会失去约束 | 先更新职责、ADR、治理测试，再创建包目录 |

**历史验收，不是本轮测试结果**：f5560e61 近期主题整合已验证 41 单测、10 治理、两预设四态 964 根 Token、54 组主题文件、28 组 Dock 官方对照、89 组导航轨、80 组品牌/图标、74 组 Tab 滚动、六布局和三产品。稳定性有过旧路径观察异常，保留记录并同产物分段复跑通过，不能描述为单次命令从不中断通过。

前一次主题 Core 隔离包实验在 Linux Node 22.22.2/24.24.0 已证实 24 组编译、964 根变量、36 个导出产物与原实现一致，v1/非法/超限/过期导入通过。初次直接外置 tvision-color 在 Node 因其传递依赖 @material/material-color-utilities@0.1.2 extensionless import 失败；预构建固定色板依赖后通过。正式 JS/声明/许可证/浏览器、Runtime/Studio 验收仍待完成。

正式开工重新确认最新远端，冻结并重跑实际基线。固定 Node 22.22.2、pnpm 10.29.2、Vue 3.5.34、TDesign 1.21.1、Theme Generator 1.3.0（仅开发验证）、tvision-color 1.6.0、Vue Router 5.0.7、Pinia 3.0.4、Zod 3.24.4、AE vendor RC.1。不在拆分时同时升级依赖；历史旧 UI/alpha 文档仅作历史。

## 3. 目标工程结构

    nds-web-templ/
      packages/
        utils/                # 既有通用工具
        hooks/                # 既有组合函数
        scripts/              # 既有作者命令工具
        uno-preset/           # 既有样式预设
        plugin-sdk/           # 既有插件契约
        theme-core/           # M1 纯引擎
        theme-runtime/        # M1 主题事务、域、Vue 适配
        theme-studio/         # M1 可选编辑 UI
        shell/                # M2 布局、admin/screen/blank
        platform-runtime/     # M3：有真实复用才抽取
        access/               # M4：统一授权和守卫
      src/                    # 现有标准宿主，阶段性保持
        adapters/             # 应用层薄适配器
        boot/
        features/
        router/
        ...
      examples/               # 最小独立 Vue/Node/产品 consumer
      tools/create/           # 生成源码薄壳与版本化依赖
      config/ docs/ scripts/ tests/
      package.json
      pnpm-workspace.yaml
      pnpm-lock.yaml

目标而非一次性创建。现有根应用可保持至 M3 完成。以后确有必要才移动至 apps/starter，单独验证 Quasar 路径、AE vendor、patch、生成器、测试、CI 和治理目录。

### 3.1 依赖关系图

    普通 Vue/Node 消费者 ← theme-core
                         theme-runtime ← theme-studio（可选）
                               ↑
    NDS 应用 → 宿主装配 → shell（admin/screen/blank）
            │       ├─ plugin-sdk / PluginHost（现有）
            │       └─ AE（冻结、保持独立仓库）
            └─ 应用 AuthAdapter → access（M4）
                                      └─ 授权菜单/路由/动作 → 宿主

源码依赖方向：Runtime Admin → Core；Studio → Runtime/Core；Shell 仅消费 CSS Token、公开主题只读端口或 props/slot，不直接导入 Studio、PluginHost、AuthStore、业务页面；Host 负责组合这些包。Core 不知道 Vue/DOM/业务、Runtime 不知道布局路由、Access 不依赖 Shell。Screen 独立入口不会通过 barrel import 引入 Admin 编译器或 Studio。

### 3.2 职责与 API

| 包 | 应当拥有 | 禁止拥有 | 拟公开面 |
|---|---|---|---|
| theme-core | 预设、模型校验、Token 编译、语义、迁移、CSS/JSON 与调色板 | Vue、DOM、localStorage、Host | createPreset / parseProfile / compileTokens / exportThemeFile |
| theme-runtime | mode/profile、草稿、撤销、提交、scope、style owner、dispose、Vue 注入 | 菜单、路由、身份认证、Host Store | /admin、/screen、/vue、screen.css |
| theme-studio | Dock/五类参数/文件 UI、稳定编辑器样式 | 直接写存储、重复算法、注册第二 Vue/TDesign | ThemeWorkbench、事件/配置、独立 CSS |
| shell | 6 布局能力表、菜单切片、Header/Sider/Tabs、三 Shell、Layout Controller | 执行业务权限、读宿主 auth/router 私有状态、导入 Studio | /admin、/screen、/blank、NavTree、LayoutConfig |
| plugin-sdk | 现有 Manifest、PluginContext、types/testing、动作/事件契约 | 重写 Host、直接调用 IAM | 保留 . 与 /testing |
| platform-runtime（视实际） | 简洁组合 PluginHost、服务与生命周期端口 | 硬编码 demo、绑定 Quasar、业务页面与权限 API | 最少 createNdsRuntime / dispose |
| access（M4） | 只读授权快照、can、授权路由 grant、生命周期 | 自己处理 IAM 登陆协议、后端数据鉴权、执行任意 JS | AccessSnapshot/AccessPort/AccessRuntime |
| 应用 | 身份、配置、导航、真实服务、品牌、业务模块、Adapter | 复制公共包源码、直接读写私有 Store | 通过公开 API 和明确配置 |

### 3.3 状态与资源事实源

| 资源/状态 | 单一所有者 |
|---|---|
| 主题 saved/draft/dirty/revision/mode/brand、动态样式节点、RAF、媒体查询 | Theme Runtime |
| 布局 Config、折叠、Tab、筛选及固定行为 | Shell Controller |
| route registry、真实导航、业务插件装卸与动作分发 | Host Router/PluginHost |
| 品牌、用户显示、AI/帮助/退出/产品切换入口 | 应用，经 slot 和事件注入 |
| appId/basePath/userId/tenantId、当前 domain | Host session adapter |
| 旧 flat StyleConfig + theme profile 同一记录 | Host Settings Adapter |
| 企业权限与实际数据范围 | 后端；前端 Access 仅读可信快照（M4） |

不把整个路由器或 Pinia 透传进库。当前兼容 Store 可以暂作 facade，所有调用委托新 controller，不能双写，迁移完成后删除无用代理。

## 4. 简洁编码与公共契约原则

- 移动先于重写。已有 sliceMenuTree、compileAdminTokens、registerNdsRoutes 等纯函数或明确逻辑可原样抽取，先冻结断言；避免简单函数写成 Factory/Manager/Service 多层套娃。
- props/slots/emits 优先；仅跨多个组件共享的状态使用 provide/inject。不要全局 Event Bus 或庞大动态配置注册中心，不增加无真实复用的 package。
- 公共入口少、类型明确；禁止 any、跨包 src 深层 import、相对路径向根 src、循环依赖、所有内部类全量 barrel export。一个职责只有一个实现，第三处同语义重复按 AR-03 评估。
- 执行现有 AGENTS AR-01–09。手写源码目标 200–300 行，超 300 评估、超 500 例外，禁止机械拆小或压缩格式。依赖治理通过自动检查并有负控制；增加目录需同步 directory-policy。
- 不借助代码移动改变用户熟悉的官方 UI/行为；确需修复已有问题单独 commit、有原始失败与复现。
- API 用真实消费者验证，而不是先为未来十种框架设计很多扩展点。ESM 为主；Core 可纯 Node；没有证据不声明全部 SSR/CJS/微前端多主题兼容。
- 基础包不包含菜单业务数据、安全凭据、后端地址、示例用户；UI/运行时资源创建者对应 dispose。未来权限适配从真实权限系统来的数据，不倒灌主题或 Shell。

最小候选接口（不是现有接口，定稿由 M1/M2 验证）：

    type ResolvedThemeMode = 'light' | 'dark'
    function compileTokens(profile: ThemeProfile, mode: ResolvedThemeMode): TokenMap
    function exportThemeFile(profile: ThemeProfile, kind: ThemeFileKind): ThemeFile

    interface ThemeRuntime {
      readonly snapshot: ThemeSnapshot
      subscribe(fn: (next: ThemeSnapshot) => void): () => void
      begin(): void
      change(patch: Partial<ThemeProfile>): boolean
      save(): Promise<CommitResult>
      undo(): void
      cancel(): void
      setScope(scope: ThemeScope): void
      dispose(): void
    }
    type NavTarget =
      | { type: 'route'; path: string }
      | { type: 'iframe'; resourceId: string }
      | { type: 'external'; linkId: string; open: 'same-tab' | 'new-tab' }
    type NavItem = {
      key: string
      label: string
      icon?: string
    } & (
      | { target: NavTarget; children?: never }
      | { target?: never; children: readonly NavItem[] }
    )
    interface NavigationView {
      readonly items: readonly NavItem[]
      readonly current: { path: string; routeName?: string; title?: string }
      navigate(target: NavTarget): Promise<boolean>
    }

hydrate 同步应用本地初始主题以防闪烁；save 允许异步以支持可靠的持久化，pending 和失败不能清除草稿。Shell 用 NavItem tree / activeRoute 状态与 navigate 方法，不绑定后端权限协议。宿主统一创建一次 theme/runtime、settings 和 shell controller，通过 Vue 注入；ThemeWorkbench 只在 Admin/Hybrid 的可选 slot 动态加载。

## 4.1 外部链接与 iframe 导航补充（V1.2，用户提出的边界）

- route、iframe、external 使用判别联合；group children 与叶子 target 分离。原有 group path 默认首个可导航叶子的行为由适配器兼容，禁止把外部 URL 当作 Vue Router path；若一个分组需要自带入口，由明确的组头交互/子项提供，不让 group 和 leaf 混淆。
- route 走现有路由/Tab/面包屑/权限；iframe 走受控内部容器路由（稳定 resourceId 对应可信注册表），支持单独标签/菜单高亮/关闭销毁、懒加载、刷新和错误降级；目标禁止嵌入时提示或提供已授权的外链，不绕过目标的 frame-ancestors/X-Frame-Options。
- external 由 Host navigator 打开同一窗口或新窗口；新窗口默认隔离 opener（noopener/noreferrer），不伪注册内部路由或额外 Tab。资源清单由应用提供稳定 resourceId/linkId 和允许来源，后端菜单仅选择已注册的 ID；可用受控地址注册策略接入动态菜单，但不执行任意代码。
- iframe 允许来源、CSP frame-src、sandbox/allow 权限最小化，不对同源未可信内容组合开放脚本与同源权限，不拼接业务 token 到外部 URL；如需跨域通信，明确 targetOrigin 并校验事件来源与结构；后端授权仍是最终边界。认证和资料共享不得因嵌套而默认授权。
- M2-01/03 定稿 NavTarget 与 Host navigation adapter；M2-05/06 模拟内部路由、合法 iframe/外链、无效 scheme/未知ID/重定向、嵌入拒绝、关闭资源、六布局高亮/Tab/search、普通与独立产品；M4-01/02/03 再以真实授权快照过滤可用 ID，测试越权/权限撤回与关闭 iframe。保持权限最后接入的顺序。

## 4.2 统一资源契约（V1.1 新增，贯穿 M1–M3）

**本地优先、远程可配置、失败可降级、安全可控。** 当前 AdminMenuIcon 是本地 TDesign Icons 语义映射；BrandMark 明暗/紧凑 Logo 和 Studio SVG 直接 import 本地资源，字体以系统栈为主，并没有统一远程 FontFace/图标服务。插件 manifest 已有 assetsBase、styles；allowedPluginOrigins 仅约束插件入口/样式，不能作为通用资源白名单，也不代表间接字体/图片已校验。现有 public/config.js 严格根字段没有 assetPolicy。

### 最小的稳定契约

- 资源使用语义 ID（logo.light、logo.dark、logo.compact、menu.dashboard、studio.color、font.brand），不让业务或后端菜单任意传 URL/HTML/SVG 代码。默认资源随包交付；应用可选择有限覆盖 ID，Theme/Shell 消费同一 resolver。先以轻量共享的资源模块实现，若两个实际包都独立消费，可独立 @nds/assets 子包；不新增服务层或复杂 Provider 链。
- 应用通过明确、版本化的 assetPolicy 注入：默认 local；remote/hybrid 只在部署明确启用时生效。允许列举确切 HTTPS/同源受控资源来源、base URL、资源清单版本、ID 到受信路径/类型/摘要（关键资源）和 timeout；拒绝未知字段、任意协议/凭据、路径逃逸、非授权来源、重定向至未知来源；与插件 allowlist/AE 认证域分离。
- 远程资源不是启动硬依赖：本地先渲染，有限时、去重、按需获取经过验证的实际内容；404/超时/格式错误/完整性不符/网络断开则保持本地资源，反馈脱敏错误；不携带业务认证凭据、不自动接公共 CDN。字体受控 WOFF2/FontFace，及系统 fallback；远程字体切换可追踪和取消，主题 profile 仍仅白名单 ID，不接受任意 CSS。图片/Logo 固定宽高、可访问名称；图标避免未验证 SVG inline 注入、mask/跨域 CORS 失败有 fallback。
- 缓存采用版本化资源清单及不可变 URL，限制体积、缓存条数和生命周期；用户/产品域切换及 dispose 取消异步、清理对象 URL/字体/监听器，避免旧资源再污染新主题；Screen 按产品能力只加载自身资源。离线/断网仍可使用包内与系统字体，不把本地资源替换为强制 CDN URL。
- 兼容现有插件 assetsBase，不扩展它为任意地址权限；插件资源独立归属、卸载回收；通用 resolver 不直接 import PluginHost，若后续需要插件安全资源入口，明确新增 SDK 的可选契约并验证 ABI。

### 分阶段验收补充
| 阶段 | 增量 |
|---|---|
| M1-05 | 明确资源 ID/schema/解析器，Theme Studio 使用本地默认与远程覆盖；字体加载/撤销及 fallback、恶意 URL/来源/超时/失败测试，默认无远程请求。 |
| M2-06 | Shell 通过同一 resolver 使用明暗/紧凑 Logo 和 menu semantic icons；六布局、图标尺寸、tooltip/无障碍、离线、不同主题下不抖动。 |
| M3-06 | 真实独立 pack + 普通 Vue/三类生成工程，企业 CDN 模拟双 origin / CORS、401/404、超时、非法跳转、版本升级回滚、/portal/ 路径与无外网；核验无凭据转发、无资源污染、Screen-only 不请求 Admin 资源。 |

三个阶段的 Gate 必须同时满足新增资源验收。第一阶段只提供必要契约及演示覆盖，实际企业资源地址和权限需由应用部署者配置，不进行真实第三方服务发布。

## 5. P0 准备及实施阶段

每阶段先提交范围明确的小变更、复跑必要回归，按测试证据决定下一步。任一必过项失败先保存诊断、回到本阶段修复。四阶段顺序严格，不并发实施权限改造。

    P0 基线准备
        ↓ G0
    M1 主题独立
        ↓ G1（主题等价、独立消费者）
    M2 布局与 Shell 独立
        ↓ G2（六布局、三产品、独立 Shell）
    M3 框架集成与发包验证
        ↓ G3（真实 tarball、生成器、插件、发布）
    M4 权限体系接入
        ↓ G4（真实鉴权、全覆盖回归）

注意：本方案 M1–M4 是新的阶段编号，与现仓历史 test:m1–m5 测试命令不是同一含义。

### P0 基线冻结、政策与发布规范（不搬源码）

- P0-01 核对 HEAD、分支、干净工作区、AGENTS/README/任务/ADR/目录政策，保护用户未提交修改。若远端不同于 f5560e61，先审查差分。使用独立工作树或 clone，不 reset、clean、force push。
- P0-02 冻结依赖/AE/SDK ABI，保存四态 Token、CSS、JSON、菜单/布局几何、旧 v1/v2/flat 合成夹具与现行构建证据。确认既有存量问题与新回归区分。
- P0-03 定稿包 DAG、公开面、治理目录、发布版本规范（见第 6 节），新增 ADR/阶段任务台账。仅准备，不发布、不改业务。
- P0-04 真实运行类型、单测、治理、构建、官方对照、布局/插件/产品关键验收；记录平台、版本、SHA、命令、退出码、日志。

**G0**：真实可重复基线、风险登记、版本组合冻结、当前修改范围清楚，才允许 M1。

### M1 主题独立（第一优先级）

目标：当前 NDS 功能与 UI 不变，普通 Vue/TDesign 工程可复用，Core 在 Node 中编译 CSS/JSON。不要同时重写六布局。

#### M1-01 纯 Core

迁出 admin-profile、admin-overrides、admin-compiler、admin-css、admin-typography、admin-token-registry、admin-theme-files 的纯部分及 official 数据、预设 JSON、许可证。剥离 config/style 的宿主类型和默认品牌依赖；文件输入用结构化 size/text 取代 DOM File 类型，Node TS 类型不依赖 DOM lib；图表调色板纯语义函数不引用 ECharts。

保留 schema v1→2、v2 frozen lineHeight、neutral、brand strategy、白名单和原 CSS 导出（官方 Web 与 NDS scoped）；稍后才考虑安全的 selector 参数化。真实官方生成器只作为 dev oracle，不进入生产。编译 ESM + .d.ts；验证已发现的 tvision-color Node 传递依赖问题，固定预构建色板方案、LICENSE/NOTICE/SBOM/指纹，浏览器与 Node 算法一致。

验收：精确四态 964 默认根 Token、229 条腾讯云额外规则分类、官方已登记有意差异、特殊 profile、64 KiB 文件上限与非法输入边界、无效 alias/非法值、字号/行高独立、品牌策略；pack → 独立空 Node consumer，Node 22/24、类型、CSS/JSON 对照、无 Vue/DOM/Host。

#### M1-02 Runtime 与宿主兼容

从 layout.ts 搬主题的 state、mode、profile、事务、media/RAF 调度、DOM 样式控制。color.ts 当前有模块级 latestProfile/pendingRAF 和固定 style ID；迁移为实例 controller，document 域只允许一个 owner，明确 dispose 恢复/删除自身节点、移除 listener/RAF/pending import。多个 Vue 根同时不同主题并未验收，先不承诺。

旧 layoutStore.hydrateForUser、setActiveShell、saveAdminTheme 等先用薄 facade，保持调用方兼容。旧 flat + adminThemePolicy + adminThemeProfile 单键保存；存储成功后提交，保存失败保留 draft；读旧数据不自动写，brandTheme 与 profile.brandInput 一致。不升 schema 3，不拆成两个 localStorage key。Screen 固定 dark 并清空 Admin CSS；Blank 保持既有规则。

**必须增加双标签与稳定 appId 验收**：
- 当前每个 tab 从内存写整条合并记录，源码推演显示 A 保存主题、B 布局修改可能覆盖 A，反向则覆盖布局。不是已实测浏览器故障；先对 f5560e61 与候选分别做同 origin/app/base/user 两页面 Playwright 测试，两个操作顺序、同字段冲突、dirty draft、快速切换/刷新。明确 patch 合并范围、可靠序列化与 stale 处理；storage event/普通 read-compare-write 不是锁。支持平台若不能可靠串行，显式阻止或警告不安全多标签保存，不宣称强原子跨 Tab。保持单记录回退兼容。
- 当原 VITE_APP_ID 缺失，仓库使用 VITE_APP_TITLE 作为 key 来源。迁移前 pin 原有效 app ID，展示标题独立；验证 /portal 与 /portal/ 规范化、不同 app/base/user 分离、必要时 tenant 隔离、读无写和向前向后兼容。新生成工程明确稳定 app ID。
- 挂载首屏前 hydrate，草稿关闭、切号、切域、设置互斥取消；异步导入用 scope/epoch/revision/brand gate，保存失败与过期回调不能改新会话。单一 style owner，dispose 可重入、无残留。

#### M1-03 Studio

搬 ThemeDock、ThemeStudio、studio/、SVG、样式、文件 gate/下载。用 ThemeContext 取代直接 useLayoutStore；保持官方主题、五类面板、文件工具条、右侧保存/撤销与错误反馈。页面配置按钮改成 emit/slot，由 Host 与 SettingDrawer 协调。预编译 CSS/Less/SVG，Vue/TDesign peer + external，不要求消费者 Uno、Less 或 Quasar。编辑器内部稳定控制 Token 不随业务字号极端修改失控。

验证真实官方下载/导入、64 KiB UTF-8 bytes 限制、dirty 导入确认、无效文件不突变、Escape/焦点、拖拽、窄窗、大/小字号、工具条不被 348px 编辑器遮挡、账号切换与保存/刷新。保留原 54/28 用例与官方对照。

#### M1-04 独立消费与 G1

theme-runtime 的 admin、screen、vue 单独 entry；screen 只含必要独立 Token/映射，避免 Studio/Admin compiler/官方挂件。先保住现有 Screen 零 Studio 的承诺，再用真实 module graph、chunk/CSS/network 证明无 Admin 编译数据，不能仅文件名匹配。

以真实 pack 产物安装至空 Node、普通 Vite Vue+TDesign、NDS 三消费者，类型/构建、真实 CSS assets、/portal、save/undo/dispose。NDS 继续使用 Theme Core、Runtime 和 Studio 包，六布局/图表/插件回归不变。官方升级工具、oracle、版本/源码指纹和例外台账迁入包，宿主保留真实集成门禁。

**G1**（含 M1-05 资源门禁）：Core/Runtime/Studio 生产候选可独立消费，默认四态根 Token 等价，真实功能、保存、旧数据、双 Tab、屏幕、六布局、生命周期通过，测试证据齐全。未过不开始 M2。

### M2 布局与 Shell 独立

目标：当前六布局与三类 Shell 变为通用包，**只接收应用提供的菜单和导航**，不关心后端权限实现。保护所有已修复的 Tab、Logo、双列导航与图标。

#### M2-01 纯布局/菜单

先把 layout-registry.ts、use-menu-slicer.ts 抽入 @nds/shell 的 layout/navigation 模块。保留六布局 side/top/mix/dual-column/mix-vertical/mix-horizontal 的 headerScope、topNav、sideNav、menuSplit 唯一能力表。纯函数接 NavTree 与 activePath/routeName，保留多级递归、分割、activeRoot/leaf、空子菜单行为，补参数路由/无菜单页用例。业务 :id 示例路径不应硬编码在库。禁止分布局复制树。

#### M2-02 Layout Controller

layout.ts 中布局/config、Header/Footer、Tab、折叠、rail/响应式、Screen mode 的相关职责分离。布局 controller 与 theme runtime 通过统一 Settings Adapter 合并旧记录；Runtime-only Tab/session/屏幕缩放不落 theme/profile。采用原行为和显式清理，不为简单状态引入新的全局事件系统。临时 facade 在调用全迁完、回归完成后删除。

#### M2-03 Admin Shell

AdminShell、Header/Sider/Tabs/MenuItems/MenuIcon、BrandMark、SettingDrawer 通用布局迁至 shell/admin。宿主传 nav tree、品牌资产、用户显示、功能 capability、首页、导航 state/事件、AI/帮助/退出/产品切换及主题编辑器可选 slot。移除 package 内对 useAuthStore、useLayoutStore、PluginHost、默认 demo route、AI 入口及业务文件的直接 import。

Host adapter 暂保留 router.getRoutes + plugin activeMap 转成 NavTree 的演示行为；插件装/卸动态同步菜单、Tab/search/breadcrumb。M4 仅替换数据 provider 与授权 guard，而不是重做布局。保持路由注册冲突治理与导航失败处理。NDS 特有 header/rail 结构尺寸变量进 shell 样式；Theme 仍提供 TDesign 语义变量，二者不互相重复定义。

#### M2-04 Screen/Blank 与独立构建

Screen 保留 1920×1080 缩放、fluid HUD、固定暗色、专用弹层容器、ResizeObserver/资源释放。AI/返回 Admin 由应用命令或 slot 提供，不知道实现。Blank 最轻。为 Admin/Screen/Hybrid 实际 product entry 明确依赖；Screen-only 不引入 Admin Shell/Studio/Admin compiler，真实构建图与网络核验，避免静态 App imports 残留。普通 Vite/Vue 应用可直接用 admin/screen/blank 子入口，根路径与 /portal 实测。**不得让独立 Screen 或 Blank 依赖 Admin Store 或 Admin 包。**

##### Shell 独立路由与主题域契约（V1.4）

当前实现证据：`src/App.vue` 通过 route.meta.shell 选择 admin/screen/blank；`src/router/index.ts` 统一 Router 并执行产品能力 guard，`register.ts` 显式注册并检测重名/路径冲突。`AdminShell.vue` 过滤 screen/blank 路由，不把它们作为后台菜单。Screen 使用 `screen.less` 局部语义 Token 和根 dark 属性，并在切入时清空 Admin 动态 CSS；Blank 不含导航、采用基础 TDesign 样式。现存 `layoutStore` 同时管理这些域且 App 静态导入三壳，故视觉隔离不等于依赖隔离。

**宿主拥有 Router，Shell 拥有呈现及域生命周期。** 公共路由引擎、路由注册/冲突、应用 basePath、深链和产品能力校验均保留在宿主；业务插件仅贡献路由定义和支持的 Shell 能力。路由先由宿主解析、校验 Shell/产品/插件所属关系，再选择对应壳；M4 在同一入口增加授权 guard，而不是通过菜单是否显示决定权限。切换/卸载失败有显式错误页或安全 fallback，不悄悄落入 Admin。

| Shell | 自己的导航职责 | 自己的主题职责 |
|---|---|---|
| Admin | 六布局 NavTree、菜单切片、Tabs、面包屑、搜索 | Admin Runtime/Core 与可选 Studio；官方 TDesign Token + NDS Admin 域 |
| Screen | 业务按钮、地图交互、命令栏、路由参数/主动导航；无 Admin Tabs/菜单状态 | Screen Runtime + screen.css；固定暗色、独立 --nds-screen-* 映射、浮层根和资源 |
| Blank | 直接 URL/程序导航或宿主回调；无外壳菜单 | 基础 TDesign Token，宿主可提供只读明暗偏好；不读取 Admin Profile 或 Studio；保持既有视觉默认 |
| Custom（扩展契约） | 宿主自定义导航/插槽；可完全无菜单 | 宿主注册的独立 Token/样式实现、局部弹层、资源和 dispose；不要求 Admin 或 Screen 主题 |

最小设计为宿主显式装配表，而非新全局事件系统或独立第四套 SDK。保留已发布 SDK 的 `ShellType = 'admin' | 'screen' | 'blank'` 能力声明，首期不扩 ABI；宿主可用受控的可选 `shellId` 区分某能力下的实现（例如 capability=blank 的 portal 壳），由本地可信注册表选择其异步组件与主题适配器。产品入口公开支持的 capability/实现 ID，未声明/未知的 ID 默认拒绝，后端或远程插件不得给出任意组件 URL/代码或注册新的宿主壳。业务插件面向 capability 和公开上下文，不知道具体 Shell 组件。若未来确实需要第四业务能力，独立 SDK 版本/兼容 ADR 后再扩，不在 M2 盲目泛化。

主题适配器使用共同的 activate/update/dispose 生命周期，但按域独立数据和样式实现/入口，不共享 Admin Store。宿主导航切换时释放上一域的 RAF、监听、弹层、远程资源和动态 CSS，激活目标域；同一宿主仅一个全局主题 owner，业务 CSS/Token 使用业务根作用域，不直接修改全局 :root。浮层和 Teleport 明确挂载到当前域。独立 Screen、Blank 及 minimal Custom 启动不安装/加载 Admin Shell、Studio 或 Admin 编译器；基础 TDesign 公共依赖仍可共用。Custom 仅提供最小注册例与扩展测试，不建设额外完整产品或独立发包。

新增 M2-04/M2-05 硬门禁：独立 Admin / Screen / Blank 消费者及 minimal Custom（基于 Blank capability）分别启动，后三者在无 Admin 包入口的环境中验证，根路径与 /portal 深链及刷新、正常跳转/返回、浏览器前进后退、动态插件加载卸载、非法 Shell/未知实现拒绝、权限 adapter 接口与产品 capability；实际模块图/chunk/CSS/network 检查 Screen/Blank/Custom 无 Admin/Studio/编译数据依赖。Hybrid 在 Admin→Screen→Blank→Admin 往返，验证各域主题值、独立导航状态、旧草稿处置、浮层 owner、资源释放、无跨域污染；Custom 样例验证使用独立局部 Token 和路由，不套后台菜单。全量 M3 实际 pack 消费重验，M4 对不经过任何菜单的直接 URL 和操作单独做拒绝路径。


#### M2-05 G2 布局矩阵

六布局 × 两预设 × 明暗 × 折叠/固定/隐藏顶栏、split、四级菜单、rail 及 Logo、Tab 滚动与启禁用、窄屏和极端主题；沿用现有 89/80/74 等用例。动态插件、路由/菜单/search/breadcrumb、参数深链刷新/卸载/失败回退、设置及主题 UI 互斥；Screen/Blank/Hybrid 切换、浮层、图表、资源、主题草稿无污染。

**G2**（含 M2-06 资源门禁）：独立消费者包实际可用、六布局三产品等价、Screen/Blank 与最小 Custom 无 Admin 导入并通过独立路由/主题域门禁、Shell 不依赖根 src/真实 IAM/Studio、全部主题回归与插件行为不变。用户此时可看标准宿主预览；不以虚构权限通过遮挡未实现的 M4。

### M3 框架集成与独立发包验证

目标：不靠复制公共源码交付，存在可追溯的实际构建包、独立版本/兼容契约、生成与安装方案。权限体系仍使用 mock。

#### M3-01 现有五包标准化
按第 6 节检查实际 imports、依赖声明、类型导出、CLI bin 与 CSS/资源。仅根仓能跑不算通过，真实 pack 后外部项目安装；通用包可发布，作者工具可保持 private。

#### M3-02 宿主装配薄化
保持 Quasar boot runtime-config → app → AE → ai → plugins → uno 顺序；应用只负责组合与业务，公开 package imports 不跨包 src。最少可重复 Host 能力在两个真实消费场景才提取 platform-runtime，保留 Plugin SDK v3 兼容性、原 remote 事务、依赖冲突/回滚、动作与 AI 高风险确认、AE origin/SSO。五共享单例 Vue/Pinia/Vue Router/TDesign/Plugin SDK 保持，不额外加入 theme/shell；主题 owner 由 Host 统一提供，远程插件消费 Token。不能改变插件安全边界或假定其是沙箱。

#### M3-03 独立版本与发布链
实施包级 change-set、version planner、build/pack/check、审批与发布。清理旧默认全仓 bump/push 工具，不使用它发行独立包。ChangeSet 与 changelog 明确依赖联动；root private，版本分别管理，主题 trio 首期 fixed 组。生成不可变 tarball、兼容 manifest、SHA256、许可证/SBOM、源码提交/测试证据。详见第 6 节。

#### M3-04 Scaffold 与真实消费工程
App scaffold 不再复制主题、布局与已发布公共包源码，仅生成应用薄壳、业务样例与确定性包依赖。Plugin scaffold 消费已验证 SDK 版本；未发布候选明确本地 tarball/vendored 模式，不能从不存在的 npm 版本安装。生成器的单独 manifest 从同一版本/兼容清单产生，明确 TDesign/Vue/色板/SDK/AE 组合、packageManager、stable appId、basePath，提供 lock 或可复现生成冻结流程。空目录才允许生成，拒绝覆盖非空目录。

三种产品各自在仓库之外首次安装 + frozen 重装 + 类型 + build + 真实 /portal 深链刷新；明确指向生成项目 dist，不借主工程 node_modules/dist。第三方插件同样独立 build/manifest、entry/styles digest，真实 Host 远程加载/动作/路由/卸载/失败回滚、Host 不变。

#### M3-04a App-as-a-Plugin 互为宿主与新系统组装（V1.3 用户重点）

现有 src/plugin-export.ts 固定导出 demoMapPlugin，宿主静态 registry 使用同一实例定义；build 与 build:plugin 两种产物以及现有三模式行为已验证。生成器复制该示例，不能据此宣称任意两生成项目无需配置即可互装。M3 改为一个明确工程描述（稳定 appId/pluginId、独立 SemVer、业务路由/动作 namespace、服务标签/能力、依赖版本范围、业务入口），生成的独立宿主与插件导出引用同一业务实现。Manifest、remote container、实际导出 identity 必须一致，不只修改构建 env。插件不导出或二次启动独立应用的 Shell、Router、主题、IAM、AE；装入另一宿主时消费宿主 SDK/context 与已授权资源域，独立运行时仍用自身宿主。

真实互装门禁（全部使用 tools/create 生成到仓外新空目录，非主工程 dist，验证固定包版本）：
1. 生成 A（供水）/B（GIS），各自独立 install、冻结重装、types、build 与 build:plugin；检查名称和 Manifest/entry/styles/digest/依赖契约对应。
2. A 加载 B、B 加载 A（两个独立宿主上下文），验证导航、真实页面、动作、请求 AE 域、主题继承、独立图标/字体资源、升级失败、卸载；宿主已有产物 hash 不变。
3. 生成 C，运行时同时装配 A+B，不重建 C 来合并远程代码；清单由宿主配置、可信来源/完整性/兼容版本受控，页面和菜单、插件间动作及数据服务契约验证。互为宿主不同于在同一活动图中循环必需依赖，拒绝依赖环/冲突 ID、路由前缀、动作名称和不兼容版本；允许显式 optionalRequires 在安全条件下组合。
4. 保留旧 SDK 兼容与真实预检、回滚、CSS/资源归属和无残留。前三阶段采用模拟授权 provider；M4 才追加真实权限授予与撤回，同时确保单宿主/插件共用统一 Access 快照，不接管外部应用登录或扩大 AE 认证域。

#### M3-05 RC 与 G3
对本地 tarball 先全量通过，保留固定 artifact digest。只在用户批准目标 registry/scope/账号后私服发布 RC，真实 registry 下载 bytes 与 release manifest 对照、消费者 frozen 安装。各包按 DAG 上传，同一组全部存在可用后才推广 dist-tag/兼容组清单，部分失败不宣称完成。

完整 NDS、独立 Vite、Node、三类生成器、第三方插件共测；真实 Ubuntu/Windows/macOS 适用平台和 Chrome/Edge/Safari 适用版本单列证据。CI 20 轮与 release 100 轮（实际脚本阈值，如 10 轮预热、heap delta <=4 MiB，释放 style/link/observer/chart/action），记录真实运行。上游监测继续只读、不会自动升级。缺 registry 授权时如实记录“本地 pack 与消费通过，发布待批准”，不伪造实际发包。

**G3**（含 M3-06 资源门禁）：当前宿主、非 NDS 消费、生成三产品、独立插件、真实 tarball、类型/CSS/peer、上游官方、六布局、资源/回退证据通过；实际发布只有授权才执行。此时框架已具备结构化交付能力，但权限未真实联调，不称生产应用安全收口。

### M4 权限体系接入（最后）

目标：仅替换宿主演示授权 Adapter，统一真实菜单/路由/操作权限。Theme/Shell 不需要知道具体 IAM（例如 RuoYi 或其他服务），也不实现后端数据权限。

#### M4-01 统一授权契约

    企业权限后端（用户、租户、菜单、路由、权限码）
       ↓ 应用侧 AuthAdapter（使用受管请求 AE）
    Access Runtime：不可变 AccessSnapshot + epoch + can()
       ├─ 可信 frontend Page/Plugin Registry + RouteGrant → Router guard
       ├─ 授权 NavTree → Shell 菜单/Search/Tab/面包屑
       ├─ 按钮、操作、Theme UI 能力
       └─ PluginHost/AI ActionDispatcher → 后端独立鉴权

    interface AccessSnapshot {
      userId: string
      tenantId?: string
      permissions: readonly string[]
      menus: readonly MenuNode[]
      routeGrants: readonly RouteGrant[]
      revision: string
    }
    interface AuthAdapter {
      load(signal: AbortSignal): Promise<AccessSnapshot>
      logout(): Promise<void>
    }

接口从真实后台契约确认。至少两个模拟 Adapter 的合同测试证明可换；前端通过 stable pageKey 匹配已信任组件/路由注册表，后台控制允许功能及菜单排序/分组，不能把 arbitrary component URL/JS 当代码执行，未知路径/组件/冲突 grant 拒绝。菜单显示/访问路由/操作码/数据范围分离；非菜单详情路由可由明确授权访问，不仅凭 hidden 决定。

#### M4-02 路由、授权刷新与会话资源
初始化先取得真实授权快照、注册兼容授权路由，处理原深链接后展示业务；加载失败 fail-closed，保留登录/403/404 等安全入口。切号、租户、角色撤回、退出时同一个 epoch 更新、abort 旧异步，移除无权动态路由并更新菜单/search/breadcrumb/tabs，当前无权页面导航到允许页/403；不能只隐藏菜单。对缓存、未完成确认、远程插件/动作权限同步撤销；路由失败回退，旧响应不得重新授权。

#### M4-03 操作与数据授权
可选简单 can()、v-can/useAccess 便于页面控制，Shell/Theme 只接允许显示的能力。沿用 PluginHost getPermissions/getCurrentUserId 与 ActionDispatcher permission checks、allowedCallers、dangerous confirmation；必要 SDK 扩展走明确 ABI/semver，不重复角色映射。权限 backend 独立验证真实 API、租户/数据范围、资源、幂等和高危操作；前端不是认证安全边界，远程代码也不是通过白名单即成为沙箱。密码/token 不进入 client config、profile 或日志。

#### M4-04 真实系统联调与 G4
真实目标后台版本/API/测试环境/账号授权明确后联调；测试普通、管理员、无权限、被撤回/跨租户账号；API 直接越权拒绝、页面 URL 直达、刷新、401/403/超时、后台恶意组件 URL、慢请求间切号、空菜单、插件/AI 权限、登出及 AE 认证隔离。验证后端真实拒绝，不因 demo 按钮隐藏宣称安全。缺目标数据/环境时明确仅 mock 合格、真实授权尚未验收。

**G4**：真实权限系统验收、后端拒绝证据、路由/菜单/动作一致、用户/租户资源隔离、M1–M3 全门禁保持。更新开发者手册的企业权限集成章，完成最终稳定交付。

## 6. 独立版本策略与发包规范（P0 定义，M3 落地）

| 当前包 | 实际版本和状态 | 独立发布整改 |
|---|---|---|
| @nds/utils | 2.2.0；直接 TS exports | ESM/.d.ts、浏览器 storage/crypto 等消费边界；独立版本 |
| @nds/hooks | 2.2.0；utils workspace:*，实际 imports Vue/VueUse | 显式 peer/runtime deps、检查是否仍需 utils、独立 Vue consumer |
| @nds/uno-preset | 2.2.0；实际类型引用 @unocss/core、preset-mini | 声明兼容 type/peer、真实 Uno CSS 编译，不引入业务 UI |
| @nds/scripts | 2.2.0；bin.ts shebang tsx，实际 CLI imports 当前多在 devDependencies | 作者工具可保持 private；确需发包则编译 JS bin、补 runtime deps、验证 CLI，无自动全仓 push |
| @nds/plugin-sdk | 3.0.0；private:true，src exports 与 testing | ABI 保持、编译 JS/.d.ts、peer 与 testing 子入口、类型护栏及外部插件；批准后才开启发布 |
| @nds/theme-core/runtime/studio | 新包 | 首期 fixed 三包同组版本，建议 1.0.0-rc.N → 1.0.0，稳定再评估独立节奏 |
| @nds/shell | 新包 | 一个包多 entry，独立 SemVer |
| @nds/platform-runtime | 有实际抽取价值才新建 | 独立版本，与 SDK 兼容清单 |
| @nds/access | M4 新包 | 真实验证后独立版本 |
| 根应用及 @nds/create | private | 应用与作者工具版本，不强制公开 |

上表源版本仅 manifest，不证明已在任何 registry 发布。正式版本先查询目标 registry 的实际版本可用性和 scope 权限；不覆盖历史版本或推断公有包名归属。

### 6.1 版本与依赖规则

- package version（SemVer）、主题 profile.schemaVersion、Plugin SDK ABI、上游兼容 tuple 分别管理。不要把整个工程统一升成 v3.x 导致所有包无意义翻版。
- Workspace 联调继续 workspace:* 或实际验证的 workspace:^；pnpm 10 在打包/发布转换为实际依赖版本范围，解包产物核查。发布不能引用本机路径或未转换 workspace 链接。正常线上消费精确锁定 release manifest + lock；未发布候选可使用审批范围内的本地 tarball。
- dependencies 写真实运行时 import；共享 Vue/TDesign 等用 peer+external，开发测试固定具体版本；类型依赖也显式声明。不要依靠 root hoist 或 import 根私有文件。Core 色板算法和传递依赖按稳定锁构建并记录指纹，避免第一轮验证的 Node 直引问题。
- 发布 JS、.d.ts、受控 exports/子入口、独立 CSS/assets、README/changelog/LICENSE/NOTICE、上游数据；files 白名单。CSS sideEffects 正确；不携带秘密、本地配置、node_modules、测试临时文件或根应用源码。对 Node、Vite 与 NDS 分别验证实际包内容。
- @nds/theme 三包首期精确组合，Shell 通过稳定Token/接口兼容；扩宽版本范围需真实矩阵。固定官方组合（1.3.0/1.21.1/1.6.0），升级仅在候选工作树，保留真实挂件与例外登记。

### 6.2 版本工具和 release 机制

推荐 Changesets 或同等可验证工具，不自研全套版本平台。已阅读官方当前文档，fixed 组一起提升并发布；linked 只协调版本但不保证全组发包。用 fixed 仅限主题三包（不把整个 @nds/* 归组）。commit=false，baseBranch 设实际评审发布分支，private 根/作者工具不发版。实际工具版本安装与配置需独立验证。

示例：utils patch 2.2.0→2.2.1；hooks 兼容范围未变化则不强升；若依赖契约破坏，显式修改兼容与相应版本。Shell Tab patch 不自动升主题；Core patch 首期主题组一起发；只改应用业务时不发基础包。版本计划审查依赖联动与 changelog，旧 release 默认全仓 bump/push 禁用/隔离。

拟新增脚本（**当前还不存在**）：
- packages:check：DAG、公共 exports、依赖与 peer、TS、目录门禁。
- packages:build：按 DAG 构建选定包；packages:pack：打包真实产物、sha256、兼容 manifest、license/SBOM。
- packages:consumer：外部空目录安装，独立 consumer/types/build/browser，不借 root node_modules。
- release:plan：只读 dry-run、列版本/依赖/标签/changelog；release:prepare：隔离候选产物，不自动 commit/push。
- release:publish：只在审批明确 package/version/registry 的情况下上传已验证 tarball；校验 registry 返回 bytes，发布组完全可用再推广 dist-tag/兼容清单；标签推送也独立授权。

推荐 release tool 生成版本计划与日志，上传同一份已验收的不可变 tarball，而不是默认发布时再重打包。使用企业 npm hosted 私服（如已有 Nexus，实施时确认 hosted/group、scope、版本与凭据），不会自动向公开 npm 发布，不在代码/日志/包中落 token。候选或部分发布失败保留证据，不覆盖旧版，消费者锁回上一稳定组合。

## 7. 测试体系与 Gate

### 7.1 真实测试覆盖

| 层级 | 必验点 |
|---|---|
| 纯单测 | theme profile/compiler/schema/overrides/alias/迁移，theme revision/undo/save，layout registry、slicer；SDK 正反例；M4 access 模型 |
| 包级消费 | pack 文件列表/exports/d.ts/peer，Node22/24 import、普通 Vite Vue、CSS/资源与 /portal、无根路径、无隐式依赖、重复运行时负控制 |
| 官方对照 | 固定版官方发行挂件，四态 964 Token、额外规则、五面板/真实 CSS、官方已知例外版本化；实际菜单图标/行高/缩进对照 |
| 主工程 | 六布局、Tab 固定、主题文件事务、设置互斥、搜索/面包屑、图表、动态插件三模式与卸载；Admin/Screen/Hybrid/Blank |
| Screen/首屏 | 构建 module graph + chunk/CSS + 浏览器 network（不能仅改文件名）；Admin studio/AI 应按需加载；Screen 无 Admin 编辑器/编译数据，243 个既有 Screen Token 不受 Admin 草稿影响 |
| 数据可靠性 | 跨 Tab 两顺序、同字段冲突、storage failure、64KiB UTF-8、旧 schema/v1/v2/flat、稳定 appId/title 与 app/base/user/tenant 负例；升级和回退旧记录 |
| 产品/脚手架 | 三种生成工程空目录安装、真实冻结重装、build + build:plugin、/portal 路由、实际 dist 预览；外部插件 manifest/entry/style、Host 不变 |
| 性能/资源 | 单 style owner、真实 listener/RAF/chart/observer/link/action 清理；20/100 轮资源/堆阈值用项目实际脚本；实际 browser 失败日志保留 |
| 平台 | 云 Linux 与原生 Windows/macOS 独立证据；目标浏览器 Chrome/Edge/Safari 适用矩阵；未实测列豁免，不能替代 |
| 权限（最后） | 真实登录/租户/角色/菜单与授权路由、直接 URL/按钮/API 越权、撤回/慢请求/缓存、插件和 AI 约束、后端数据范围与 SSO |

### 7.2 已存在 vs 拟新增命令

当前根工程实际存在：
    pnpm install --frozen-lockfile
    pnpm typecheck:sdk
    pnpm typecheck
    pnpm test:unit
    pnpm test:governance
    pnpm check:governance
    pnpm build
    pnpm build:plugin
    pnpm test:m1:e2e
    pnpm test:m2:e2e
    pnpm test:m3:e2e
    pnpm test:m4:e2e
    pnpm theme:upstream
    pnpm test:theme:studio
    pnpm test:theme:stability
    pnpm test:theme:products
    pnpm test:theme:generated-screen
    pnpm test:m5:stress:ci
    pnpm test:m5:stress:release

按真实脚本前提运行（浏览器/生产构建）。三产品矩阵先 build 对应 Admin、Screen/Hybrid 并配置实际矩阵 dist；生成大屏 NDS_GENERATED_DIST 指向独立生成物，不能默认拿 host dist 冒充。保持 NDS_TEST_EXECUTABLE 可配置浏览器。packages:*、release:* 为实施拟新增命令，不应现在声称可执行。

### 7.3 Gate 与完成定义

| Gate | 必须通过的退出判定 |
|---|---|
| G0 | 工作区安全、基线版本与真实测试/历史例外保存、DAG 和范围明确 |
| G1 | 主题三包 pack 可消费、官方零未批准漂移、旧数据与事务、双 Tab、Screen/六布局、独立 Vue、完整资源 |
| G2 | Shell 可独立迭代/消费、六布局三产品与主题、Screen/Blank/Custom 最小独立入口、域路由/主题隔离、动态导航/插件无回归、无 Host/权限反向依赖 |
| G3 | 现有包规范、独立版本、真实 tarball、独立应用+插件+生成器、完整产品/官方/资源回归、回退；私服实际发布须授权验证 |
| G4 | 真实授权后端、路由菜单操作/数据拒绝、账号和租户隔离、所有前序门禁真实通过 |

完成定义：提交/锁/构建产物一致，测试保留 command、platform/version、exit code、计数、原始失败及真实日志/截图，文档/公开接口/治理一致。测试失败不进入下一阶段，只有既有明确限制有可追溯证据及审批可豁免。无权限环境不是通过。

### 7.4 CI、Git 与回退

当前 Quality 工作流仅质量检查（Ubuntu/Windows 固定工具链），配置保留。新增可按变更依赖图选择 PR 检查，但触及共用契约必含消费方；release 候选必须全矩阵。未授权不触发/重跑托管 CI，不删除工作流。如果用户要暂停具体本次 run，仅取消对应 run。

每阶段独立候选/commit、小步进入，英语 type/scope + 中文描述 Conventional Commit，既有仓库本地作者按 AGENTS；记录相应 docs/tasks/current.md、ADR、docs/knowledge 与治理索引，不新增无价值流水。所有 push 明确授权，核对 remote 当前 SHA、fast-forward，禁强推。用户本机不可达时提供明确 SHA 与安全拉取方式，由用户选择手工，无覆盖未提交修改。

回退以已通过 Git 提交/lockfile/产物组为准，不清除历史 localStorage，不覆盖已发布 npm 版本；恢复消费者锁与上一稳定产物，保留用户导出的 profile 和合并记录，验证旧应用能够打开原数据。多个包组发布失败时不标注稳定 tag。任何 schema 更改作为独立迁移 ADR 与双向夹具；初次不变 schema。

## 8. 风险与控制

| 级别 | 风险 | 控制及归属 |
|---|---|---|
| P0 | 主题和布局分开写，跨 Tab 丢存储字段 | M1/M2 同一 adapter、冲突串行机制/显式限制与两顺序真实测试 |
| P0 | Screen 被 Admin CSS/浮层污染、误加载 editor | M1/M2 独立入口、scope、popup、module graph/network |
| P0 | Node ESM 传递依赖直接引入失败（已验证） | M1 Node22/24 真 pack 直引；固定色板、源指纹、许可证 |
| P0 | PluginHost/SDK ABI、事务与单例失效 | M2/M3 保既有五 singleton，实际远程插件跨版本兼容和装卸回滚 |
| P0 | release 全仓提升或自动 push/发包 | P0/M3 审查版控计划、产物固定、批准再上传 |
| P0 | 演示身份与菜单渲染当作真实授权 | 最后 M4 真后端直接拒绝路径；之前明确 demo |
| P1 | 展示标题改名，effective appId 改变 | M1 stable ID；老值 pin、旧记录回退夹具 |
| P1 | 独立包 root hoist 隐依赖，生成工程漂移 | M3 空项目真实安装，统一版本清单/lock/digest |
| P1 | Shell 依赖 Host 业务/权限/backend | M2 NavTree 和 slot，Host Adapter 唯一数据来源 |
| P1 | 大规模移目录引发 Quasar/patch/vendor/生成器风险 | 根应用先保持；P0 policy，阶段迁移 |
| P1 | 官方规则 specificity 与算法漂移 | 官方源码/发行包真实对照；已知例外重审 |
| P0 | 远程图标、Logo、字体失败或注入不受控 | M1–M3 本地降级、独立来源白名单、资源版本/摘要/体积、CORS/离线，再走真实包消费 |
| P2 | 无真实消费需求的过度抽象和空包 | 一个 Shell 多入口，平台公共装配有证据才抽 |

## 9. 项目治理、实施任务与交付

使用配套 CSV 任务台账。状态：未开始、进行中、内部验证通过、阻塞、验收通过；工作未开始不能预填通过。每个任务填实际 commit、指令、平台、退出码、证据和 Gate 决策；每阶段仅完成验收后开始下一阶段。发生错误先定位保留原始日志，不为了回归通过调整断言或删除旧版本证据。

阶段交付：代码/DAG/API 文档与架构 ADR、变更与真实测试证据、产物版本/指纹、视觉对照/截图、回退说明、下一阶段条件。最终：一套 NDS Monorepo、可独立版本包、标准宿主和独立消费者、三类型脚手架、远程插件实例、官方对照及版本升级机制、真实权限集成（最后）、新版开发者手册与三方接入文档。

**已批准的第一步：P0 核实基线并建立包边界和统一发布策略。然后 M1-01。** 不先大迁根目录、不发包、不写 IAM。源代码按“可运行基线 → 新包等价 → 独立消费者 → 主工程切换”方式逐渐替换；目标是方便未来的维护和二开，而不是为了拆分创造工作量。

## 10. 来源与修订

项目固定基线源码：

- [AGENTS.md](https://github.com/natureworkds/nds-web-templ/blob/f5560e6127c351861888ee9299202ba17eba4a0a/AGENTS.md)；[目录政策](https://github.com/natureworkds/nds-web-templ/blob/f5560e6127c351861888ee9299202ba17eba4a0a/config/directory-policy.json)；[任务台账](https://github.com/natureworkds/nds-web-templ/blob/f5560e6127c351861888ee9299202ba17eba4a0a/docs/tasks/current.md)
- [Workspace](https://github.com/natureworkds/nds-web-templ/blob/f5560e6127c351861888ee9299202ba17eba4a0a/pnpm-workspace.yaml)；[旧 release](https://github.com/natureworkds/nds-web-templ/blob/f5560e6127c351861888ee9299202ba17eba4a0a/packages/scripts/src/commands/release.ts)；[Plugin SDK manifest](https://github.com/natureworkds/nds-web-templ/blob/f5560e6127c351861888ee9299202ba17eba4a0a/packages/plugin-sdk/package.json)
- [主题产品 ADR](https://github.com/natureworkds/nds-web-templ/blob/f5560e6127c351861888ee9299202ba17eba4a0a/docs/decisions/ADR-0004-v3-admin-screen-theme-domain.md)；[上游适配](https://github.com/natureworkds/nds-web-templ/blob/f5560e6127c351861888ee9299202ba17eba4a0a/docs/knowledge/v3-theme-upstream-upgrade.md)；[Compiler](https://github.com/natureworkds/nds-web-templ/blob/f5560e6127c351861888ee9299202ba17eba4a0a/src/theme/admin-compiler.ts)
- [Layout Store](https://github.com/natureworkds/nds-web-templ/blob/f5560e6127c351861888ee9299202ba17eba4a0a/src/stores/layout.ts)；[Storage](https://github.com/natureworkds/nds-web-templ/blob/f5560e6127c351861888ee9299202ba17eba4a0a/src/theme/storage.ts)；[布局能力表](https://github.com/natureworkds/nds-web-templ/blob/f5560e6127c351861888ee9299202ba17eba4a0a/src/layouts/admin/layout-registry.ts)；[菜单切片](https://github.com/natureworkds/nds-web-templ/blob/f5560e6127c351861888ee9299202ba17eba4a0a/src/layouts/admin/use-menu-slicer.ts)
- [AdminShell](https://github.com/natureworkds/nds-web-templ/blob/f5560e6127c351861888ee9299202ba17eba4a0a/src/layouts/admin/AdminShell.vue)；[ScreenShell](https://github.com/natureworkds/nds-web-templ/blob/f5560e6127c351861888ee9299202ba17eba4a0a/src/layouts/screen/ScreenShell.vue)；[App Shell](https://github.com/natureworkds/nds-web-templ/blob/f5560e6127c351861888ee9299202ba17eba4a0a/src/App.vue)
- [演示 Auth](https://github.com/natureworkds/nds-web-templ/blob/f5560e6127c351861888ee9299202ba17eba4a0a/src/stores/auth.ts)；[路由守卫](https://github.com/natureworkds/nds-web-templ/blob/f5560e6127c351861888ee9299202ba17eba4a0a/src/router/index.ts)；[路由注册](https://github.com/natureworkds/nds-web-templ/blob/f5560e6127c351861888ee9299202ba17eba4a0a/src/router/register.ts)
- [PluginHost](https://github.com/natureworkds/nds-web-templ/blob/f5560e6127c351861888ee9299202ba17eba4a0a/src/plugins/host/plugin-host.ts)；[SDK types](https://github.com/natureworkds/nds-web-templ/blob/f5560e6127c351861888ee9299202ba17eba4a0a/packages/plugin-sdk/src/types.ts)；[动作分发](https://github.com/natureworkds/nds-web-templ/blob/f5560e6127c351861888ee9299202ba17eba4a0a/src/ai/action-dispatcher.ts)
- [Federation](https://github.com/natureworkds/nds-web-templ/blob/f5560e6127c351861888ee9299202ba17eba4a0a/build/plugins/federation.ts)；[App Scaffold](https://github.com/natureworkds/nds-web-templ/blob/f5560e6127c351861888ee9299202ba17eba4a0a/tools/create/app-scaffold.mjs)；[Quality CI](https://github.com/natureworkds/nds-web-templ/blob/f5560e6127c351861888ee9299202ba17eba4a0a/.github/workflows/quality.yml)

官方工具参考：
- [pnpm 10 Workspace 发布转换](https://github.com/pnpm/pnpm.io/blob/main/versioned_docs/version-10.x/workspaces.md#publishing-workspace-packages)
- [Changesets 配置及 fixed/linked](https://github.com/changesets/changesets/blob/main/docs/guide/config.md)
- [Changesets 版本与发布分离](https://github.com/changesets/changesets/blob/main/docs/guide/versioning-and-publishing.md)

修订摘要：V1.4（2026-12-27）经用户确认，统一宿主路由引擎、独立 Shell 导航/主题/生命周期，补充 M2-04/M2-05/G2 门禁与 M3 实际消费、M4 直接 URL 权限。保留三种现有 Shell，Custom 仅受控扩展契约及最小样例；不提前扩大 SDK ABI。

V1.3（2026-12-27）根据用户关于生成工程彼此成为插件的问题，明确同一业务入口双产物、唯一标识、A↔B 与 C 运行时组装矩阵，纳入 M3-04/G3 以及最后权限门禁。

V1.2（2026-12-27）按用户关于 iframe/外部链接菜单的追问，增加 NavTarget 判别联合及 M2/M4 验收条件；不在 P0/M1 提前实现。

V1.1（2026-12-27）经用户确认，把统一资源契约、默认本地/可选远程与降级纳入 M1-05/M2-06/M3-06，Gate 同步新增验收。

V1.0 综合最新方向，替代前期“最终必须新建 nds-theme 仓库”的建议；保持同一 Monorepo，分包独立版本；补足真实源码依据、双 Tab 持久化与稳定 appId、Shell 注入契约、四阶段 Gate、版本/发包策略、权限最后接入。此前 Core 技术试验仍作为证据，不等于本方案验收通过。
