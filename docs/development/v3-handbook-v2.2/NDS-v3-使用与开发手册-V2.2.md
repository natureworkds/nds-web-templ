# NDS Web Template v3 使用、开发与工程实践手册

**版本：V2.2（生成器冻结封装与三平台最终本地验收版） · 2026-12-29**\
**适用对象：** 前端初学者、产品与实施人员、业务开发者、三方插件开发者、框架维护者与项目负责人。  
**项目：** [natureworkds/nds-web-templ](https://github.com/natureworkds/nds-web-templ) · [migration/monorepo-v3](https://github.com/natureworkds/nds-web-templ/tree/migration/monorepo-v3)  
**原迁移远端源码基线：** [`85252e29a809fddf6aba0cc4542a2931c8abc320`](https://github.com/natureworkds/nds-web-templ/commit/85252e29)；相对原 `feat/v3-rebuild` 新增 60 次迁移提交，保留完整历史。  
**本轮源码：** 本地 `fix/v3-scaffold-hardening` `0a56b23bda5da09f48741649d6dbbfd5673ef706`（源基线，阶段提交 2cefb1ac 已推送；本轮最终验收增量待推送）。
**包候选：** 完整封装 v3（原 v9 十包归档字节保持不变），核心归档源提交 `d3953c7540102bfc699c1acaa49b5394a74bd310`，与源码交接提交不是同一概念。  
**状态：** Monorepo 28/30；生成器专项 27/27（Linux、Windows、macOS 三平台及最终本地统一门禁通过，最终交付见验收报告）；真实企业 IAM（身份与访问管理）M4-04 暂缓，G4 最终验收未执行；未实际发布 npm/私服，不能用于宣称生产授权完成。

> **先看这一页。** NDS 是可复用前端工程基座，而非一个已经交付业务功能、账号和生产权限的成品。要看界面、体验模板，启动原仓即可；要创建自己的系统，用脚手架从同批候选包生成独立工程；要扩展业务能力，优先写无壳业务域或插件；要维护框架，进入相应 `packages/` 包。本文所写命令和路径以当前基线源码为依据，不把旧版双 UI、隐式路由或 AE alpha 版本的文档混入当前操作步骤。

## 阅读路线：按你的角色进入

| 角色 | 建议阅读 | 第一项成果 |
|---|---|---|
| 初次使用／刚学前端 | 第 1–6、27–30 章 | 启动模板、找到现有页面、会读控制台与目录 |
| 系统使用者／实施与设计人员 | 第 2、7–11、25、30 章 | 选择中后台/大屏、六布局、主题预设、资源和导航配置 |
| 普通业务开发者 | 第 4–6、12–17、21–23、26–30 章 | 生成独立业务应用、完成页面/接口/权限与自测 |
| 第三方插件开发者 | 第 5、12、18–23、26、28–29 章 | 构建远程业务插件，交给可信宿主装配 |
| 框架维护／架构与发布人员 | 全文，重点第 12–16、20–30 章 | 明确包边界、版本策略、生命周期、发布与回退门禁 |

| 修订版本 | 实质变化 |
|---|---|
| 2026-12-26 V1.0（历史独立教程） | 基于旧 `feat/v3-rebuild`，介绍 TDesign、插件与原有页面实践。 |
| 2026-12-28 V2.0 | 基于 `85252e29`，重新梳理独立包、Shell、可信导航、资源、App-as-a-Plugin、Access 与发布候选；按三种角色组织；补充源代码导航和实验。 |

| 2026-12-28 V2.1 | 15 张基于真实源码的新交互图，完整 Git 目录索引与逐层职责，补充静态/远程插件依赖、装配、跨域动作与升级卸载时序；原 V2.0 实践及验收边界保留。 |
| 2026-12-29 V2.2 | 完整冻结封装、生成器分工、开发与部署、Linux/Windows/macOS 原生验证、最终综合验收与测试失败复验；增加图16和当前 Git 文件索引。 |

> **图解使用方法：** HTML 中点击任意图形节点或时序步骤查看职责、精确源码行号及固定提交链接，可放大、缩小、全宽查看；Markdown 版图形源与 SVG 在 ZIP 中。原仓 docs/architecture 的 Archify 图是 V1 历史证据，本版用 Graphviz + 离线交互 SVG 实现同类可追溯图解，不引入产品依赖。

# 第一篇 · 入门：认识与启动工程

## 1. NDS 到底解决什么问题

### 1.1 项目定位

在企业业务系统中，开发者常重复搭建菜单、登录接入、主题、路由、标签页、网络请求、错误处理、部署与插件管理。NDS 将这些**跨业务的基础能力**沉淀为一套 Vue/TypeScript 前端基座，并给业务工程提供稳定扩展点。其目标不是让所有项目成为一个庞大的后台，而是做到：

- **同一基础、多个产品形态**：后台管理、全屏地图、大屏态势、独立门户可共享底层契约，但各自拥有合适的外壳、导航和主题域。
- **应用和模块可以分开演进**：业务尽量不依赖宿主的内部 Store、主题或路由实现；通过明确 SDK（软件开发契约）被宿主装配。
- **一套业务多种交付**：独立 SPA（单页 Web 应用）、构建期静态插件、运行时远程插件。无需复制整个前端底座即可组合新系统。
- **公共能力单仓多包**：框架维护集中，版本与实际发包按包独立。业务工程可消费固定归档，而非复制公共源码或无条件跟随最新提交。
- **设计与安全契约分层**：TDesign 提供组件和设计 token；NDS 提供产品域、主题状态、Shell 和生命周期；权限后端仍拥有最终授权与数据规则。
- **AI 可参与业务但不能绕过规则**：AI 入口、上下文、动态卡片和动作登记均由宿主管理，危险 AI 操作需人工确认；并非把模型输出直接执行为 JavaScript。

### 1.2 不是什么

不是低代码平台（没有任意拖拽生成业务逻辑的承诺），不是某个 IAM 的完整服务端，不是 GIS 引擎或地图服务，不是默认包含真实业务数据库的应用，不是可安全运行任意外部 JS 的隔离沙箱。开发者仍必须编写实际业务、选择合适 GIS/图表库，并依据真实 API、权限、部署环境验收。框架不会代替后端做数据所有权、租户、审批和审计。

## 2. 应用场景：先选产品，再选布局

| 场景 | 推荐 | 示例 | 不建议 |
|---|---|---|---|
| 企业运营管理、供水资产、工单、人员、统计 | Admin | 管网资产台账、漏损事件、设备维护 | 在每个业务页重新写 Header/Sider |
| 态势指挥、监测告警、GIS 全屏展示 | Screen | 水压流量监测、调度态势、地图 HUD | 在全屏页隐藏全部 Admin DOM 来假装大屏 |
| 同一平台有管理端和大屏入口 | Hybrid | 日常管理＋事件指挥室 | 两个壳分别创建登录、Router、主题运行时 |
| 无菜单登录/错误页/简洁单页 | Blank 或本地 Custom | 404、访问受限、专题门户 | 从未知 remote URL 动态执行一个 Shell |
| 跨部门业务模块集成 | App-as-a-Plugin | A 供水、B GIS、C综合门户，C装配A+B | 发布整个 A 的独立 SPA 并当作普通组件执行 |
| 外部系统已有独立页面 | 可信 iframe 或外链 | 已有报表、地图、文档门户 | 将后端任意 URL 拼 token 强行嵌入 |
| 只需主题/布局/权限合同能力的已有 Vue 项目 | 按需消费公共包 | 现存 Vite/Vue 业务仅接 Theme Core 或 SDK | 为一小段通用函数复制整个模板 |

**产品形态与布局是两回事。** `admin/screen/hybrid` 是构建选择；六种 layout 是 Admin 内部呈现方式；Screen 自己有 `scale/fluid-hud`；Blank 没有 Admin 的菜单和主题编辑器。路由 meta 选择壳，权限独立决定页面是否可达。

## 3. 初学者必须掌握的基础

| 术语 | 一句话理解 | 在 NDS 中看到什么 |
|---|---|---|
| Node.js / pnpm | 在电脑上运行构建工具／安装项目依赖 | `package.json`、`pnpm-lock.yaml` |
| Vue 3 / SFC | 组件和单文件组件；`template/script/style` 同文件 | `.vue` 文件，`ref`、`computed`、props/emit |
| TypeScript | 编译时检查类型，避免调用契约错误 | `.ts`、接口、`vue-tsc`；运行时输入还需校验 |
| Pinia | Vue 共享状态库 | 账号、布局、会话状态；不是所有表单都需全局状态 |
| Vue Router | URL 到页面组件的导航匹配与守卫 | `src/router/modules`、组件懒加载、命名路由 |
| Quasar CLI / Vite | 组织入口、boot、开发服务和构建 | Quasar 是工程容器；Vite 构建，不意味着用 Quasar UI |
| TDesign | 唯一主 UI 组件库 | `t-button`、`t-table` 等；统一视觉与交互 |
| Less / CSS Variables / UnoCSS | 样式预处理、设计变量与布局辅助 | `--td-*`、`--nds-*`；避免另建全局颜色系统 |
| Monorepo / workspace | 一仓多包及统一依赖图 | `packages/`、包的 `exports`、独立版本 |
| SDK / Module Federation | 插件合同／构建分离、运行时加载共享模块 | manifest、remoteEntry、同一 Vue/Pinia/Router 实例 |
| AE / OpenAPI | 请求 App Extension／接口机器可读合同 | `src/nds-request.config.ts`、`nds-api.config.json`、生成 `src/api` |
| IAM / RBAC / ABAC | 身份、角色、属性或资源规则 | Access 只接收标准快照，后台模型由适配器转换 |
| Token | 有两种含义：设计变量或认证凭据 | `--td-brand-color` 是视觉 token；Bearer token 是机密，不混用 |
| SBOM / SHA-256 | 软件成分清单／文件内容摘要 | 检测归档字节与来源，不等同签名或漏洞审计 |

入门不需要先通读框架。先能在 Vue 中修改文本、通过 Router 导航、理解异步请求 `Promise` 与 `try/catch`、熟悉 Git commit/branch、会打开浏览器 DevTools（控制台 Console、网络 Network、存储 Application）。后续遇到具体能力再读对应包。

## 4. 从零运行原仓：十分钟体验路线

### 4.1 环境与版本

当前根 `package.json` 规定 Node `^22.22.0`、pnpm `>=10.29.2`，实际冻结验证推荐 **Node 22.22.2 / pnpm 10.29.2**。不要使用不匹配的 Node/pnpm 最新版来证明等价；部分纯包另外有 Node24 的验收，但不是根仓默认运行承诺。安装 Git、上述 Node/pnpm、浏览器（真实 E2E 默认 Chrome）。企业网络可能需要已经批准的 npm mirror 或完整依赖缓存；不得为解决超时关闭 TLS 校验。

```sh
# 在准备放工程的工作目录执行，不要覆盖原项目。
node -v
pnpm -v
git --version

git clone --branch fix/v3-scaffold-hardening <交付的本地源码.bundle> nds-web-templ-v3
cd nds-web-templ-v3
git rev-parse HEAD
git status --short
# 确认当前 HEAD 为交付的本地修复候选；原远端 85252e29 仅用于历史对照。
pnpm install --frozen-lockfile
pnpm dev
```

浏览器打开 `http://127.0.0.1:9527/`，预期重定向到 `/dashboard/base`，看到概览仪表盘。进入 `/workspace/workbench` 看到插件工作台、运行时 origins、活动插件数；首次启动不代表连接了真实后端。正常停止服务用 Ctrl+C。端口冲突：启动前设置 `NDS_DEV_PORT=9528`（Bash）或 `$env:NDS_DEV_PORT='9528'`（PowerShell），然后 `pnpm dev`，以终端实际输出为准。

**已有本地仓库**：先 `git status`，保护未提交修改；建议用新的目录或 worktree，不要直接 reset、clean 或覆盖旧分支。仅在明确要更新迁移分支且工作区允许时 `git fetch origin migration/monorepo-v3` 后切换安全分支。源码交接分支没有合并回原 `feat/v3-rebuild`，也不是生产发行标签。原远端 85252e29 可用于原架构核对；本轮生成器必须使用交付的本地 fix/v3-scaffold-hardening bundle，不要从远端旧分支误取旧生成器。Windows 隔离克隆可用 `git -c core.autocrlf=false clone --config core.autocrlf=false ...`，不要修改系统或全局 Git 配置。

### 4.2 验证构建而非仅看开发页

在原仓根目录运行（不同终端不要并发修改同一 `.quasar`/`dist`）：

```sh
pnpm typecheck:sdk
pnpm typecheck
pnpm test:unit
pnpm test:governance
pnpm check:governance
pnpm build
pnpm preview
```

类型检查、单测、治理、生产构建均需各自退出 0。`build` 生成 `dist/spa`，`preview` 用 Vite 提供该产物进行本地查看，端口以实际输出为准。不要直接打开 `file://.../index.html`，配置、模块加载、history 路由会受限。真实生产部署见第 25 章。

## 5. 三种工作方式：体验原仓、创建应用、创建插件

| 方式 | 输入 | 产物／修改位置 | 适合 |
|---|---|---|---|
| 原仓直接运行 | Git 源码＋冻结锁 | 根 `src` + `packages`，`dist/spa` | 评审底座、维护公共框架 |
| `scaffold:app` | 模板源码＋同批候选目录 | 独立宿主源码、固定十包、自己的锁，`dist/spa` / `dist/plugin` | 业务团队建立可运行系统 |
| `scaffold:plugin` | 模板生成器＋SDK 归档 | 独立插件工程，`dist`（manifest/entry） | 第三方只交付扩展业务，不承担主系统 |

### 5.1 为什么要额外提供候选目录

当前公共包**尚未进入真实 registry**。根仓通过 `workspace:*` 联调；生成器消费者不是 workspace 成员，必须用经过实际验证的 tgz+SBOM+`compatibility.json`，然后复制到自己的 `vendor/nds-packages/`。不允许凭猜测 `pnpm add @nds/shell@latest` 或从兄弟源码目录 link，也不把 ZIP 重打成相同版本以冒充原包。

本轮使用完整候选 `NDS-v3-生成器完整候选-v3-未发布.zip`。由项目负责人分发同一精确文件，不共享私人存储链接。解压后把内部 `candidate/` 目录放到仓外并可重命名为 `scaffold-candidate-v3`；`compatibility.json`、双锁与 `scaffold-locks.json` 必须在同一目录。

```text
NDS-v3-生成器完整候选-v3-未发布.zip
├── candidate/（重命名为 scaffold-candidate-v3 便于下面实践）
│   ├── compatibility.json
│   ├── 10 个 .tgz 与 10 个 .sbom.json
│   ├── app.pnpm-lock.yaml
│   ├── plugin.pnpm-lock.yaml
│   └── scaffold-locks.json
└── original-v9-evidence.tsv
```

| 文件 / 合同 | SHA-256 |
|---|---|
| 完整 v3 ZIP | `10c48b93dd78076402a600f1a583198c917efd25cbcbe7a2f30377f05cb333fe` |
| 原兼容目录 compatibility.json | `e9ad47f58c71788107baeedc3523d321cc73745150133c55cf45772f02c0f76a` |
| 新完整封装 scaffold-locks.json | `d2d3d513cb5ef4c02befaa2e1b717abb90e576c2d512bb98bf80e8dd7be205ae` |
| app lock | `ea8039860d5c745883f5c5b1be4f924b742f452bf7d7d82cb295eb8154dfa482` |
| plugin lock | `99c4494f4599f1a6ecdc87543c83688d0ac77528f71f344ee894fd026a09f0e5` |
| 原冻结 AE rc.1 | `749340345183c628eaae487d152138157f81645819248641a555e92408c54fbe` |

在已冻结安装的模板仓根运行 `pnpm packages:check ../scaffold-candidate-v3 ../original-v9-evidence.tsv`，预期 `valid:true` 和 `format:"full-scaffold"`。不要把旧 21 文件 core-only 候选当成完整生成输入；历史旧 v9 作为保留证据不改。新封装保留所有原十包实际 bytes。

Linux 用 `sha256sum <文件>`，macOS 用 `shasum -a 256 <文件>`，PowerShell 用 `Get-FileHash -Algorithm SHA256 <文件>`。判断摘要一致后才继续；本地包不等于整个安装过程无需网络，Vue/Vite/TDesign 等公开依赖仍需已配置的 registry 或完整存储缓存。

### 5.2 目录安全

生成器拒绝覆盖已存在且非空的目的目录、源树内部/祖先、链接逃逸；建议父目录同时放 `nds-web-templ-v3`、解压的 `scaffold-candidate-v3` 和后续的业务目录。首次生成不会自动推送或发布。具体运行示例、生成后的目录和业务排布放在第 17、18 章。

### 5.3 生成器完整封装与质量门禁

![](figures/16-scaffold-envelope.svg)

两条 CLI 共用 `tools/create`，不是第三种独立模板：app 默认围绕独立宿主与对外插件产物组织，pure plugin 只写业务组件与 SDK 合同。生成器依据同一受信封装写入固定锁/归档；开发与发布门禁分离；生产 manifest 读取真实 entry、CSS 及资产，不手填构建文件名。

## 6. 源码地图与阅读顺序

```text
nds-web-templ/
├── src/                    主应用装配（业务、页面、配置、boot）
│   ├── App.vue / ScreenApp.vue   产品根组件
│   ├── boot/               启动顺序：配置、主题/应用、AE、AI、插件、Uno
│   ├── router/             显式路由、M4 授权注册表与投影
│   ├── stores/             宿主账户/布局/壳状态
│   ├── layouts/           薄壳组合（Admin/Screen/Blank/Custom）
│   ├── pages/             路由页面入口
│   ├── features/          业务域及 SDK 定义
│   ├── api/               OpenAPI 生成的调用和类型，不手改
│   ├── plugins/           静态清单和宿主业务装配
│   ├── ai/                AI 界面、入口和传输适配
│   ├── theme/ styles/     宿主主题状态/基础样式
│   └── config/            运行配置解析、产品/导航资源规则
├── packages/             十个消费包＋私有 scripts（共十一包）
├── public/config.js      部署期公开配置，切勿存密码和 token
├── config/               工程治理与开发输入，如 OpenAPI 示例
├── tools/create/         V3 应用、插件生成器
├── build/                Vite/Quasar 构建和 federation、manifest
├── scripts/ tests/       质量、发布候选检查、单测和真实浏览器夹具
├── docs/                 ADR、知识、台账、证据
├── vendor/               冻结 AE tgz；历史包不用于当前依赖
├── pnpm-workspace.yaml / pnpm-lock.yaml
└── quasar.config.ts / AGENTS.md
```

推荐源码顺序：先 `README.md` → `quasar.config.ts` → `src/boot` → `src/router/modules/base.ts` → `src/App.vue` → `src/layouts/admin/AdminShell.vue` → `packages/shell` → `src/features/demo-map/index.ts` → `packages/plugin-sdk/src/types.ts` → `src/boot/plugins.ts` → `packages/platform-runtime` → `packages/access` → theme 三包。不要从所有 tests 或旧迁移记录开始。当前部分历史 `directory-guide.md`、`request-api-v3.md`、CI 旧章节仍提到双 UI、隐式扫描等，请以本版本真实源码与脚本为准，历史验收保留原范围。

### 6.1 根目录：十一包、一套宿主、独立生成与治理

下面以当前 Git 提交的受版本控制文件为准，不把本地 `node_modules`、`dist`、`.quasar`、测试缓存当源码。完整文件索引随本手册源文件提供（`directory-index.csv`、`directory-tree.txt`），可按路径/职责检索；各路径的 Github 链接锁定交接 SHA，而非随分支漂移。

| 路径 | 读懂其职责 | 谁修改、什么时候修改 |
|---|---|---|
| `src/` | 模板宿主和示例业务的装配入口 | 业务开发者改页面/业务/配置，框架维护者改桥接层 |
| `packages/` | 11 个 workspace 包，十个对外候选、一个私有作者工具 | 只在可复用能力确实需要变更时维护，独立版本/exports |
| `tools/create/` | 应用和第三方插件生成器 | 模板维护者改生成规则；升级需新工程真实安装与构建 |
| `build/` | 构建期 federation、代理、UI/产品依赖图审计、插件产物清单 | 构建维护者；不能把运行时业务逻辑塞进构建插件 |
| `public/` | 原样交付的部署配置及 favicon | 运维按真实部署替换 config.js，严禁秘密 |
| `config/` | 工程治理策略、例子 OpenAPI 输入 | 维护者调整治理、合成 API 规范 |
| `scripts/` | 本仓质量、证据、候选、生成器校验命令 | 维护和 CI；不是前端运行时 |
| `tests/` | 单元、集成、真浏览器、独立消费、压力与历史原型 | 各模块开发者；变更对应门禁 |
| `docs/` | 工程知识、ADR、任务和原始验收记录 | 架构师/开发者；新结论需附证据 |
| `patches/` | 固定上游补丁及解释 | 维护者，审计实际差异与锁定版本 |
| `vendor/` | AE 冻结 tgz（含迁移历史），当前锁定 rc.1 | 维护者核对 SHA 与 lock；不用旧 alpha 覆盖 |
| `.nds-api/` | 生成基线与报告，供 API 演进核验 | 由生成命令更新，非运行配置 |
| `.changeset/` | 包级变更/独立版本规则 | 作者依据真实影响范围登记，不一键全仓涨版本 |
| `.github/`、`.gitee/`、`.drone.yml` | 仓库协作模板和 CI 配置 | 维护者复核实际 workflow；不等同已跑托管 CI |
| `.claude/`、`.codex/`、`.cursor/`、`.vscode/` | 开发工具适配和项目协作规则 | 按团队工具需要维护；不属于浏览器 bundle |
| `AGENTS.md`、`README.md`、`CHANGELOG.md` | 工程约束、启动入口、版本历史 | 新人先读；旧历史不覆盖新实现 |
| `package.json`、`pnpm-workspace.yaml`、`pnpm-lock.yaml` | 根脚本/依赖、workspace 连接与冻结版本 | 安装复现以锁为准，审查跨包传递依赖 |
| `quasar.config.ts`、`quasar.extensions.json`、`index.html` | Quasar CLI 构建/boot、扩展登记与浏览器 HTML 壳 | 维护者；不手建第二套入口 |
| `.env*`、`tsconfig.json`、`uno.config.ts` | 构建期变量、类型与工具类 | 真实环境字段不要写明文凭据；业务不新引入第二 UI |
| `nds-api.config.json` | API 来源与生成契约 | API 维护者更新规范后再生成 |
| `eslint.config.js`、`.oxfmtrc.json`、`.oxlintrc.json`、`.editorconfig` 等 | 代码与格式治理 | 不为一次任务扩大例外范围 |
| `playwright.config.ts` | 浏览器验收配置 | 测试维护者，保持合成演示与真实场景区分 |

### 6.2 src：宿主代码究竟是什么，不是什么

| 路径 / 常读文件 | 当前实现与调用方 | 新需求放在哪里 |
|---|---|---|
| `src/App.vue`、`ScreenApp.vue` | 产品根：根据 route.meta 选择外壳与 render guard；Screen-only 独立入口 | 不在此写业务详情或另建 Router |
| `src/boot/runtime-config.ts` | 最先等待部署配置，错误页并抛错 | 改运行配置加载流程；解析规则在 config |
| `src/boot/app.ts` | TDesign、Admin 基础样式、身份主题 hydration、Tab 授权订阅 | 宿主初始装配变化 |
| `src/boot/app-screen.ts` | Screen 固定暗色主题 controller；卸载 dispose | 独立大屏启动，无 Admin 主题 |
| `src/boot/ai.ts` | 只注册助手入口和权限 | 懒加载 Chat 保持到真正打开 |
| `src/boot/plugins.ts` | 创建唯一 PluginHost、Access catalog、guard、拓扑与授权 watcher | 组合层的生命周期，不写插件事务主体 |
| `src/boot/access-service.ts` | 将 serviceName 映射为当前 epoch 的受管 AE 客户端 | 宿主授权/网络边界，避免发原始 URL 和 token |
| `src/boot/uno.ts` | UnoCSS 样式启动 | 工具类初始化，不导入第二套 UI |
| `src/config/runtime.ts`、`deployment.ts` | 运行配置加载、解析与默认规则 | 部署输入校验，不能把任意 URL 当可信 |
| `src/config/product.ts`、`shell-selection.ts` | 产品能力、Shell 选择、未知壳拒绝 | 仅新增经评审的壳能力 |
| `src/config/navigation-resources.ts` | 外部 iframe/links 可信资源定义与来源 | 集成外部系统用注册 ID |
| `src/config/access.ts` | disabled/demo/managed 配置合同 | 真 IAM Adapter 配置入口（尚未验收） |
| `src/config/style.ts` | 宿主默认视觉、预设、布局偏好 | 工程产品默认值；主题编译归 Core |
| `src/router/index.ts`、`screen-index.ts` | Router factory、history/hash、产品 guard | 不注册绕过产品限制的路由 |
| `src/router/modules/base.ts`、`screen-routes.ts`、`paths.ts` | 显式可信静态路由和保留路径 | 增加宿主业务页，隐藏详情同样需 grant |
| `src/router/register.ts` | 静态路由 name/path 冲突检测、addRoute | 不手工扫描目录绕校验 |
| `src/router/access-catalog.ts` | 从静态和活跃插件定义建立可信目录，非挂载 matcher | 保留未授予定义，识别受限直接 URL |
| `src/router/access-navigation.ts` | routeAllowed、菜单/Tab 授权投影 | 统一访问检查，不在六布局各写一套 |
| `src/router/host-navigation.ts` | 可信外链/iframe 目标执行、CSP backstop | 宿主管控外系统，不接受后端任意 URL |
| `src/router/access-demo.ts`、`access-managed.ts` | 合成授权与受管 AE 接口适配 | 企业实际接入在 Adapter；demo 不得充当登录 |
| `src/stores/index.ts`、`auth.ts` | Pinia，账户会话/Access Runtime 订阅 | 权限事实源不可复制 |
| `src/stores/layout.ts` | 将 Theme Runtime / Shell controller 接到个人设置、Tabs、布局 | 修改宿主桥接，不直接改浏览器所有权 |
| `src/stores/shell.ts` | 当前 Shell、主题模式的轻量状态 | Screen-only 使用，不加载 Admin Store |
| `src/layouts/admin/AdminShell.vue` | 薄壳：状态/navigation/chrome/actions、主题编辑 session、资源 scope | 业务壳定制通过端口；Admin UI 内实现归包 |
| `src/layouts/admin/ThemeDock.vue`、`ThemeStudio.vue` | 宿主包装 Theme Studio 懒加载组件与文件工作流 | 主题编辑界面能力归包 |
| `src/layouts/admin/layout-registry.ts`、`use-menu-slicer.ts` | Shell 公共布局/切片的兼容连接 | 不复制算法，检查 package 公开入口 |
| `src/layouts/screen/ScreenShell.vue`、`blank/BlankShell.vue` | 包级外壳的宿主包装 | 非 Admin 的壳样式与弹层隔离 |
| `src/layouts/custom/PortalShell.vue` | Custom portal 可信本地实现 | 局部语义样式，不继承 Admin 全局主题 |
| `src/pages/dashboard/`、`workspace/`、`screen/`、`custom-portal/` | 仪表盘、工作台与路由样例、大屏、门户 | 新页面按业务放置，并显式注册路由 |
| `src/pages/embedded/`、`home/`、`not-found/`、`unsupported-shell/`、`access-denied.vue` | 宿主嵌入、入口及安全错误视图 | 不绕开 iframe 和授权安全规则 |
| `src/features/demo-map/` | Map 插件定义、组件、state、动作和上下文 | 参考建立新的无壳业务域 |
| `src/features/demo-dispatch/` | Dispatch 插件定义、组件、runtime，依赖 Map | 参考跨域 action/event，不直接 import Map state |
| `src/plugins/registry.ts`、`core/index.ts` | 静态业务清单及应用基础装配 | 添加可信预装定义；不是远程 manifest 下载器 |
| `src/plugin-export.ts` | 唯一 App-as-a-Plugin 业务导出 | 应用插件构建时同定义复用 |
| `src/ai/entry.ts`、`engine.ts` | 助手入口、受控传输/会话适配 | 改 AI 网关/交互时检查授权与脱敏 |
| `src/ai/components/` | CopilotDrawer、ConfirmCard、AiBlockRenderer | 展示动作/确认/卡片，不能执行任意模型代码 |
| `src/hooks/access.ts` | 页面 v-can 与 useAccess | 统一按钮控制，执行入口仍需校验 |
| `src/api/factory.ts`、`bind.ts`、`demo/`、`ruoyi/`、`nds-api.manifest.json` | OpenAPI 生成调用和类型/来源清单 | 更新规范并生成；禁止手工修生成文件 |
| `src/nds-request.config.ts` | AE 的 origin、认证 provider、响应策略 | 网络请求装配与认证接入的宿主端 |
| `src/theme/storage.ts`、`settings-session.ts` | 按 app/base/user scope 的存储协同 | 个人偏好事务、跨标签竞态、保存错误 |
| `src/theme/admin-state.ts`、`color.ts` | 当前迁移兼容入口，调用独立主题能力 | 优先改包公共实现而非遗留薄桥接 |
| `src/theme/screen.less`、`src/styles/screen.less` | 大屏独立样式域入口 | Screen 产品主题，不 import Admin Studio |
| `src/styles/foundation.less`、`index.less` | 公共样式基础、Admin 产品样式入口 | 语义 token + Less/CSS Variables |
| `src/assets/imgs/`、`svg-icon/menu/` | 随仓本地品牌与菜单图标 | 本地优先，按语义 ID；远程由资源 manifest |
| `src/typings/` | 路由元数据、env、组件声明 | 修改/扩展类型契约；不删生成声明 |

### 6.3 packages：每个独立包从哪进入

包内 `package.json` 是版本、依赖和公开 exports 的权威；`src/` 是作者源码，`dist/` 构建产物不当业务导入路径。不要跨包 `../../other/src` 导入。

| 包目录 | 关键入口及内部职责 | 消费场景 / 不该做什么 |
|---|---|---|
| `packages/theme-core/` | `src/admin-profile.ts` schema；`admin-compiler.ts`/CSS/overrides/token registry/typography；`official/` 官方固定数据、授权与来源；theme-files 导入导出 | 普通 Vue 或 Node 纯编译，禁止 DOM、业务 Store |
| `packages/theme-runtime/` | `admin.ts`、`screen.ts`、`blank.ts`、`style-owner.ts`；`vue.ts`/editor-context；`persistence.ts`；`assets.ts`/asset-policy/assets-vue | 管理运行时主题域、资源与事务；宿主提供个性化存储/账户 scope |
| `packages/theme-studio/` | `dock.ts`/ThemeDock、`editor.ts`/ThemeStudio；`studio/` 色、字、圆角、阴影、尺寸、预设与文件工作流 | 可选编辑组件，不能创建第二持久化 Store 或进 Screen bundle |
| `packages/shell/` | `layout.ts`、`navigation.ts`、`layout-controller.ts`；`admin/` 六布局 Header/Sider/Tabs/Menu/Brand/Drawer；`screen/` Shell/popup；`blank/` | 与业务、IAM 解耦；宿主注入 state/navigation/chrome/actions |
| `packages/access/` | `contracts.ts`、`validation.ts`、`registry.ts`、`snapshot.ts`、`runtime.ts` | 零运行时依赖的授权事实源，不实现企业登录 UI 或 HTTP |
| `packages/platform-runtime/` | `plugins/plugin-host.ts` 事务；`dependency-graph.ts` topo/semver；`preflight.ts` ownership；`remote-loader.ts` federation；`style-loader.ts`/route-access；`ai/` actions/blocks/context/confirmation/authorization/redaction | 宿主创建唯一实例；不创建第二套 Router/Pinia/AE |
| `packages/plugin-sdk/` | `types.ts`、`index.ts`、`testing/` | 插件开发合同，defineNdsPlugin、ABI 身份、测试 support |
| `packages/hooks/` | `use-boolean`、`use-count-down`、`use-loading`、`use-table`、`use-context`、`use-svg-icon-render` | Vue 组合工具，不包含业务授权策略 |
| `packages/utils/` | crypto、klona、localforage、nanoid、storage | 通用工具，不保存第二份主题或身份事实 |
| `packages/uno-preset/` | `src/index.ts` | UnoCSS preset；构建工具，不是组件库 |
| `packages/scripts/` | `src/index.ts`、`commands/`、config/locales/shared/types | 私有作者 CLI（历史 router/release 命令不作为 V3 业务入口） |

### 6.4 构建、生成与发布：哪些文件影响谁

| 文件/目录 | 具体作用 |
|---|---|
| `build/config/proxy.ts` | devServer 代理配置，不等于生产反向代理 |
| `build/plugins/federation.ts` | 固定五项共享 singleton；Host 与远程必须一致 |
| `build/vite.plugin.config.ts`、`build/plugin-entry.html` | 独立插件构建：expose './plugin'、remoteEntry.js，dist/plugin |
| `build/scripts/emit-plugin-manifest.mjs` | 插件 manifest（身份、入口、完整性、样式等）生成 |
| `build/plugins/unplugin.ts`、`ui-audit.ts`、`product-graph.ts` | 组件自动接入、UI 约束、产品依赖图检查 |
| `tools/create/index.mjs`、`app-scaffold.mjs` | V3 创建应用入口、模板展开、应用身份与产品选择 |
| `tools/create/app-business.mjs`、`plugin-scaffold.mjs` | 应用内业务域样例与第三方插件独立工程生成 |
| `tools/create/candidate.mjs`、`artifact.mjs` | 固定候选包、摘要、产物验证与复制 |
| `tools/create/options.mjs`、`v3-options.mjs`、`target.mjs`、`overlay.mjs` | 参数、目标目录保护、生成覆盖边界；历史入口 legacy-index 不作为 V3 默认 |
| `scripts/release-plan.mjs`、`release-policy.mjs` | 变更、版本和独立发布策略校验 |
| `scripts/release-pack.mjs`、`release-sbom.mjs`、`release-verify.mjs` | 候选归档、SBOM、真实消费与校验；非 registry publish |
| `scripts/verify-generator.mjs`、`verify-generated-dev.mjs`、`run-generator-ci.mjs` | 新工程独立 dev / build 验证 |
| `scripts/check-governance.mjs`、`scripts/governance/` | AR 约束、目录政策、hook ownership 等 |
| `scripts/theme-upstream.mjs`、`probe-ae.mjs`、`probe-shell.mjs` | 官方对齐、AE/Shell 专项探查 |
| `scripts/measure-cold.mjs`、`measure-production.mjs` | 启动/生产度量与原始证据 |
| `scripts/request-demo-server.mjs` | 合成演示服务器，并非企业业务后端 |
| `scripts/verify-*-evidence.mjs` | 指定阶段证据检查，不能代替新的实际测试 |

### 6.5 tests 与 docs：通过什么证明代码正确

| 修改目标 | 对应测试入口 / 阅读证据 |
|---|---|
| 路由、Shell、六布局 | `tests/unit/router-register.test.ts`、`shell-selection.test.ts`、`layout-slicer*.test.ts`、`tests/e2e/shell-navigation-matrix.mjs`、`hybrid-shell-domains.mjs` |
| 插件装卸/失败回滚 | `tests/unit/plugin-host-transaction.test.ts`、`remote-manifest-relative.test.ts`、`tests/m2-plugin.e2e.mjs`、`tests/m5-stress-memory.e2e.mjs` |
| App-as-a-Plugin / 独立包 | `tests/generated-app-composition.mjs`、`tests/e2e/access-generated-composition.mjs`、`tests/foundation-pack-consumers.mjs`、包名对应 `*-package.mjs` |
| 主题编辑、并发、官方对齐 | `tests/unit/admin-official-parity.test.ts`、`admin-theme-files.test.ts`、`theme-runtime.test.ts`、`tests/e2e/theme-runtime-transactions.mjs`、`theme-studio-oracle.mjs`、`theme-assets.mjs` |
| Access / AI | `tests/unit/access*.test.ts`、`ai-security-chain.test.ts`、`tests/e2e/access-navigation.mjs` 和 `access-operations.mjs`；后端仍需单验 |
| 工程治理 | `tests/governance.test.mjs` 等，`pnpm test:governance`；目录/提交/锁/Hook |
| 历史原型和旧证据 | `tests/m0-prototype/`、`docs/verification/`，留存当时版本证据，不拿来替代当前门禁 |

- `docs/decisions/`：ADR 是“为什么这么拆”的架构结论；重点 ADR-0003（远程插件）、0004（产品主题域）、0005（Monorepo）、0006（权限会话）。
- `docs/knowledge/`：当前模块设计和消费说明，优先阅读 v3-platform-runtime、v3-access-contract、v3-theme-runtime、v3-shell-navigation、v3-release-candidates。
- `docs/development/`：开发者入口、生成器、工程治理、当前框架消费者和 IAM checklist。旧 v1/v2 资料留作历史。
- `docs/tasks/`：当前状态、30 项迁移台账、实施方案，与证据库共同区分“实现”“候选验收”“真实环境验收”。
- `docs/verification/`：历次原始测试/失败/复验记录；判断适用候选 SHA 后再引用。
- `docs/architecture/`：已有 Archify 3.1.0 图解是历史 V1（双 UI、request-init、旧隐式路由），不能用于当前 V3。本手册 V2.1 图解独立生成，未篡改原仓旧证据。
- `docs/memory/`：项目知识交接线索，以实际源码和证据为准。

### 6.6 按需求找源码（最常用的开发导航）

| 我想做什么 | 先打开 | 然后验证 |
|---|---|---|
| 新增资产列表和详情 | `src/pages/` / `src/features/`，显式 route modules | 路由类型、直接 URL、权限与浏览器 |
| 增加可插拔调度域 | `src/features/demo-dispatch/index.ts`，对照 SDK types | topo、action、卸载与失败回滚 |
| 修改默认布局 | `src/config/style.ts` / `packages/shell/src/layout.ts` | 六布局、窄屏、Tabs 固定 |
| 增加主题 token | `packages/theme-core/src/admin-compiler.ts` | 官方 parity、导出与跨标签事务 |
| 加接远程图标/字体 | `packages/theme-runtime/src/asset-policy.ts`、`assets.ts` | 白名单、摘要、CORS、失败回退 |
| 增加远程业务插件 | `tools/create/plugin-scaffold.mjs`、`build/vite.plugin.config.ts` | SDK 兼容、共享单例、真实 manifest、权限 |
| 接企业权限系统（待恢复） | `src/router/access-managed.ts`、`packages/access/src/contracts.ts` | 约束不变，真实 IAM 与后端数据权限独立验收 |
| 新增服务 API | `nds-api.config.json`、`src/nds-request.config.ts`、源规范 | 重新生成，不改生成代码；后端鉴权 |
| 调整公共包公开 API | 对应 `packages/*/package.json` exports | 独立打包、固定版本、新工程消费 |



<!-- DIRECTORY_EXPLORER -->

# 第二篇 · 使用者与实施人员：把系统配置成合适的产品

## 7. 认识典型页面与体验检查

| 路径（相对应用 base） | 示例用途 | 观察点 |
|---|---|---|
| `/` → `/dashboard/base` | 默认概览仪表盘 | TDesign 卡片、布局、默认主题 |
| `/workspace/workbench` | 插件工作台 | 插件 A/B、跨模块动作、运行时服务标签 |
| `/workspace/detail/42` | 带 id 的深链接 | 地址直接输入、刷新、Tab 与面包屑 |
| `/workspace/menu/level-3`, `/workspace/menu/level-4` | 三级/四级导航 | 递归菜单与正确选中，不新增重复树 |
| `/demo-map/view`, `/demo-dispatch/view` | 静态插件示例 | 地图状态和调度联动，非真实地图系统 |
| `/screen/command` | 大屏样例（Hybrid/Screen） | 暗色、双模式、独立弹层 |
| `/_nds/custom/portal` | 可信的本地 Custom 示例 | Blank 能力＋局部门户样式 |
| `/_nds/access-denied`、任意无效路径 | 中立错误页 | 不依赖后台主题，不泄露未授权页面 |

所有路径按实际 `VITE_BASE_URL` 前缀访问，例如子路径工程是 `/portal/workspace/detail/42`。默认 `access.mode=demo` 是合成演示账号机制；不能因为可以打开样例而推定生产 IAM 已接。工作台的热加载按钮需要实际可信 manifest 服务，默认没有该服务时出现 ERROR 属预期诊断，见第 18 章。应用首页可能有虚构 KPI、示例状态，不代表连接真实水务数据。

## 8. 六种 Admin 布局：何时选哪一种

| 布局名称 / 值 | 实际导航结构 | 推荐场景 | 取舍 |
|---|---|---|---|
| 左侧菜单 `side` | 内容区 Header；单列侧栏完整树 | 常规中后台、业务层级深 | 默认稳妥，侧栏占水平空间 |
| 顶部菜单 `top` | 全宽 Header；顶栏完整菜单，无侧栏 | 功能较少、横向展示或轻后台 | 深层/大量菜单容易拥挤 |
| 经典混合 `mix` | 全宽 Header 一级菜单；单列侧栏随一级切二级 | 多业务域、大型系统 | 一级切换清晰，侧栏保存空间 |
| 双列菜单 `dual-column` | 内容区 Header；最左一级图标轨＋二级侧栏 | 多一级模块、频繁切换 | 默认图标更紧凑，可配置标题；语义和提示重要 |
| 混合垂直 `mix-vertical` | 内容区 Header 一级；左单列子菜单 | 需品牌固定与顶部模块切换兼顾 | 顶栏宽度随内容区，需窄屏验证 |
| 混合水平 `mix-horizontal` | 全宽 Header 完整导航＋双列侧栏 | 超大型多域门户，既要跨域快速入口又常驻细分模块 | 视觉更复杂，保留给确有需求的场景，不作为普遍默认 |

上述是 `packages/shell/src/layout.ts` 中同一幅能力表；不是复制六套独立路由。页面设置抽屉可调布局、顶部/侧栏固定、面包屑、页脚、自动折叠、多标签、一级轨标题等（具体显示以布局能力为准）。默认左侧菜单、头/侧固定；默认不显示轨标题、不启用多标签，需按需求打开。多标签是工作区状态，不代表浏览器多标签，也不是权限来源；权限撤销时无权 Tab 必须被清理。实际业务验证长页面滚动时固定标签区域、窄窗口折叠及关闭复位；不要为单个业务页修改全局固定定位。最左一级轨默认语义图标，若业务辨识依赖文字可打开标题；避免任意截断前两个汉字。

## 9. Theme Studio：主题编辑与文件工作流

在 Admin/Hybrid 后台的底部工具条，使用「官方推荐」预设（TDesign Default、腾讯云 Tencent Cloud）、「主参数调节」和「主题文件」。受管模式必须具有 `ui:settings` 才能显示和执行；Screen、Blank 不使用这套后台编辑器。

1. 选预设，进入预览草稿而非立刻持久化；选择浅/深/Auto（跟随系统）用实际设置入口。
2. 主参数调节五组：色彩（颜色、功能色与色阶）、字体（字号/行高等）、圆角、阴影、尺寸（组件布局尺寸、间距）。优先使用阶梯/语义 token，明确要覆盖的范围，再逐 token 细调。
3. 界面即时预览；撤销仅作用于当前草稿。确认满意后点击保存，等待保存反馈再刷新。关闭编辑器、切账号、离开相应主题域会取消未保存草稿；保存失败或冲突时不得以页面已经变色当作成功。
4. 底部统一的「主题文件」入口导出 JSON、官方 CSS、NDS CSS，或者导入 JSON。当前有未保存草稿时导入先确认替换；导入仅载入草稿，保存才生效。导出会明确来自当前预览或已保存主题。
5. 「恢复默认主题」先确认再进入预览；若只是试验，可取消。后台通过 settings 权限和主题事务控制用户行为。

| 文件 | 用途 | 注意 |
|---|---|---|
| 官方 CSS | 通用 TDesign token 样式 | 更适合兼容官方 TDesign 的普通 Vue 应用；不含所有 NDS Shell 契约 |
| NDS CSS | NDS Admin 专用的编译样式 | 拿到匹配版本的 NDS Admin 消费；不要直接全局注入 Screen |
| JSON | 可移植主题模型、便于再编辑与审阅 | 保持 schema/版本；导入需验证；不是可执行代码，也不含认证信息 |

**保存作用域**按稳定应用 ID、basePath、用户等隔离。现代安全上下文（HTTPS 或受信任的 localhost）可支持 Web Locks 跨标签协调；不支持时仅保证单标签顺序，UI 有提示，不得同时编辑多个浏览器标签。其他标签相同主题版本已变化时保留草稿并提示冲突，先确认差异再手动重试。设计人员建议输出 JSON＋CSS、说明预设和明暗范围、用固定版本截图并验证表格/表单/菜单/弹层、Screen 隔离；不手工改 localStorage 或删用户配置做“恢复默认”。

## 10. Screen/Blank/Custom：看得见的不同产品行为

![](figures/03-product.svg)

*图 3 · 产品选择、Shell 与主题域：构建产物先限定产品能力，路由 metadata 再选择合法 Shell；主题遵循独立作用域。Blank 也用于安全错误页，Custom portal 属于 Blank capability；Screen-only 禁止 portal。*

- **Screen**：固定暗色语义 token，默认品牌 #38BDF8；`scale` 以 1920×1080 设计视图等比缩放；`fluid-hud` 按实际 viewport 自适应。头部命令条与弹层不被大屏缩放裁掉。界面和 TDesign popup 走局部暗色容器，ResizeObserver 挂载/卸载；必要时宿主提供 AI/返回按钮。大屏业务页面自己负责图表/GIS 和响应式策略，不复用 Admin 菜单和 Studio。受管模式显式无 `ui:settings` 时禁止切换模式。
- **Blank**：无菜单、Tab、工具栏，默认中立 light/#0052D9，用于 404、访问受限、轻量页面。不会继续继承后台的深色品牌和动态 CSS。独立消费者可选择只读 dark，但与个人 Admin profile 无关。
- **Custom**：宿主在本地可信注册表中明确实现，例如 `shell:'blank', shellId:'portal'`，局部 CSS 自定义 accent，不添加第四种 SDK 能力、不从服务器返回任意组件 URL。未知 shell/shellId 或不合产品能力转明确的中立错误页。
- **Hybrid**：切壳时卸载旧浮层、关闭旧编辑器、清理旧主题域/资源，回到 Admin 恢复已保存配置；共用宿主 Router、AE、Access，而不是共用同一 DOM 或样式。

### 10.1 单独构建产品

原仓根的 `.env` 默认 `VITE_NDS_PRODUCT_KIND=hybrid`。团队可在专用构建环境/独立工作树中设置 `VITE_NDS_PRODUCT_KIND=admin` 或 `screen`，保持对应 base。用生成器传 `--product-kind` 更便于实现稳定业务配置。环境变量是构建期，不能通过部署后的 `config.js` 热切换产品类型；`screen` 实际选择 `src/ScreenApp.vue`、`src/router/screen-index.ts` 和 app-screen boot，构建应证明没有 Admin Theme Studio JS/CSS/请求，而非仅隐藏元素。不要使用 Admin-only 的 dist 跑要求 Hybrid 跨壳的测试。

## 11. 部署期配置：主题资源、外链与 API 来源

`public/config.js` 原样进入部署产物；部署者编辑发布目录的同名文件并刷新即可改变运行期配置。文件公开可读，绝不能存密码、Bearer token、API 密钥、租户秘密。默认模板：

```js
window['__NDS_CFG__'] = {
  requestDemo: false,
  access: { mode: 'demo' }, // 仅用于合成演示
  origins: [{
    tag: 'api', baseURL: window.location.origin + '/api/',
    timeoutMs: 30000, authDomain: 'host-sso',
    refreshStrategy: 'host', allowAnonymous: false
  }],
  allowedPluginOrigins: [window.location.origin],
  hostCapabilities: ['canvas-webgl', 'web-worker', 'storage-indexeddb'],
  assetPolicy: { mode: 'local' },
  navigationResources: { allowedOrigins: [], frames: {}, links: {} }
};
```

| 配置项 | 责任方 / 作用 |
|---|---|
| `origins` | 部署者为逻辑服务 tag 映射 URL、超时、受管域；至少一个、tag 唯一。不等于 OpenAPI servers。 |
| `access` | 指定 disabled/demo/managed；缺省 disabled，不在此写用户角色/授权快照。 |
| `allowedPluginOrigins` | 允许加载**可信代码**的精确 origin；默认同源。 |
| `hostCapabilities` | 宿主声明能力，供远程预检，不是用户权限。 |
| `assetPolicy` | 本地资源默认，可选远程图片/字体；与插件来源完全不同。 |
| `navigationResources` | 可信 iframe/外链地址注册表；用户还需独立授权。 |
| `requestDemo` | 仅样例功能开关；不是 IAM 开关。 |

必需字段/未知根键错误将触发配置错误页，阻断业务挂载；可选资源/导航策略解析错误分别安全降级为本地资源或取消外部导航。不要删除必需字段以绕过启动错误。具体外部资源配置、第 15–16 章给出实例；真实 IAM 集成仍暂缓。

# 第三篇 · 原理：框架是如何运转的

## 12. 总体架构与依赖方向

![](figures/01-overview.svg)

*图 1 · NDS v3 总体架构：箭头表示调用/装配关系，不表示时间；虚线表示配置或契约。宿主拥有运行时，插件提供业务能力，外部服务由部署配置映射。*

![](figures/02-packages.svg)

*图 2 · Monorepo 包级依赖：箭头 A → B 表示 A 的 manifest 声明依赖 B（含 peer）；未连线的包不意味着不存在宿主组合关系。紫色是私有作者工具，蓝色为独立消费包。*

核心设计是**组合而非继承**。每个模块拥有一个明确事实源，应用把必要的接口（端口 port）注入通用包。上层可以选择不用某个包：普通 Vue 只消费 Theme Core 作离线编译，不需要 Quasar；独立 Screen 使用 Screen Shell 和主题域，不需要 Admin Studio；插件只需要 SDK 及共享依赖，不需要复制 Platform。Access 是框架处理权限快照的合同，不知道 Vue/TDesign 和特定 IAM 厂商；真实网络与用户身份在宿主 Adapter。Theme、Shell 互相不通过主工程 Store 访问彼此内部状态。业务代码依赖公开 API，不跨模块深入实现。

### 12.1 共有包与真实候选版本（不是线上已发布版本）

| 包 | 版本 | 公开入口／职责 | 依赖原则 |
|---|---|---|---|
| `@nds/theme-core` | `1.0.0-rc.1` | `.`、`/official`、`/model`；纯主题模型、校验、编译、CSS/JSON | 不依赖 Vue/DOM/宿主 |
| `@nds/theme-runtime` | `1.0.0-rc.1` | `/admin`、`/screen`、`/blank`、`/vue`、`/persistence`、`/assets`、`/assets-vue`、`/screen.css` | 管理主题域与资源，Host 所有权 |
| `@nds/theme-studio` | `1.0.0-rc.1` | `/dock`、`/editor`、`/dock.css`、`/editor.css`；可选编辑界面 | 由宿主提供 Runtime 编辑会话 |
| `@nds/shell` | `1.0.0-rc.3` | `/layout`、`/navigation`、`/layout-controller`、`/admin`、`/screen`、`/blank`及相应 CSS | 纯算法入口与可选 Vue UI，不读 IAM/宿主 Store |
| `@nds/access` | `1.0.0-rc.2` | `.`；可信页面注册表、标准授权快照、epoch | 纯合同零运行时依赖 |
| `@nds/platform-runtime` | `1.0.0-rc.3` | `.`、`/routing`；PluginHost、ActionDispatcher/ContextHub/BlockRegistry | 依赖 SDK；宿主注入路由、权限和服务 |
| `@nds/plugin-sdk` | `3.0.0` | `.`、`/testing`；插件声明、强类型契约、共享运行身份 | 第三方依赖唯一契约，不复制宿主 |
| `@nds/utils` | `2.2.0` | 通用纯工具 | 不包含业务规则 |
| `@nds/hooks` | `2.2.0` | 可复用 Vue 组合函数 | 不依赖具体页面 |
| `@nds/uno-preset` | `2.2.0` | Uno 布局规则 | 不创建第二 UI 系统 |
| `@nds/scripts`（私有作者工具，不在十包交付） | `2.2.0` | 根仓工程 CLI | 不进入业务运行时、不发公共包 |

根应用 `nds-web-templ` 为 `3.0.0 private`，不是要上传的 npm 组件库。依赖版本从真实 `package.json` 与 v9 `compatibility.json` 对齐；公共包即使 package.json 标为 private，仍由经审查的本地候选流程形成真实消费归档，并未实际发行。Theme 三包作为固定版本组一起维护，其他包独立版本，可根据实际依赖组合协同升级。

### 12.2 底座依赖版本如何理解

当前基线 Vue 3.5.34、Pinia 3.0.4、Vue Router 5.0.7、Quasar 2.35.0 / @quasar/app-vite 3.10.2、Vite 8.3.4、TypeScript 6.0.3、TDesign Vue Next 1.21.1、官方 theme-generator 1.3.0、tvision-color 1.6.0、TDesign Chat 0.7.0、Zod 3.24.4、AE 3.0.0-rc.1。真正安装版本应看冻结锁。历史的 Naive/Ant 双 UI、SCSS、Elegant Router `gen-route`、AE alpha 分支均不是当前产品操作入口。版本兼容性不是“最新都能装”；包级入口只消费 `package.json exports`，版本修改后走独立消费与回归。

## 13. 启动原理：从打开网址到看到页面

![](figures/05-startup.svg)

*图 5 · 浏览器启动时序：上到下为调用先后（不是耗时）。Quasar 生成入口，App/Pinia/Router 属宿主。此图区分初装定义与授权完成后的注册。*

几点必须理解：

1. Quasar CLI 负责生成入口与 boot，不额外新建 main.ts 绕常规装配。`quasar.config.ts` 使用 `defineConfig`，Vue Router history/hash 根据 `VITE_ROUTER_HISTORY_MODE`；开发域 `127.0.0.1`、默认 9527，构建 publicPath 对应 Router BASE_URL。
2. `src/config/runtime.ts` 等待部署脚本加载并验证；AE configure 不能先于此读取未验证数据。必需配置失败，阻止主界面挂载，提示检查配置，而不是吞错继续向任意地址发网。
3. `src/boot/app.ts` 首屏前同步 hydrate 个人主题，避免明暗闪烁；Screen-only 用 `app-screen.ts`，不初始化 Admin Store。`src/App.vue` 使用 `selectShell`，未授权时 render guard 阻止 route-view。
4. `src/boot/plugins.ts` 组装一个 `createPluginHost`，静态清单由 `src/plugins/registry.ts` 提供；首次 snapshot 之后按授权决定实际可用动态路由。注册插件定义并不代表所有页面/动作都获准。
5. 宿主在卸载、HMR、切号时取消 watcher/guard/服务，释放 instance；不要在 boot 顺手开启业务长连接或重复网络实例。AI Chat Engine 只有真正打开助手才懒加载，不污染首屏。

## 14. 显式路由、导航树、Shell 与滚动机制

### 14.1 路由的真相

路由是 URL 到可信组件的映射；菜单只是导航视图。当前版本在 `src/router/modules/base.ts`、`paths.ts`、`screen-routes.ts` 显式注册，用 `registerNdsRoutes(router, routes)` 检查重复 name/path，真正业务插件也声明路由；不扫描 `pages` 目录生成路由。`meta.shell` 指定壳能力，`meta.shellId` 是可选本地可信实现。`shell` 仅 admin/screen/blank；产品选择 guard 不代替权限 guard。路由名用稳定业务标识，详情页可隐藏菜单但仍需授权。

`src/router/access-catalog.ts` 建立可信目录：静态页面默认 `pageKey=routeName`；插件页是 `pluginId:routeName`，例如 `demo-map:demo-map.view`。动态插件未授权时保留已信任定义的所有权和**非挂载 shadow matcher**以识别已知被禁止的 URL，不实际渲染组件。`src/router/access-navigation.ts` 将权威授权投影到页面可达性、菜单/Tab/搜索/面包屑；目录、显示和用户授权是三个不同判断。

### 14.2 为什么六种布局只需要一份导航树

![](figures/11-navigation.svg)

*图 11 · 从授权菜单到六种布局导航：Shell 接收投影后的 NavTree，不解析后端接口；三类目标由宿主重新授权。*

纯 `@nds/shell/navigation` 树的叶子/分组互斥：组提供 children；叶子必须有一个 `target`。静态视图依据当前精确 route name/path 和最长路径前缀匹配；视觉 fallback 不做跳转、不授予权限。布局能力表是唯一事实源，不在每个 Shell 手写六份 `if/else` 和菜单。`createLayoutController` 管理当前 Tabs、窄屏临时折叠、抽屉等瞬态，不创建第二持久化 Store；偏好通过 `LayoutSettingsAdapter.apply` 向宿主提交明确字段 patch，主题和布局一份设置记录共同协调。页面滚动与标签轨固定由 Shell 管理，业务内部仅控制自己容器的内容高度、溢出和滚动。

## 15. 可信内页、iframe、外链：如何正确集成

### 15.1 联合目标类型与示例

以下演示**纯导航类型**，并不是后台权限快照格式；实际宿主先以可信资源 ID 与 Access grant 解析，完整例见 `docs/knowledge/v3-shell-navigation.md`。

```ts
import { sliceMenuTree, type NavTree } from '@nds/shell/navigation';
const items: NavTree = [{
  key: 'water', label: '供水业务', icon: 'layers', children: [
    { key: 'assets', label: '资产列表', target: { type: 'route', path: '/assets' } },
    { key: 'gis', label: 'GIS 地图', target: { type: 'iframe', resourceId: 'gis.viewer' } },
    { key: 'help', label: '帮助', target: { type: 'external', linkId: 'help.portal', open: 'new-tab' } }
  ]
}];
const view = sliceMenuTree(items, 'dual-column', '/assets');
```

相应部署时，只在确认目标网站允许嵌入、域名可信并得到系统集成许可的情况下，把以下示例字段合并到现有 `config.js`（`.example.com` 仅说明结构，必须替换为自己的地址）

```js
navigationResources: {
  allowedOrigins: ['https://gis.example.com', 'https://help.example.com'],
  frames: {
    'gis.viewer': {
      label: 'GIS 地图', url: 'https://gis.example.com/view', icon: 'map',
      menu: true, allowScripts: true, fallbackLinkId: 'gis.open'
    }
  },
  links: {
    'gis.open': { label: '独立打开 GIS', url: 'https://gis.example.com/view', open: 'new-tab', menu: false },
    'help.portal': { label: '帮助中心', url: 'https://help.example.com/', open: 'new-tab', menu: true }
  }
}
```

| target | 执行方式 | 限制 |
|---|---|---|
| route | Vue Router 内部路径；保持 Tab、深链、刷新 | 真实路由和授权同时存在 |
| iframe | resourceId → `/_nds/embedded/:resourceId` 宿主管控容器 | 默认 sandbox 权限最小；离开/关标签销毁 iframe |
| external | linkId → 可信地址、新标签或同页跳转 | 不新增内部 Tab；新页 noopener/noreferrer |

iframe 默认不授予同源脚本身份、弹窗、顶层跳转或下载；可按需要明确开放 script/form。浏览器及服务端 `Content-Security-Policy`、目标站 `frame-ancestors` / X-Frame-Options 都应遵守，不绕过目标站策略；跨域重定向受控，真实加载不可仅凭 load 事件判断。注册的 fallback 外链需要独立外链授权，iframe grant 不隐式授权它。不可把企业 token 拼到 URL，也不把任意 `postMessage` 当授权，SSO/登录态/跨域通信需真实联调。菜单后台仅给语义 ID，美术 icon 字段仅语义名，不接受任意 URL。部署来源许可与用户访问许可是两道门。

## 16. 主题运行时、资源与样式为什么独立

### 16.1 三层主题模型

![](figures/12-theme.svg)

*图 12 · 主题编辑、编译与持久化所有权：交互编辑与状态存储不是同一层。官方 token 通过 Core 编译，运行时写 DOM；只有宿主会话持久化已确认数据。*

TDesign 官方 token 如 `--td-brand-color`、`--td-text-color-primary`、`--td-bg-color-container`，NDS 自有产品 token 如 `--nds-screen-*` 用于独立视觉域。Core 纯计算不需要 DOM/UI；Runtime 拥有唯一动态样式 owner、根据实际明暗状态apply、通过浏览器 RAF 机制减少中间抖动、绑定/卸载系统主题监听；Studio 不拥有持久化事实，不直接调用全局 Store，不知道 IAM。

持久化的正确顺序：开始草稿捕获已保存主题 fingerprint → 改动预览 → 保存请求带明确字段 → 同 key 的锁内读最新记录并合并 → 检查 scope/epoch、版本是否冲突 → 成功才写入 → 订阅/刷新同步。布局与主题不全量互相覆盖；运行时 Tabs、窄屏临时折叠不写入个人主题；`persist:false` 的临时偏好不能被下一次操作隐式保存。不支持 Web Locks 时只保证单标签顺序。新工程 `VITE_APP_ID` 与标题分开，改变标题不改变稳定 ID；避免 base/user scope 误变形成“配置丢失”。

### 16.2 本地优先、远程可配置、失败可回退

默认资源来自随包本地图标、图片及系统字体，离线启动不依赖 CDN。部署方可按真实场景指定 `hybrid` 或 `remote` 策略，但均保留本地 fallback。Studio 和 Admin Shell 只传语义 ID；Runtime provider 解析路径、检查格式/摘要/MIME、超时或取消，成功产生 Blob/FontFace，卸载清理。Screen/Blank/Custom 本地入口不安装 Admin provider；切换账户先关闭旧编辑器、暂置 scope=null、等待旧消费者卸载，再给最新账户新 scope，避免旧组件用新会话发网。

```js
// 合并到已有 public/config.js；仅演示一个普通图标。
assetPolicy: {
  mode: 'hybrid', version: 'v20261228',
  baseURL: 'https://assets.example.com/nds/theme/',
  allowedOrigins: ['https://assets.example.com'], timeoutMs: 2000,
  resources: {
    'menu.dashboard': { kind: 'image', path: 'menu/dashboard.svg', mime: 'image/svg+xml', maxBytes: 32768 }
  }
}
```

`logo.light/dark/compact`、`font.brand` 必须提供真实 64 位十六进制 SHA-256；普通图标可选但建议校验。不要复制示例假摘要。解析地址包含 version 路径，发布新资源用新版本目录。允许精确 origin（HTTPS；HTTP 仅同源），禁止任意 JS/CSS、路径穿越、未允许的 URL、重定向或查询、携带 cookie/Authorization。服务器应提供 CORS、正确 MIME，CSP 开放必要 connect-src/img-src blob；Web Crypto 不可用时 digest 验证安全回退。最多 64 条清单、32 缓存任务、单 scope 8 MiB，图像最大 256 KiB、字体 2 MiB，超时 100–10000 ms（默认 2000）。校验错误仅禁可选远程资源，不让本地 UI 无法启动。实际 mock CDN 已测，生产 CDN 和企业代理/CSP 尚需实际验收。

### 16.3 独立普通 Vue 消费最小片段

先由维护者提供同批归档与依赖组合，不能假设私服已发布。只需要纯编译：

```ts
import { defaultAdminTheme, compileAdminTokens } from '@nds/theme-core';
const profile = defaultAdminTheme('#0052D9');
const tokens = compileAdminTokens(profile, 'light');
// 原始 token 可能是 var(--td-...) 别名；需要最终值时用 Core 的 resolveToken。
```

需要 Admin 动态样式时由宿主持有唯一 controller：

```ts
import { defaultAdminTheme } from '@nds/theme-core';
import { createThemeStyleController } from '@nds/theme-runtime/admin';
const owner = createThemeStyleController(document);
owner.apply({shell:'admin', mode:'light', sideMode:'light', brand:'#0052D9', profile:defaultAdminTheme('#0052D9')}, true);
// 宿主真实卸载时 owner.dispose()；不要每个组件创建一个 owner。
```

普通 Vue Shell 消费还需 Vue/Router/TDesign 及 TDesign 官方基础样式，按公开入口显式导入 CSS，例如 `@nds/shell/admin.css`；`AdminShell` 传 `state/navigation/chrome/actions` 四组端口，业务 `<router-view/>` 插入，`theme-workbench` slot 可选。独立 Screen 用 `@nds/shell/screen` + `/screen.css`、`@nds/theme-runtime/screen` + `/screen.css`，不 import Admin。独立消费接口完整例见第 30 章源码索引。不要直接 import 另一包 `/src/...`。

# 第四篇 · 业务开发实战：从模板到自己的工程

## 17. 实验一：建立供水门户与独立大屏

**目的：** 创建一个独立业务工程并验证不同产品的初始结构；使用第 5 章已核对的候选目录，不需要真实 IAM 或业务数据。以下假设 `scaffold-candidate-v3` 在模板的父目录中，所有命令在标注的目录执行。

```sh
# 模板仓库根目录
pnpm scaffold:app --dir ../water-portal --name water-portal --app-id water-portal --plugin-id water-business --plugin-version 1.0.0 --product-kind hybrid --base-path /portal/ --candidate-dir ../scaffold-candidate-v3
cd ../water-portal
pnpm install --frozen-lockfile
pnpm typecheck
pnpm dev
# 终端提示启动后访问 http://127.0.0.1:9527/portal/
# 停止 dev 后构建：
pnpm build
pnpm build:plugin
pnpm preview
```

生成时即从完整封装复制已经核验的独立锁；首次 `pnpm install --frozen-lockfile` 证明按锁安装；当缓存完整可再运行 `pnpm install --frozen-lockfile --offline`，且 lock 必须逐字节不变。`config/nds-app.json` 是生成工程自己的身份定义；`.env` 固定 `VITE_APP_ID`、base 和 product-kind。不要把两个工程都命名成相同 plugin-id 或 app-id；版本改动需要身份文件和真实输出一致。

```text
water-portal/
├── config/nds-app.json       appId / pluginId / version / namespace / prefix / shells
├── src/features/generated-business/index.ts + style.css
├── src/plugins/registry.ts  预装清单，包含同一个 generatedBusinessPlugin
├── src/plugin-export.ts     远程导出入口，指向同一业务定义
├── vendor/nds-packages/     固定十包 tgz、SBOM 与 candidate.lock.json
├── public/config.js         合成 demo 与部署配置
├── package.json + pnpm-lock.yaml
├── dist/spa/                 pnpm build 的独立 SPA
└── dist/plugin/              pnpm build:plugin 的 manifest、remoteEntry、资源
```

实际生成工程根文件、`public/config.js`、manifest 和 `vendor/nds-packages/candidate.lock.json` 必须检查。`packages/` 公共源代码不复制进去；独立应用生成的是业务宿主骨架和固定归档，不是薄 `npm create` 拉取未发布依赖。它有自己实际的 scripts；当前生成器不复制模板的全部治理命令，**不要在生成工程盲目运行原仓 `packages:build` 或 `test:governance`**。业务团队保留自己的测试并按原仓可复用的治理原则补充验证。

再生成独立 Screen（回到模板根目录）：

```sh
pnpm scaffold:app --dir ../water-screen --name water-screen --product-kind screen --base-path /screen-app/ --candidate-dir ../scaffold-candidate-v3
cd ../water-screen
pnpm install --frozen-lockfile
pnpm typecheck
pnpm build
pnpm preview
```

注意：旧 V2.1 默认 Vite preview 曾发生子路径 config.js 返回 HTML 的问题。V2.2 生成器已使用与构建一致的 preview 配置，直接 `pnpm preview` 即可；仍需实际验证 config.js 的 JS MIME、深链及刷新。以终端显示的 base 与端口访问。预期 `/screen-app/` 跳 `/screen-app/screen/command`，后台菜单/Studio 不存在；该生成工程自身业务 ID 默认为 `water-screen-business`，生成业务路由位于其 mountPrefix `/water-screen-business/view` 并使用 `screen` 能力。验证深链刷新、模式切换、450/1080p/4K 实际布局和弹层；真实独立 Screen 应检查构建图与网络请求。关于地址端口与部署代理见第 25 章。

## 18. 实验二：开发并加载一个第三方 GIS 扩展

**目的：** 将业务交付为宿主可安装的模块，而非复制整个后台。以下代码沿用脚手架实际生成的最小插件，示例只显示标题和返回 ping，不提供真实 GIS 功能。

```sh
# 在模板根目录
pnpm scaffold:plugin --dir ../gis-extension --id gis-extension --version 1.0.0 --title "GIS 业务扩展" --candidate-dir ../scaffold-candidate-v3
cd ../gis-extension
pnpm install --frozen-lockfile
pnpm typecheck
# 可先运行 pnpm dev 体验纯插件 playground，Ctrl+C 后再执行生产构建。
pnpm build
pnpm preview --port 19541
```

纯插件生成器包含真实 PluginView.vue、CSS、SVG、可独立运行的 playground（SDK mock，只是本地调试，并非真实授权），生产使用 Module Federation manifest 与 version 限定远程容器 `gis_extension__v1_0_0`，输出 `dist/manifest.json`、`dist/remoteEntry.js` 及资源，预览服务的 manifest 应可通过 `http://127.0.0.1:19541/manifest.json` 访问。独立插件的 `preview` 目的是提供构建资源，插件不是独立业务宿主，无完整 Admin Shell。

### 18.1 只在本地合成演示中试装

在**另一个终端**启动模板或已生成的后台宿主。插件服务是另外一个 origin；在该测试宿主的 `public/config.js` 把 `allowedPluginOrigins` 临时精确设置为 `[window.location.origin, 'http://127.0.0.1:19541']`，保持 `access:{mode:'demo'}`；不要把通配 `*` 或陌生域名开放给生产。浏览器打开宿主 `http://127.0.0.1:9527/workspace/workbench?remoteManifest=http%3A%2F%2F127.0.0.1%3A19541%2Fmanifest.json`（子路径宿主附加 base），点击「热插拔加载远程插件包」，状态应为 `LOADED:gis-extension@1.0.0` 并出现 `/gis-extension/view` 菜单/页面。开发代理、CORS、远程路径由可信测试服务实际配置；失败时在 Network 查看 manifest/entry/资源、Console 看预检失败原因，不弱化白名单或校验。

受管生产模式**不使用 demo URL query 作为装载入口**，必须有后台授权且宿主可信装配命令。Demo 的 `__NDS_PLUGIN_HOST__` / `__NDS_AUTH_STORE__` 仅调试，绝不能用于生产或“绕过”权限。示例卸载可通过宿主公开 `disposeAll`/相应插件卸载接口在授权测试代码完成，不删除 DOM 代替卸载。结束时停止测试服务并恢复测试 config。引入真实外部站点或账号应另审批验收。

### 18.2 插件合同：身份、路由、动作与资源释放

从实际生成的 `gis-extension/src/index.ts` 扩展，路由组件不能携带宿主 Shell：

```ts
import { defineComponent, h } from 'vue';
import { z } from 'zod';
import { defineNdsPlugin } from '@nds/plugin-sdk';
const MainView = defineComponent({
  name: 'GisView', setup: () => () => h('section', { class: 'nds-card' }, 'GIS 台账')
});
export default defineNdsPlugin({
  id: 'gis-extension', version: '1.0.0', shells: ['admin', 'screen'],
  mountPrefix: '/gis-extension',
  routes: [{ path: 'view', name: 'gis-extension.view', component: MainView,
    meta: { title: 'GIS 台账', icon: 'map', shell: 'admin' } }],
  actions: [{
    name: 'gis-extension.ping', description: '模块健康检查',
    risk: 'read', allowedCallers: ['user', 'plugin'], permissions: ['gis:read'],
    inputSchema: z.object({ echo: z.string() }),
    outputSchema: z.object({ pong: z.string() }),
    handler(input) { return { pong: z.object({echo:z.string()}).parse(input).echo }; }
  }]
});
```

此片段演示 SDK 公开契约：实际演示默认账号不具备 `gis:read`，不要把动作拒绝当作加载失败；若仅运行生成默认 ping，请保留脚手架的样例权限策略，真实业务需从宿主受控授权得此码。升级 `version` 时同时核实 Vite 联邦容器名、manifest 生成器与实际 export 身份（独立插件脚手架的 `vite.config.ts`、`scripts/emit-manifest.mjs` 使用初始固定 ID/version；应用生成器由 `config/nds-app.json` 读取）。未经真实 build 和验证的手改 manifest 不可当成兼容升级。

## 19. 实验三：给现有应用新增一个业务页面

新业务优先聚合在 `src/features/<domain>`，路由页 `src/pages/<domain>` 是组合入口。以下以资产列表为例，不需要真实服务，先做本地静态数据；适用于生成的 Admin/Hybrid 宿主或模板原仓。不要假装样例是生产资产。

1. 新建 `src/features/water-assets/components/AssetList.vue`，只负责表格（组件使用 TDesign，TypeScript 明确类型）。

```vue
<template>
  <t-table row-key="id" :data="rows" :columns="columns" />
</template>
<script setup lang="ts">
interface AssetRow { id: string; name: string; status: string }
const rows: AssetRow[] = [
  { id: 'DEMO-001', name: '演示管段', status: '正常' },
  { id: 'DEMO-002', name: '演示阀门', status: '待检查' }
];
const columns = [
  { colKey: 'id', title: '资产编号' },
  { colKey: 'name', title: '资产名称' },
  { colKey: 'status', title: '状态' }
];
</script>
```

2. 新建 `src/pages/water-assets/index.vue` 为路由页，组合业务子组件，不复制整体布局：

```vue
<template>
  <section class="water-assets">
    <h2>管网资产</h2>
    <AssetList />
  </section>
</template>
<script setup lang="ts">
import AssetList from '../../features/water-assets/components/AssetList.vue';
</script>
<style scoped lang="less">
.water-assets {
  padding: var(--td-comp-paddingLR-l);
  color: var(--td-text-color-primary);
  background: var(--td-bg-color-container);
  border-radius: var(--td-radius-medium);
}
</style>
```

3. **显式登记路由**：在 `src/router/modules/base.ts` 的 `baseRoutes` 数组兜底路由之前加入如下记录；或独立模块导出 RouteRecordRaw[] 后在 base 明确组装。不要执行旧 `gen-route`，也不要在多个布局复制。

```ts
{
  path: '/water-assets/list',
  name: 'water-assets-list',
  component: () => import('../../pages/water-assets/index.vue'),
  meta: { title: '管网资产', icon: 'layers', shell: 'admin',
    group: 'workspace', groupTitle: '工作台' }
}
```

4. 启动 dev，默认 demo adapter 按真实目录产生演示菜单，打开 `/water-assets/list`（base 前缀按工程）；菜单/当前路径正确，刷新可达。正式受管模式需后台获准并下发 `pageKey:'water-assets-list'` 独立 route grant 与菜单叶子，未授权应该拒绝。页面只需路由授权时不代表资产读写 API 有权。
5. 新增真实 API 与逻辑时在 features 内按需增长 `api.ts/types.ts/composables/`；API 生成物不手改，不将无关 helpers 变成共享包。页面加入 loading/error/empty，验证移动端、主题切换、权限拒绝、参数深链与刷新。最后 `pnpm typecheck && pnpm build`，若原仓还需单测与治理（第 27 章）。

如果资产本身可能在未来作为独立远程模块使用，应更倾向从 `src/features/generated-business/index.ts` 或自己的 `defineNdsPlugin()` 登记路由。**普通静态 host 路由不自动成为远程插件路由**：只有 `src/plugin-export.ts` 指向的 SDK definition、其 routes/actions/slots 才是可组装交付的能力。想让三方可用，先写无壳部分再被静态清单和远程入口共同引用。

## 20. App-as-a-Plugin：A 和 B 如何互为插件、C 装配 A+B

### 20.1 一个业务定义，三种运行模式

![](figures/04-composition.svg)

*图 4 · App-as-a-Plugin 的互装模式：三个宿主各自独立运行；单个宿主中只存在一套平台。A/B 的业务构建互为可选插件，不能形成双向必需依赖。*

创建 water-business A、gis-business B、portal-business C 各自稳定 appId/pluginId 与版本，使用同批 candidate；各 `pnpm build` 为独立产品，各 `pnpm build:plugin` 为可装配业务。用真实 manifest 目录部署相对资源（生成器 `./remoteEntry.js` 相对 manifest 所在地址解析），宿主预检其来源/能力/身份/SDK 兼容并装配。根原仓的 demo-map 插件构建有自己的默认 localhost base；生产按实际分发路径配置，并检查真实 manifest，不混用根示例与生成器默认相对路径。

**互装不是循环依赖。** A 的业务插件可以被 B 装配，B 可被 A 装配；只要单个宿主活跃依赖图不出现互相 `requires` 的必需循环、冲突 ID 或路由命名。`requires` 为必需依赖与 SemVer，`optionalRequires` 表示可选；不要人为造两个必须同时启动的循环。在 C 内通过批准的 actions/event 通信，而不是 `import '../B/src/stores/...'`。若 B 不存在，A 应降级/拒绝跨调用，不开第二 Router 或把 B 的前端 token 复制给 A。

### 20.2 宿主装配、卸载和升级的原理

`@nds/platform-runtime` 由 `createPluginHost` 创建唯一宿主实例。可信静态定义直接安装；远程装载大致流程：

详见图 7、图 9 与下文 20.5、20.7 的逐步时序。

Vue、Pinia、Vue Router、TDesign Vue Next、Plugin SDK 五个 shared singleton 要在宿主与远程一致，避免两份响应式对象或 Router 破坏一致性；Zod 校验 SDK 输入输出，Platform 本身只宿主持有。Plugin id、namespace、mountPrefix、路由名/action 名唯一；`/_nds` 是宿主保留命名空间。声明 `install(ctx)` 与 `ctx.onDispose()` 对称管理事件、定时器、订阅、请求/Three.js/WebGL 等资源；页面 Vue 的 `onUnmounted` 也负责实例内资源。关闭活跃页先由 Router 选择已授权 fallback、再卸载，导航取消不能盲目破坏当前页。

```ts
// 宿主可信装配代码片段，不是浏览器开放给任意用户的指令。
import { inject } from 'vue';
import type { PluginHost } from '@nds/platform-runtime';
// 位于宿主已提供实例的 Vue setup 中：
const host = inject<PluginHost>('nds-plugin-host');
if (!host) throw new Error('Plugin host unavailable');
const loaded = await host.loadRemoteManifest('https://plugins.example.com/gis/v1/manifest.json');
// 在获得同一宿主授权且不再使用时：
await host.unloadPlugin(loaded.instance.pluginId);
```

该片段需在宿主已完成注入的 Vue setup/受控任务中运行；完整宿主在 `src/boot/plugins.ts` 获取注入实例，独立普通 Vue 可用下面的接口组织自己的宿主（变量均由应用提供，不是自动 IAM）：

```ts
import { createPluginHost } from '@nds/platform-runtime';
const host = createPluginHost({
  app, router, pinia,
  allowedOrigins: ['https://plugins.example.com'],
  getShell: () => 'admin', getThemeMode: () => 'light',
  getCurrentUserId: () => currentUserId, getPermissions: () => currentPermissions,
  getFallbackRoute: () => ({ name: 'home' }),
  getServiceClient: tag => resolveAuthorizedService(tag),
  // 实际受管宿主还应提供 getAuthorization、canRegisterRoute 等端口。
});
app.provide('nds-plugin-host', host);
app.onUnmount(() => { void host.disposeAll(); });
await host.installBatch(trustedStaticPlugins);
```

兼容/入口摘要帮助拒绝不匹配，但**远程可信 JS 与宿主同执行上下文，不是隔离沙箱**；生产需独立批准供应、签名/来源、固定版本、CSP、安全审计与实际回退。若外部系统不可信、不能受契约约束，采用受控 iframe/外链或独立部署，不加载其代码。完整的普通 Vue 独立宿主示例见 `docs/knowledge/v3-platform-runtime.md`。

### 20.3 五类“插件”到底有什么区别

初学者常把所有扩展都叫插件，但加载时间和责任不一样。不要把 npm 安装、Quasar Boot、Theme Studio 与远程业务的生命周期混为一谈。

| 类型 | 形成/装配时间 | 入口/机制 | 运行期能否卸载 |
|---|---|---|---|
| 构建工具扩展（Quasar/Vite/Uno） | pnpm install 后 dev/build | `quasar.config.ts`、`build/plugins/` | 构建配置，不是业务热插拔 |
| AE 请求扩展 | 构建登记、浏览器 boot 时初始化 | `quasar.extensions.json`、AE boot、`src/nds-request.config.ts` | 宿主生命周期，业务插件不可销毁整个 AE |
| 独立框架包 / 可选 UI | 构建依赖 + 按需 import | `packages/theme-*` / shell / platform 等 | 模块由宿主消费；组件卸载与资源 dispose，不是 MF 插件 |
| 静态业务插件 | 构建导入，启动运行时装配 | `src/plugins/registry.ts` → installBatch | 可以通过 Host 的实例级逻辑释放；代码已属于宿主构建 |
| 远程业务插件 | 按用户请求及授权、运行时异步取 manifest | `loadRemoteManifest` → Module Federation → installPlugin | 逻辑卸载、释放路由/样式/动作等；已加载 ESM 代码未必从浏览器内存消失 |

**同一个 NdsPlugin 定义 ≠ 插件实例。** 定义包含稳定 `id` + `version` + routes/actions/slots/contextProviders 等；Host 产生临时且唯一的 `instanceId`，记录 activeMap 与资源所有者。升级同一 pluginId 时换实例，不应让上一个实例的清理撤销新实例的资源。不同 pluginId 不能占用相同 route/action/block/slot 标识。静态装载没有下载 admission，但仍走相同依赖、冲突、事务和授权门禁；静态信任由宿主在构建期间审查。

### 20.4 批量装配和依赖图：为什么 Dispatch 不会比 Map 先加载

![](figures/06-static-dependencies.svg)

*图 6 · 静态插件批量加载：Map 先于 Dispatch：registry 故意逆序：[Dispatch, Map]。硬依赖图、版本和环在安装前检查；每个插件单独事务，批量不是全有全无。*

真实实现 `src/plugins/registry.ts` 声明 `[demoDispatchPlugin, demoMapPlugin]`；Map A 为 3.0.0，Dispatch B 声明 `requires: {'demo-map': '^3.0.0'}`。数组顺序并不是生效顺序。Host 调用 `assertAcyclicActiveGraph` 对将替换的节点 + 当前 active 节点做环检测；再 `resolvePluginOrder` 用 Kahn 算法：A 入度 0，B 入度 1。A 先出队并成功安装，B 入度变为 0，B 才安装。无依赖的多个节点保持算法队列顺序，不应据此构建隐形耦合。

| 依赖条件 | 行为 | 建议 |
|---|---|---|
| requires 已在本批或 active 存在且版本满足 | 正常排序；批内先依赖后使用方 | 必须声明稳定 ID 和真实 SemVer |
| requires 缺失/版本不符 | 安装前拒绝，不运行目标钩子 | 先装依赖或升级兼容版本 |
| optionalRequires 缺失/不符 | 记录 degraded warning，可继续 | 业务自己处理能力缺失，不能盲调用 |
| optionalRequires 存在且匹配 | 批内参与排序 | 不能用 optional 设计可用依赖的环 |
| 环、重复 ID、新版破坏现存依赖范围 | 预检拒绝 | 降低依赖方向或定义明确服务契约 |
| 独立 A 安装成功，随后 B.install 抛错 | B 的事务清理；A 不自动被 batch 回滚 | `installBatch` 是逐个 await 的安装，不是跨插件原子事务 |

注意：当前 `loadRemoteManifest` 一次处理一个 manifest；它验证依赖已存在于 activeMap，**不自动按 requires 从网络递归下载依赖**。运维/宿主按明确可信目录和前置顺序加载。当前手动卸载方法也未实现“级联卸载所有依赖者”或自动阻止卸载仍有 depends 的节点；业务/装配器应先关闭依赖者，或者保证其调用失败可降级。Map 示例卸载后 Dispatcher 会找不到原动作，B 的调用失败显示 BLOCKED，而不会重新实例化 A。说明这一点是为了让业务设计匹配现实，不是把未来增强写成现有能力。

### 20.5 Module Federation 与远程装载的真实先后

![](figures/07-remote-load.svg)

*图 7 · 远程插件加载：Manifest → MF → 事务：远程脚本属于可信代码，同执行上下文并非沙箱；entry 摘要检查不等于签名，也不覆盖所有 chunk/CSS。步骤 10 的刷新是异步的，可与步骤 11 并行。*

1. **Host admission**：捕获 session 并检查 `plugin:load`。Manifest URL 精确匹配 allowlist，fetch 禁重定向；得到 id 后检查该 id 的加载权限。
2. **Manifest 元数据门禁**：相对 entry/styles/assetsBase 以 manifest 地址解析；id/version/sdkRange/integrity 等字段齐全，SDK 范围、host capabilities、依赖图匹配，拒绝未配置来源。
3. **Federation**：对 entry 先 fetch 并校验 SHA-256；之后通过 `registerRemotes` 和 `loadRemote` 读取 remote export。模块容器以 id + version 构造稳定身份/URL，真正导出的 `id/version` 必须等于 manifest。Vue、Pinia、Vue Router、TDesign、SDK 五个共享运行时只存在宿主 singleton。
4. **样式加载**：manifest styles 逐个挂载 link，origin 再检查，使用 instance 标记并 await load；网络错误、取消清理已创建 link。
5. **定义预检与 staging**：实际 export 的 requires 优先，未声明才使用 manifest；检查跨插件冲突、保留路径、可信目录，创建 instanceId、上下文并执行可选 install。此时远程 JS 已执行，preflight 不是 JS 隔离屏障。
6. **可逆 commit**：登记授权可见 routes、actions、blocks、providers、slots 以及所有权；`activeMap.set` 之后 boot watcher 更新 Catalog、refresh Access，授权快照到达才 syncRouteAccess。首次加载期间有“定义已安装但路由尚未可见”的正常窗口，不要直接断言 commit 返回就表示新页已经授权。
7. **边界**：校验入口摘要，而不是签名、每 chunk/CSS 的独立摘要或全量内容固定；远程代码仍与宿主同一 JS 执行环境。私服的不可变版本 URL、审核签名和下游资源完整性是生产分发层需要额外完成的事情。

要理解发包时序，还需看 `build/vite.plugin.config.ts`：先 Vite MF 构建 expose './plugin'，`emit-plugin-manifest.mjs` 根据实际 dist/plugin 文件计算入口摘要并生成部署清单。生成器的独立插件工程使用自己的构建配置；宿主 SPA 构建不会自动发布远程插件。

### 20.6 跨插件通信、AI 和请求路径：分别走什么通道

![](figures/08-cross-action.svg)

*图 8 · Dispatch 调用 Map：动作与事件：实仓演示：B 不导入 A 内部 store，而通过宿主 Dispatcher 及事件总线。事件是通知，不能取代鉴权。*

Map 提供 `demo-map.flyTo` 的 schema、caller、risk、permissions、handler；Dispatch 的按钮经 `ctx.actions.dispatchDynamic` 发起，Host 强制 caller=plugin。Dispatcher 捕获授权并校验权限/实例/输入，执行 Map 的 handler 后检查输出，B 用自己的 schema 验证返回。Map 更新自己的 state 并发布 `demo-map.moved`，B 在 install 注册监听得到事件，两个模块没有私有 state import。

- **Action（请求-响应）**：希望得到确定成功/失败和结构化结果；使用稳定 namespaced name、schema 与权限。非受信 AI 也必须经过同一 Dispatcher，危险动作另走人工确认。
- **Event（通知）**：发布已发生的业务变化，使用 namespaced event，消费者可选。当前事件总线是同宿主内存的同步通知，不是分布式消息队列，不保证重放、持久或跨浏览器 tab。同一事件不可用于跳过用户授权；直接调用监听器不是安全审计机制。
- **Slot（可替换 UI）**：宿主明确插槽契约，插件提供无壳组件；卸载后只删除属于该 instance 的 slot。
- **Context provider / AI block**：按宿主注册的 ID 提供受控、脱敏数据或类型化 UI 卡片，不是把组件 JS 交给模型生成。
- **Service Client**：`ctx.getRequestClient(serviceName)` 返回绑定 session epoch 的逻辑 AE 接口；无需复制宿主认证、路由、请求实例。见图 10。

### 20.7 安装、同 ID 升级、失败回滚和卸载

![](figures/09-lifecycle.svg)

*图 9 · 单插件生命周期：升级、回滚、卸载：实线为正常路径，虚线为失败或授权撤销路径。JS Module Map 不能保证真正卸载；可回收的是宿主登记资源与插件自行清理的副作用。*

预检失败：删除本次已挂样式，旧实例仍在。Install 抛错：逆序执行已经登记的 disposers，再删除样式；业务 install 内已经发出的外部写入/不可逆操作不会被前端 自动回滚，所以 install 应仅登记可释放资源。commit catch 按逆序执行撤销栈、移除新资源、恢复旧版可见路由和所有权。成功后 activeMap 已切换新实例，再清理旧实例，旧 deactivate 抛错记录 cleanupErrors，不撤掉已经成功的新版本。

卸载有两种时序：

- 主动卸载：检查 `plugin:unload:<id>` → 是否正在插件页 → Router fallback → 若仍在该页或导航取消则中止 → 验证实例没有被并发替换 → activeMap.delete → cleanup。必须保证 fallback 可访问。
- 授权撤销：受管用户/tenant 或指定插件加载权限改变 → 立即撤销实例登记能力和资源（cleanup 在 await deactivate 前执行）→ 删除 activeMap → 重新投影授权与页面 fallback；旧 session 的异步结果不能恢复能力。

资源清理表：

| 资源 | 谁创建 | 谁回收 |
|---|---|---|
| route 记录、route name/path 所有权 | Host commit | removeRoute 回调与 owner map |
| actions / AI block / context providers | Host registry | unregisterByInstance |
| slot | Host commit | slotInstanceOwners 校验后删除 |
| stylesheet link | remote style loader | styleEls.remove |
| events listeners | ctx.events.on | 自动登记 off disposer |
| 定时器、网络订阅、WebGL、地图事件 | 业务代码 | ctx.onDispose / 组件 onUnmounted，必须自己写 |
| AE 实例、Vue App / Pinia / Router | 宿主 | 整个宿主卸载；某插件卸载不可销毁 |
| ESM/Federation module map | 浏览器 / MF | 无通用强制卸载保证，不能宣称每次卸载释放全部 JS |

建议最小回归：故意缺依赖、不兼容版本、同 ID 升级失败、数组逆序、路由/action 冲突、样式加载失败、活动页导航取消、切号撤权、两域互装及重复装卸。检查不仅能看到页面，还需记录 activeMap、实际路由、资源元素与动作调用状态。现有对应测试为 `tests/unit/plugin-host-transaction.test.ts`、`tests/m2-plugin.e2e.mjs`、`tests/generated-app-composition.mjs`、`tests/e2e/access-operations.mjs`、`tests/m5-stress-memory.e2e.mjs`。原 v9 的完整验收见第 29 章，此处图解更新不会宣称再次执行整套产品测试。


## 21. 网络请求与 OpenAPI：数据如何流动

### 21.1 三份配置分别解决三个问题

![](figures/15-api-config.svg)

*图 15 · API 设计期与运行期配置分工：开发输入生成类型和调用工厂；部署地址由公开 config.js 运行时解析。两条链在宿主 AE 实例处汇合，绝不在生成代码中固化生产秘密。*

- `nds-api.config.json` 描述 API 规范来源、逻辑 origin、筛选、alias、生成目录。当前 demo 读取 `config/request-demo.openapi.json`；ruoyi 是历史示例真实规范 URL 和两个 operationId，当前默认 `config.js` 只有 `api`，**不保证 ruoyi 可达或已接真实 IAM**。
- `public/config.js` 描述部署期 `tag/baseURL/timeoutMs/authDomain/refreshStrategy/allowAnonymous`，实际 URL 改变无需重打包可通过刷新生效。只配置网络地址/访问模式，绝不放秘密。
- `src/nds-request.config.ts` 在 AE configure 读取已验证配置，配置 origin、Bearer provider、RuoYi 示例业务响应策略（code/msg、200 成功、401 认证拒绝）；当前样例从 sessionStorage 读取 `nds-access-token`，这是**宿主接入示例槽位**，不是完整登录实现，不把真实凭据写入脚本或报告。生产登录与刷新生命周期由真实受管认证服务实现。

### 21.2 从规范生成调用（不手写生成 DTO）

在包含 `nds-api.config.json` 的模板根目录操作；若生成业务工程尚未复制该配置，先根据本工程实际 source 配置建立对应描述，不能盲拷原模板的 RuoYi 连接地址。已采用基线和生成 TS 随仓管理，日常启动无需自动 pull。

```sh
pnpm exec nds-api check --source demo
pnpm exec nds-api pull --source demo  # 拉候选，不自动采用
pnpm exec nds-api diff --source demo  # 审阅规范变化与影响
# 确认候选后才执行下一条；只示范实际更新时的人工选择：
pnpm exec nds-api apply --source demo
pnpm exec nds-api generate --preview --source demo
pnpm typecheck
```

CLI 以冻结 AE rc.1 的 `pnpm exec nds-api --help` 实际输出确认参数；未变规范可只使用既有生成物/预演，不反复 apply。对真实后端变更先协调契约、审查 diff/影响、采用再重新构建与真实请求测试；只跑 `check` 不是接口已联通。`src/api/**` 中 `.ts`、manifest、采用 `.nds-api/baseline` 与报告不可手动编辑以掩盖变化，候选临时数据不提交。不要使用旧 alpha.13/double-UI 文档中的已移除 `dev:request-demo` 或 `build:naive`。

### 21.3 业务调用

当前模板确有 `api.demo.example.getEcho`、`getFailure`、`api.ruoyi.default.getCaptcha/getCurrentUser` 等生成入口。下面是调用层用法，实际需要对应**获准的可达合成 demo 服务**；默认模板不启动该后端，不要用真实业务 token 试探。

```ts
import { api } from '@/api';

// 后端合同提供响应类型；没有真实连接时应显示错误而不是假成功。
try {
  const body = await api.demo.example.getEcho({ label: '管网资产列表' });
  console.log(body.data.label);
} catch (error) {
  // 页面显示友好错误，日志需脱敏；不打印实际凭据/原始敏感响应。
  console.warn('查询失败，请检查已授权 API 配置');
}
```

`withResponse: true` 可获取完整 HTTP 状态、头、原体与 data；错误响应可使用生成方法 `isError(error, 422)` 判断已声明错误；文件结果按实际规范返回 Blob。不同业务响应 code 不同，只有显式 configured response policy 才按业务规则判定，不能把所有 HTTP 200 当业务成功。页面应确保 loading 结束、异常/空列表处理、请求取消或作用域校验，应用内避免第二套 axios/fetch 全局实例。

### 21.4 插件使用宿主受管 AE

![](figures/10-ae-service.svg)

*图 10 · 插件调用宿主 AE 服务：区别于直接 OpenAPI 生成客户端的业务调用；插件只能选择已登记逻辑服务并接受宿主授权。*

插件的逻辑服务访问通过 `ctx.getRequestClient('api')`，不自己读 token、创建跨域 URL 或另建请求运行时。`src/boot/access-service.ts` 提供示范 `get/post`，检查配置 tag、`service:<tag>`、规范化相对路径及捕获的 **user/tenant/epoch/signal**。调用前后都检查同一会话；切号或撤权后旧客户端不能复用，重新获取。类型需要业务明确结果合同，校验运行时输入。

```ts
// 在已授权插件 handler 里，ctx 为宿主传入的 NdsPluginContext。
const client = ctx.getRequestClient('api') as { get(path: string): Promise<unknown> };
const response = await client.get('/echo'); // 示例受控本地 API；不是任意外网 URL
```

实际平台依赖宿主 AE 与后端；权限不允许时本地拒绝、不发网，服务器也必须验证会话、数据与操作。API 生成调用和前端权限判断是两层：用户能访问业务页，仍需后台限制每条数据、租户、操作。真实请求出错时看 Network 的 URL、tag、状态、是否经过开发代理、预期/实际业务体，不输出 token。默认开发代理 `VITE_HTTP_PROXY=N`，选择合法测试网关后在 `.env.dev` 配 `VITE_HTTP_PROXY=Y`、`VITE_SERVICE_BASE_URL=<测试地址>`，`build/config/proxy.ts` 只代理 `/api`；生产部署要另配网关，不会继承 Vite 开发代理。

# 第五篇 · 权限、AI 和安全：接口能做什么，不能做什么

## 22. 权限机制的完整心智模型（接入能力已建，本地模拟已验，真实 IAM 暂缓）

> 这是本版本最重要的验收边界：M4-01、M4-02、M4-03 通过本地受控夹具；M4-04 实际 IAM 和 G4 未开始/未验收。生产部署不可开启 demo 冒充认证，不把 mock 200/403 当真实业务鉴权。

### 22.1 原理：后端决定能做什么，前端决定如何渲染

![](figures/13-access.svg)

*图 13 · Access 授权事实源和消费者：真实 IAM 仍未对接；生产后端最终鉴权，这张图说明已实现的合同和本地控制面。*

| 模式 | 含义与正确使用 |
|---|---|
| `disabled`（缺 access 字段即默认） | 不开保护业务路由；错误或无授权明确拒绝，适合未接入时的安全关闭 |
| `demo` | 默认模板合成演示，合成账号、示例路由和框架能力；仍存在示例 map 权限码，用于本地练习，禁止视为生产认证 |
| `managed` | 宿主经过配置的逻辑 AE origin 调用规范化授权 Adapter；实际权限服务仍未接，需真实环境另行验收 |

### 22.2 可信 ID 与快照示例（纯合同，不调用真实后端）

```ts
import { createTrustedPageRegistry, createAccessRuntime, type AuthAdapter } from '@nds/access';
const registry = createTrustedPageRegistry([
  { kind:'page', pageKey:'water.assets', routeName:'water-assets-list' },
  { kind:'iframe', resourceId:'gis.viewer' },
  { kind:'external', linkId:'help.portal' }
]);
const adapter: AuthAdapter = {
  async load(_signal) {
    return {
      userId:'fixture-user', tenantId:'fixture-tenant', revision:'1',
      permissions:['water:read'],
      routeGrants:[{kind:'page',pageKey:'water.assets'}],
      menus:[{kind:'group',key:'water',label:'供水',children:[
        {kind:'leaf',key:'assets',label:'资产列表',target:{kind:'page',pageKey:'water.assets'}}
      ]}]
    };
  },
  async logout() {}
};
const access = createAccessRuntime(registry, adapter);
await access.refresh();
console.log(access.can('water:read')); // true (合成)
console.log(access.can('water:edit')); // false
console.log(access.resolve({kind:'iframe',resourceId:'gis.viewer'})); // 无 grant，拒绝
```

独立包示例可以自行定义 `pageKey = water.assets`，但**当前 NDS 宿主默认实际映射**是静态 route name/插件 `pluginId:routeName`。部署和 BFF 必须按照宿主可信目录维护稳定 ID，不凭样例名称随意下发。严格快照验证未知/重复 ID、非文本 label、非法叶子等；不接受任意 URL、JS、Vue component 地址，也不通过角色字符串或通配符猜测权限。后端可为隐藏详情单独下发 grant 即使 menus 缺失；把菜单隐藏视为安全保护是错误的。

### 22.3 受管模式的接口样例（未来真实集成）

只在已批准目标测试环境、真实后端合同和测试账号后启用。默认受管 Adapter 接收已有非匿名 AE origin、固定相对路径，例：

```js
access: {
  mode: 'managed', origin: 'api',
  snapshotPath: '/access/snapshot', logoutPath: '/access/logout'
}
```

当前 `src/router/access-managed.ts` 通过现有 AE `get/post`，快照字段为 userId/tenantId/revision/permissions/menus/routeGrants。路径仅规范化示例，不是 RuoYi 现有接口名称。实际 RuoYi-Vue-Plus 或其他企业 IAM 最好由 BFF 转成此合同，或应用层自己的 `AuthAdapter` 映射；将身份凭据供给、token 刷新及注销与授权刷新统一装配，不修改 Theme/Shell 以集成某厂家，也不把真实账号发至文档。

### 22.4 一次授权会话的生命周期

`idle/loading/anonymous/error` 无授权快照，只有 `ready` 才消费。刷新或账号/租户切换会产生新的 epoch（会话代次），AbortSignal 取消旧异步任务；即便后端忽略取消，迟到响应也不得覆盖新状态。logout 失败仍本地关闭；token 被替换时旧 scope 客户端不能用；远程插件撤权时清理实例、旧路由与 Tab、确认票据、幂等缓存、主题编辑器/远程资源。若拓扑变化又启动下一次快照刷新，旧回调不得抢先决定 fallback。业务开发不得存第二套 permission Store、全局 token、长期缓存旧请求 client 或只靠首次 login。前端权限/数据可见性不是防止恶意 JS 或替代服务端。

## 23. 操作、服务、插件和 AI 的执行边界

### 23.1 操作权限示例和码表

应用页面可以用 `src/hooks/access.ts` 的 `useAccess`，显示控制 `v-can`，执行入口再检查。以下只展示按钮/检查，真正保存另需真实后端（尚未完成联调）

```vue
<template>
  <t-button v-can="'water:edit'" @click="onEdit">编辑资产</t-button>
</template>
<script setup lang="ts">
import { MessagePlugin } from 'tdesign-vue-next';
import { useAccess } from '../../hooks/access';
const { can } = useAccess();
function onEdit() {
  if (!can('water:edit')) { MessagePlugin.warning('无编辑权限'); return; }
  // 打开受控业务编辑流程。提交时再次核验，服务端必须验证数据与操作权限。
}
</script>
```

插件可消费宿主提供的 `nds-can` 显示能力，不能自行改变授权。public SDK `AiActionSpec.permissions` 声明业务动作的稳定操作码。权限码不是 UI 文案，准确匹配、无通配；企业落地时 Adapter 映射真实策略。

| 代码 | 作用 | 额外检查 |
|---|---|---|
| `water:read` / `water:edit` 等 | 明确业务动作 | 所有声明码需满足；服务端数据权限单独 |
| `action:<name>` | 受管模式未声明业务码的 Action | 不默认放行未分类动作 |
| `ui:settings` | 主题、布局及大屏模式设置 | 隐藏不够，实际方法也检查 |
| `ai:open` | AI 入口与 AI caller | AI 附加权限，动作还需自身权限 |
| `context:<id>` / `block:<type>` | 上下文或动态卡片 | 脱敏、schema、allowedActions |
| `service:<tag>` | 受管逻辑服务 | AE 域、路径、session epoch、后台认证 |
| `plugin:load` + `plugin:load:<id>` | 全局和具体远程插件装载权 | manifest、真实可信定义；不自动授相应页面 |
| `plugin:unload:<id>` | 受管卸载权 | 活动页 fallback、权限撤回与实例一致 |

### 23.2 AI 原生运行时如何处理请求

AI 只是一个调用者，不是特权用户。`src/ai/entry.ts` 注册入口与打开状态，`src/ai/engine.ts` 懒加载官方 Chat 组件、适配流式回复；通用运行时在 `@nds/platform-runtime`：

- **ContextHub**：注册明确 provider，当前会话/权限下读取有限上下文，300ms 超时取消、脱敏、长度约束，拒绝未知 provider；不上传任意敏感业务原文。
- **BlockRegistry**：AI 返回的是确定类型/props 的渲染请求，仅可使用已登记卡片，Zod 校验，`allowedActions` 白名单；默认未声明禁止触发，卸载后占位而非残留组件。禁止模型生成 JS 直接执行或任意加载组件。
- **ActionDispatcher**：按名字调用注册动作 → 校验 caller、risk、权限、输入 schema 与 instance → 风险确认/执行 → 输出校验 → 脱敏审计。read 默认 user/plugin/ai；write/dangerous 默认 user/plugin，若明确允许 AI 的 dangerous 调用需要 `requestAiAction()` 产生人工确认票据。`dispatch` 不让 AI 直接执行高危操作。
- **确认/幂等**：票据默认短期 60s，与完整规范化输入、用户/租户/epoch、实例、callId 绑定；确认前再次授权，防止旧票、参数替换、重复执行；切号/撤权清理。仅是前端合同，真实财产、政企业务等后端审批/幂等仍需独立实现。

![](figures/14-ai.svg)

*图 14 · AI 动作执行与危险操作确认：AI 不是权限特例；dangerous 由 requestAiAction 生成票据，confirmAndExecute 重新验证后执行。*

模板已有 `demo-map.flyTo`（read）、`demo-map.resetAll`（dangerous，明确允许 user/ai、`map:admin`）示例，`demo-dispatch` 通过动作和事件调度 demo-map，而非直接 import state。真实 IAM 停止前只验证合成权限；受管模式拒绝 query 指定原始 SSE 地址，未配置可信 AI 网关时只展示授权的本地能力，不发送业务上下文至任意地址。Demo 流式适配不是生产 LLM 网关或认证实现。

## 24. 工程代码规则：如何写出可以长期维护的 NDS 业务

### 24.1 源码分层、责任与命名

| 事情 | 推荐位置 | 不要 |
|---|---|---|
| 路由页、组合视图 | `src/pages/<domain>/...` | 所有组件堆进 pages；以文件路径推定路由自动注册 |
| 独立业务模型/子组件/API组合 | `src/features/<domain>/...` | 按类型划满全局文件夹，跨域深入 import |
| 插件/跨域协作 | 业务 SDK definition、actions/events | import 另一个业务的私有 store、复制宿主 |
| 宿主认证/AE/配置 | `src/boot`, `src/stores/auth.ts`, `src/config`, `src/nds-request.config.ts` | 写在主题或 UI 组件里，拷贝第二登录实例 |
| Shell/主题 | `packages/shell`, theme 三包 | 从公共包上行 import 根 src，深改全局 token 影响大屏 |
| 生成模型 | `src/api` 由 nds-api 管理 | 手改 DTO/path/mutator 或直接改 node_modules |
| 运行时部署 | `public/config.js`，部署运维 | 密码、token、任意 JS 配置或真实生产数据入 Git |
| 工程约定/测试/知识 | `AGENTS.md`, `config`, `tests`, `docs` | 日志/HTML构建产物混进 src 或把本地缓存提交 |

一个业务域首先只需能表达需求的小结构，而非统一预建空文件夹。使用 kebab-case 稳定域名、清晰英文 ID/中文 UI label；权限码、插件 ID、route name 不从显示标题自动变更。类型尽量精确、外部 JSON 用 schema 校验；组件 props/emit 明确；共享 Pinia 仅放跨页面持久/共享状态，局部表单留组件。真正出现三个同语义重复再评估抽象，不因只有两段长得像就过早架构化。生命周期对称：每个订阅/定时器/图表/Observer/网络请求有释放位置，退出/卸载/切号能取消，在途结果不得污染新域。

### 24.2 TDesign 与样式约束

- 只使用约定的 TDesign 主 UI，图表/ECharts/GIS 业务组件按实际需求调用；UnoCSS 辅助布局，Less 和 CSS Variables 统一视觉，不引入第二套 UI 库/SCSS 体系。
- 使用组件支持的公开 props/slot/事件；不要深层覆盖第三方 DOM 内部类解决层级，优先官方层级能力。`--td-*` 官方映射和 `--nds-*` 产品语义优先，局部样式 scoped；业务色阶从主题读取（例如图表 palette），避免硬编码整套品牌色。
- 页面不建立第二文档级主题 owner；Screen 只使用局部 `--nds-screen-*` 和必要语义映射；Blank 与 Custom 不继承 Admin。全局 `.less` 修改时验证两预设、light/dark、六布局、弹层、Tab 固定与跨壳、窄屏及脱离工作室的独立产品构建。
- 图标用语义 ID 与可信本地/远程资源 resolver；不得直接拿后端的 URL 作为 icon，请求需校验、回退和清理。

### 24.3 共同治理九项约束（AGENTS.md）

| 规则 | 解释与实践 |
|---|---|
| AR-01 | 入口简洁、类型和职责清楚、单一规则源；工具版本及真实规则加载要验证。 |
| AR-02 | 手写源码目标 200–300 非空行；超过 300 评估拆分，超过 500 按登记例外/迁移基线校验，不压缩格式规避。 |
| AR-03 | 第三处同类重复/第三次联动或实质修改先评估抽象，并说明为何不合并；不机械拆分。 |
| AR-04 | 新提交小写英文 type/可选 scope＋中文说明（Conventional Commits），如 `feat(water-assets): 新增资产列表`；真正 breaking 加 `!` 或 BREAKING CHANGE。 |
| AR-05 | 同根因错误首次/二次最小事件，第三次独立发生记详细防复发经验；不重复计数或捏造根因。 |
| AR-06 | 可复用新知识写 docs/knowledge，必要的架构取舍写 ADR（Architecture Decision Record），包含来源、版本/验证、限制/失效条件。 |
| AR-07 | 实质结论可追溯；事实、推断、未知、失败与复验区分，保留原始证据，禁止把模拟/构建当生产成功。 |
| AR-08 | 文档新手友好、术语解释，写清目录/命令/预期结果和未执行事项。 |
| AR-09 | 长期维护文件记录版本/日期/真实修订摘要，不埋葬历史验收。 |

根仓新增提交的 author 约定见 `AGENTS.md`，不得强加给生成业务工程或覆盖继承归属；业务团队设置自己的本地 Git identity。遵循权限与用户授权，避免自动发布、删除历史、全局配置或清理未提交修改。

# 第六篇 · 发布、验收和工程治理

## 25. 构建与部署：开发服务不是生产服务

### 25.1 构建期和部署期两类变量

| 构建期（`.env` 等，改变后重新构建） | 部署期（发布目录 `config.js`，刷新页面） |
|---|---|
| `VITE_NDS_PRODUCT_KIND=hybrid|admin|screen` | `origins`、API tag/超时、access.mode/Adapter endpoint |
| `VITE_BASE_URL=/portal/`（资源/Router base） | `assetPolicy`、`navigationResources` 与可信插件 origin |
| `VITE_ROUTER_HISTORY_MODE=history|hash` | 受控部署资源版本清单、宿主 capabilities |
| `VITE_APP_ID`（稳定身份）、`VITE_APP_TITLE` | 外部站点的可信资源 ID 注册表 |

开发服务默认 9527、本机绑定。`pnpm build` → `dist/spa/` 可放任何静态站点托管。`pnpm preview` 本地查看产物，不是生产服务器，不应暴露真实组织数据。当前生成器的 `pnpm preview` 自动读取实际产品 base；仍需检验 config.js 为 JavaScript MIME、深链刷新和资产真实访问，不以 HTML 200 代替资源检查。生成 app 的 `pnpm build:plugin` → `dist/plugin/`；纯 plugin 工程 `pnpm build` → `dist/`。要完整部署含 manifest 相对目录的全部 JS/CSS/assets，不能只上传 `remoteEntry.js`。

### 25.2 以 `/portal/` 的 history SPA 为例（运维参考）

1. 生成时 `--base-path /portal/` 或源码构建前设置 `VITE_BASE_URL=/portal/`；使用 `pnpm build`。将 `dist/spa/` 的**内容**放到服务器的 `/srv/www/portal/`（示例目录）。
2. 在实际已批准的 HTTPS 站点配置静态目录与 history fallback，`config.js` 缓存策略明确，API `/api/` 走已有安全网关。示例 Nginx 片段仅演示路由规则，不能直接当完整生产部署文件：

```nginx
# 在已配置 HTTPS、证书、访问日志及安全策略的 server 内合并。
root /srv/www;
location = /portal/config.js {
    add_header Cache-Control "no-store";
    try_files $uri =404;
}
location /portal/assets/ {
    try_files $uri =404;
}
location /portal/ {
    try_files $uri $uri/ /portal/index.html;
}
# /api/ 由企业实际 API 网关另行配置；不能 fallback 到 index.html。
```

实际 `config.js` URL 是 `/portal/config.js`，API 默认 `origin + /api/` 不因前端 base 自动变成 `/portal/api/`，需要网关按 actual origin 配置。静态缺失的 JS/CSS 应返回 404，而不是 HTML；对于站点的根层远程入口等资源仍应做实际部署检查（manifest/remoteEntry 用专门静态路径）。缺真实权限后台的环境保持合成测试域隔离或 disabled，禁止把 demo 公开成生产后台。真实 CDN/CSP、认证 cookie、跨域、Web Locks secure context、真实服务的 401/403 以及网关权限均须测试。

3. 发布前 `nginx -t`（正式修改由运维审查）并在浏览器实际验证入口、深链刷新、config、静态资源、API 与错误页。不能仅凭首页 HTTP 200 判断部署成功；后端返回 404/403 必须原样处理，不由前端 fallback 掩盖。Hash 模式仍需正确资源 base，地址形式 `#/...`，不是授权替代。
4. **回退以完整发布目录为单位**（旧 JS/CSS/HTML/同版本 config/资源）；旧 f5560e61 严格配置解析不认识新字段，不能只回退单个 JS 而保留新 config。保持稳定 appId，不清空个人 localStorage 解决回退。远程插件发布也要求已核验旧 manifest/产物版本可回切，撤销旧实例与缓存不残留。

## 26. 独立包版本、归档与将来私服发布

当前 **源码推送不等于包发行**。Monorepo 统一工程治理，但公共包具备包级版本。Theme Core/Runtime/Studio 固定组；Shell/Access/Platform/SDK/utils/hooks/Uno 可独立版本。一个业务改动只改业务项目，不给所有公共包统一升级。公共契约 bug 修复 patch、兼容能力新增 minor、破坏接口 major；RC 是候选阶段，版本变化不等于兼容已证明。依赖版本组/peer 受影响时打出兼容计划、冻结验证。

### 26.1 维护者实际命令顺序

在模板根目录固定工具版本安装，明确审查 `.changeset/*.md` 与版本范围：

```sh
pnpm release:plan
pnpm test:release:plan
# 若有已评审待升级 changeset，在独立候选工作树明确执行：
pnpm exec changeset version
# 审查 manifest、依赖、changelog、锁及实际测试；提交已审查源。
# 所有实际验证通过后才用真实证据文件（不是自造 exit 表）：
pnpm release:prepare /absolute/new/candidate /absolute/evidence/exits.tsv
pnpm packages:check /absolute/new/candidate /absolute/evidence/exits.tsv
```

`release:prepare`/`packages:pack` 要求 Git 干净、无待审核 release plan、输出目录在仓外且**从未存在**，只构建/打包，不会发布。`packages:check` 校验真实 tgz、archive manifest、依赖/peer、SBOM、许可/来源及证据与锁指纹；SBOM 为实际运行/optional/peer 路径成分清单（排除纯开发依赖），不是完整漏洞扫描/跨平台许可审计/数字签名。保留原候选 bytes：重打同版本可能因归档内容或 JSON 键顺序改变 SHA；要部署的必须是已通过测试的同一批实际字节。Windows 与 macOS 本地诊断打包与校验已实际通过：独立克隆保留准确 Changesets base ref；Windows bsdtar CRLF 清单由共享解析器规范行分隔，验证严格许可证和 SBOM，不改变 tarball 字节。初始缺失 base 的失败也保留。打包只得到新的 core-only 候选，不代表可直接用于默认生成器；维护者还须用已真实验证的独立 app/plugin 依赖与锁，运行 `pnpm scaffold:lock-candidate <core-candidate> <new-output-dir> <validated-app-dir> <validated-plugin-dir>` 绑定源、catalog、锁和已装文件。完成真实冷、热、互装及平台矩阵再作为完整封装。普通开发者直接消费本次已经核验的原 v3 完整封装，不重打同版。

### 26.2 私服/registry 的正确发布门禁（尚未执行）

- 明确批准 registry、scope、包、版本、dist-tag、账号权限；控制发布权限，检查许可证、安全/供应链与版本冲突。
- 在独立环境验证十包实际消费者与生效的依赖图、Node/平台/browser 矩阵、兼容性、原生回退、真实 IAM/安全边界与适用的审核；仅在明确发布授权时上传已测试的确切 tgz。
- `pnpm release:publish` 在当前版故意非零拒绝。不调用 `changeset publish`、`npm publish` 或使用公开 npm 作为规避策略；真正发行由专门批准流程处理。
- 上传后下载指定 version 核对 SHA，真实干净消费、锁定依赖、build/浏览器检查；`latest` 只在兼容版本确认与批准后更新。消费端按批准版本锁定；不自主升级用户已有依赖或上游版本。

## 27. 测试策略：为什么不能只跑 build

测试需与变更范围相称，先快筛、再针对性真实场景、最后整体验收。以下为**原仓**实际存在的命令（生成工程具体命令看其 `package.json`）。

| 门禁 | 命令（原仓根目录） | 验证对象 |
|---|---|---|
| 安装、依赖、类型 | `pnpm install --frozen-lockfile` / `pnpm typecheck:sdk` / `pnpm typecheck` | 固定依赖、SDK 正反例、应用 TypeScript 与 Vue 类型 |
| 单元、治理 | `pnpm test:unit` / `pnpm test:governance` / `pnpm check:governance` | 纯算法/事务/权限、提交或目录政策、法律/文档与行数提示 |
| 样式与编码静态检查 | `pnpm lint` / `pnpm fmt:check` | 实际命令结果，不以格式提示代替业务测试 |
| 主宿主/远程产物 | `pnpm build` / `pnpm build:plugin` | SPA 与远程 bundle manifest |
| 既有插件框架 M1–M4 | `pnpm test:m1:e2e`、`test:m2:e2e`、`test:m3:e2e`、`test:m4:e2e` | 首屏、深链、配置阻断、热插拔、六布局、AI安全 |
| 主题 | `pnpm test:theme:studio` / `test:theme:stability` / `test:theme:runtime:transactions` | 官方对照、跨壳状态、跨标签事务 |
| 可信导航与图标 | `pnpm test:shell:navigation` / `test:shell:navigation:matrix` / `test:shell:assets` | iframe/外链、六布局与资源、固定标签 |
| 资源与非Admin | `pnpm test:theme:assets` / `test:shell:domains` / `test:theme:screen-domain` | 本地/远程/降级、Screen/Blank隔离 |
| 独立消费者真实归档 | `pnpm test:theme:core:pack`、`test:theme:runtime:pack`、`test:theme:studio:pack`、`test:shell:admin:pack`、`test:shell:non-admin:pack`、`test:platform:pack`、`test:access:pack` | 实际 tgz 仓外安装、类型、独立Vue运行、真实浏览器 |
| Access 导航/操作 | `pnpm test:access:navigation` / `test:access:operations` | 受控合成 IAM，直接深链、撤权、服务/操作、后端拒绝 |
| 内存压力 | `pnpm test:m5:stress:ci` / `test:m5:stress:release` | 20轮快筛、100轮发布前，先热身，检查泄漏/资源清理 |
| 版本候选 | `pnpm release:plan` / `pnpm test:release:plan` / `pnpm packages:check <候选目录> <真实证据>` | 独立版本、真实归档字节与依赖/证据 |

表格中 `test:*` 简写前仍需 `pnpm`。浏览器 E2E 常用已构建的 `dist/spa` 和插件产物，按脚本实际入口和对应产品运行；浏览器默认本机 Chrome，可用 `NDS_TEST_CHANNEL` 指定通道或 `NDS_TEST_EXECUTABLE` 指定合法已安装的 Chromium 路径。并发构建同一仓、混用 dist 或测试端口会制造伪失败，建议不同产品用隔离目录或串行。Screen-only 构建图实际示例（Bash，执行后需恢复正常 Hybrid artifact 或保留副本）：

```sh
VITE_NDS_PRODUCT_KIND=screen NDS_PRODUCT_GRAPH_REPORT=/tmp/nds-screen-graph.json pnpm build
node tests/theme-screen-graph.mjs /tmp/nds-screen-graph.json dist/spa
pnpm test:theme:screen-domain
```

Windows PowerShell 环境变量设置写法 `$env:VITE_NDS_PRODUCT_KIND='screen'`（结束后按需 `Remove-Item Env:VITE_NDS_PRODUCT_KIND`，仅删除当前测试会话的环境变量，不修改系统配置），NDS_PRODUCT_GRAPH_REPORT 用工作区安全路径。浏览器专项必须实际观察页面、网络和 DOM 生命周期；构建图检查用了 Vite 实际 rendered modules 不能用简单文件名猜测。根 `.github/workflows/quality.yml` 配置 Ubuntu/Windows 矩阵，CI 固定 Node22.22.2/pnpm10.29.2；push 触发分支是 main/dev/feat/v3-rebuild，不包含当前 migration 分支，**未见该最终 SHA 托管 CI run**，不把 GitHub push 当 CI 成功。当前迁移验收中的部分门禁来自严格本地证据且未全部编入该 YAML，未来发布前需要审查覆盖范围。

### 27.1 每类修改的推荐回归矩阵

| 修改类型 | 最少验证；出现影响就扩矩阵 |
|---|---|
| 页面纯展示/业务组件 | 类型、对应逻辑单测、生产页和深链刷新，light/dark、宽度、错误/空态 |
| 壳/主题 | 原六布局、两预设四态、菜单滚动/Tab、弹层、Screen构建图、Blank/Custom域、资源/储存失败及回退 |
| 插件 SDK/Platform | 独立包安装、SDK兼容/冲突/升级负控、路由/样式/动作清理、A↔B/C互装、20/100轮内存 |
| Access/AE | snapshot/直接路径/菜单/动作、用户租户切换、迟到响应、旧票据/token隔离、受控 API 的独立403、真实后端另验 |
| 公共包修改/发包 | Changeset计划、新旧依赖、实际 tgz 字节、至少一个普通 Vue 和 NDS 消费者、原生平台、锁和实际回退 |

记录模板：`日期/环境 OS & arch/Node & pnpm/browser/实际 branch & commit/产品与base/归档SHA/命令&exit/通过失败数量/错误原始证据/复验&未覆盖`。通过不抹掉首次失败，区分测试脚本自身问题、产品缺陷、环境未配置；文档维护可以做来源核对与示例测试，但不能声称全仓重新验收。

## 28. 常见错误与排查手册（从现象找层级）

| 现象 | 优先判断 | 正确行动 |
|---|---|---|
| pnpm engine 不符或安装缓慢 | Node/pnpm 版本、registry、系统/lock、缓存 | 固定推荐版本，保留 lock 与错误输出；勿改 TLS 或删 lock “试试看” |
| `@nds/foo` 找不到 | 未发布候选或生成目录缺归档 | 根用 workspace；独立用原始 v9 candidate（检查摘要/锁）不要 `latest`/link |
| 生成器拒绝目标 | 已存在/非空/源树内、路径逃逸 | 选择独立新目录，不用强制覆盖或删除无关文件 |
| 构建正常但页面空白 | base path、config.js 路径、服务器 history、资源 MIME | Network 看实际状态及请求类型，检查路由与配置错误页 |
| 显示“应用配置错误” | public config 未加载、未知根键、origin 不合法、managed 模式错误 | 恢复同版本完整 config；不随便添加旧字段；无效可选策略只降级 |
| 菜单无、直接 URL 403 | access 缺省 disabled/route grant 未授/ID 不匹配 | 仅合成练习用 demo；检查真实 snapshot 与可信目录；不能加假权限绕过 |
| 菜单可见但按钮不能点 | route grant 与操作码独立，权限撤回 | 核对 `can`、动作声明、授权 mode 与主体；后端拒绝是必须状态 |
| 请求 401/403 或没有发送 | AE domain、逻辑服务码、后端身份、epoch、scope | 不偷读 token；区分前端短路、后端 HTTP/业务码；新会话重新取 client |
| `remote manifest` / entry / SDK mismatch | 版本、origin、相对路径、容器/真实 export、shared 依赖 | 固定 manifest 与真实 SDK、部署目录；不跳过完整性预检 |
| 插件卸载后页面异常 | 活动页无 fallback、子资源/事件未释放、依赖拓扑 | 正式卸载接口、`onDispose`，确认已授权 fallback，勿只 `remove()` DOM |
| iframe 空白、重定向失败 | 目标 frame-ancestors/XFO、sandbox、CSP、真实登录 | 尊重目标限制，提供有权外链 fallback 或独立打开，不拼 token |
| 图标字体未更新 | asset version、SHA/MIME/CORS、同源、scope、Web Crypto | 确保正确语义 ID/内容摘要，新版本目录；本地回退是期望行为 |
| 主题保存失败/双浏览器标签冲突 | 同 app/base/user 记录、Web Locks、其他页面 fingerprint 变化 | 保留草稿，重新审阅保存值；安全上下文下验证；非 Web Locks 单标签编辑 |
| Screen 仍出现 Admin 主题工具条 | 构建 product-kind 或错误 import/测试指向错误产物 | 用 Screen 实际入口与 graph 核查、修正包依赖，不直接藏 DOM |
| 老页面找不到 `gen-route` | 历史双 UI 文档命令 | 本版 `router/modules` 显式注册；以当前 package scripts 为准 |
| Windows release 预检误拒绝 | 源码 path separator 兼容性需原生复验 | 已核验 tgz 可消费；未来打包先复验仓外正负控，不删除保护 |

快速排查顺序：确认源码 SHA/工具版本和产品类型 → 浏览器 Console/Network → 实际 config 与目标 origin → route/shell/授权快照 → 插件 manifest/资产 → 实际包/锁 → 对应负控测试。记录实际错误而非截图后猜原因，不贴包含 token 的 headers、完整敏感 URL 或真实业务响应。

## 29. 当前工程验收与后续实施边界

### 29.1 已验收的真实范围

正式交接源码 `85252e29` 在 GitHub 远端 `migration/monorepo-v3`，对照原 f5560e61 共 60 次提交、0 behind；原分支未更改。专项已推送阶段 2cefb1ac；本轮最终原生与交付增量尚未推送，不把新的 SHA 当作远端已存在。实际本地产品源 `e8434c1a2b3eb5f2ee00265f245bd77110fa6063`，v9 候选封装源 `d3953c7540102bfc699c1acaa49b5394a74bd310`。源码交接最后提交是记录暂缓事实，不改变 v9 归档。禁止混用源 commit、包版本与测试环境。

| 范围 | 已有可追溯证据 | 边界 |
|---|---|---|
| M1 主题独立 | Theme Core/Runtime/Studio、官方 token、事务、资源/domain 与独立归档 | 原生平台与生产资源另验 |
| M2 Shell 独立 | 六布局、可信导航、Screen/Blank/Custom、独立普通 Vue shell 消费，G2通过 | 外部系统真实嵌入/企业 SSO 独立验 |
| M3 框架集成/候选 | 归档、独立业务工程、互装、原始回退，G3通过 | 本地候选通过；非真实 registry 发布 |
| M4-01/02/03 | Access 合同、统一路由菜单授权、操作/服务/插件/AI、受控 200/403 | 合成 IAM 和数据，真实权限尚未对接 |
| M4-04/G4 | **暂缓 / 未开始，均未验收** | 不改成已通过；后续项目负责人明确恢复再执行 |

原 Monorepo M4-03 的历史本地证据是 Linux x64、Node22.22.2/24.24.0、pnpm10.29.2、Chrome Headless Shell156.0.8078.4，最终 **44/44 门禁 exit0、95 单测、7发布策略、10治理**；十个实际归档、六个独立工程首次/冻结安装/类型/真实 build；A↔B/C 装配，两宿主各八次受控 API（其中四次 HTTP403，允许路径另包含一次在途取消）、19 次快照受管检查，Access 撤权与资源域复验。根单插件100轮 heap 净增 +1.18 MiB、C双插件100轮 +2.05MiB（阈值 4 MiB）；根 89 项轨几何、74 项固定标签、80 品牌几何、20 跨壳、60组导航，以及官方主题专项28/54组等通过。历史 macOS M0–M5 的证据保留原候选，不能代换最新版 Monorepo 的原生 Mac/Windows 结果。真实生产 CDN、实际 registry、托管 CI、真实 IAM/AI 网关/生产权限数据均未最终验收，原 M4-03 历史候选的 Edge/Safari 证据边界不变；本轮完整 v3 候选已在 Windows Chrome、Edge 及 macOS Chrome、Safari 实际复验。

### 29.2 恢复真实 IAM 的清单（此文只说明，不启动实施）

1. 明确后端版本/部署测试入口/SSO 登录、刷新和退出合同；真实接口说明或脱敏 OpenAPI，实际身份映射策略。
2. 受控普通、管理、无权限账户、跨租户用例，可撤权；明确允许测试范围、可回退测试数据及必要的安全审批。
3. 在应用/BFF Adapter 转换稳定 pageKey/resourceId/action codes；服务端负责资源、租户与数据范围，无 grant 直接 URL 与直接 API 均应拒绝。
4. 验证登录、过期/刷新、退出失败、角色/租户撤销、旧会话响应取消、动态注册、真实操作码、无权限 403、跨租户数据、外链安全、AI 确认和插件生命周期。独立于 Theme/Shell。
5. 补足原生平台、真实私服、生产 CDN 与托管 CI、包下载 SHA/冻结消费、完整回退证据，按 M4-04 和 G4 台账批准后再完成；不能因为当前代码已在远端而提前勾选。

# 第七篇 · 查阅与培训

## 30. 一页速查、学习路径及权威源码索引

### 30.1 两条日常路径

| 我想…… | 入口（根目录命令／源码） |
|---|---|
| 快速体验 | `pnpm dev`，`/dashboard/base`、`/workspace/workbench` |
| 创建独立应用 | `pnpm scaffold:app --dir ../my-app --name my-app --candidate-dir ../scaffold-candidate-v3` |
| 创建远程插件 | `pnpm scaffold:plugin --dir ../my-plugin --id my-plugin --version 1.0.0 --candidate-dir ../scaffold-candidate-v3` |
| 新增页面/业务 | `src/pages/<domain>` + `src/features/<domain>` + 显式 route record，权限独立 |
| 主题配色/文件 | Admin 底部 Dock：「主参数调节」「主题文件」保存后生效 |
| 改运行期 API/CDN/iframe | 部署 `config.js` 受控字段，刷新；确保授权与后端合同 |
| 看包的类型/方法 | 对应 `packages/<pkg>/package.json` exports 与 src 公开入口，不 deep import |
| 安全连接 API | `nds-api.config.json`，`src/nds-request.config.ts`，`src/api`；插件使用 `ctx.getRequestClient` |
| 调试权限 | `src/router/access-catalog.ts`、Access snapshot、`src/stores/auth.ts`，不修改真实授权去绕过 |
| 构建应用或插件 | `pnpm build`，应用 `pnpm build:plugin`，纯插件 `pnpm build` |
| 阅读当前进度 | `docs/tasks/current.md`、`docs/tasks/v3-monorepo-migration-ledger.csv` |

### 30.2 建议学习/团队培训顺序（四次小作业）

| 阶段 | 作业 | 交付检查 |
|---|---|---|
| Day 1 基础与使用 | 启动原仓；切换六布局、开启Tab、打开大屏；修改并取消主题、保存另一个主题、导出JSON | 三个页面/实际浏览器记录、无机密；能解释演示模式 |
| Day 2 独立应用开发 | 用完整 v3 候选创建 `/portal/` 门户和 Screen；新增资产表格页和显式路由 | 独立锁、真实类型/build、路径刷新、页面不依赖第二 Shell |
| Day 3 业务插件 | 生成 GIS 插件，构建 manifest、在合成 demo 宿主手工装载、查看 ping 合同/卸载；说明 A/B/C | 版本/ID/摘要、可信来源和失败负控，资源释放 |
| Day 4 工程/权限与交付 | 使用合成 Access adapter，测试 grant 和 can 的不同、演示 403 与撤回；编写包级 changeset/版本计划（不实际发布） | 证据表、可复现步骤、边界说明、工程约束理解 |

以上是入门练习，不要求学生接真实生产账号/接口。推荐课堂考核让学员解释：为什么路由 grant 不等于菜单/数据权限；为何 Screen 不用 Admin 主题；为何只能共享宿主的 Vue/Pinia/Router/TDesign/SDK；为何包仍未发布但是可以独立消费。

### 30.3 源码与正式知识索引（固定交接 SHA）

下列链接都指向 `85252e29`，用于查回原文；很多旧历史文档保留原验收范围，执行以本手册核对的当前代码为准。

| 主题 | 源码/文档 |
|---|---|
| 主入口、版本、运行 | [README](https://github.com/natureworkds/nds-web-templ/blob/85252e29/README.md)、[package.json](https://github.com/natureworkds/nds-web-templ/blob/85252e29/package.json)、[Quasar config](https://github.com/natureworkds/nds-web-templ/blob/85252e29/quasar.config.ts)、[boot](https://github.com/natureworkds/nds-web-templ/tree/85252e29/src/boot) |
| 框架消费与生成器 | [框架接入实践](https://github.com/natureworkds/nds-web-templ/blob/85252e29/docs/development/v3-framework-consumer-guide.md)、[生成器](https://github.com/natureworkds/nds-web-templ/blob/85252e29/docs/development/generator.md)、[tools/create](https://github.com/natureworkds/nds-web-templ/tree/85252e29/tools/create) |
| 包与架构 | [ADR-0005](https://github.com/natureworkds/nds-web-templ/blob/85252e29/docs/decisions/ADR-0005-v3-monorepo-package-boundaries.md)、[packages](https://github.com/natureworkds/nds-web-templ/tree/85252e29/packages)、[Platform Runtime](https://github.com/natureworkds/nds-web-templ/blob/85252e29/docs/knowledge/v3-platform-runtime.md) |
| 路由/可信导航 | [router](https://github.com/natureworkds/nds-web-templ/tree/85252e29/src/router)、[Shell导航](https://github.com/natureworkds/nds-web-templ/blob/85252e29/docs/knowledge/v3-shell-navigation.md)、[Admin Shell](https://github.com/natureworkds/nds-web-templ/blob/85252e29/docs/knowledge/v3-shell-admin.md)、[布局Controller](https://github.com/natureworkds/nds-web-templ/blob/85252e29/docs/knowledge/v3-shell-layout-controller.md)、[独立非Admin](https://github.com/natureworkds/nds-web-templ/blob/85252e29/docs/knowledge/v3-shell-non-admin.md) |
| 主题/资源 | [主题Runtime事务](https://github.com/natureworkds/nds-web-templ/blob/85252e29/docs/knowledge/v3-theme-runtime.md)、[Studio](https://github.com/natureworkds/nds-web-templ/blob/85252e29/docs/knowledge/v3-theme-studio-package.md)、[资源](https://github.com/natureworkds/nds-web-templ/blob/85252e29/docs/knowledge/v3-theme-assets.md)、[产品域](https://github.com/natureworkds/nds-web-templ/blob/85252e29/docs/knowledge/v3-product-theme-boundary.md) |
| SDK/插件/AI | [插件SDK类型](https://github.com/natureworkds/nds-web-templ/blob/85252e29/packages/plugin-sdk/src/types.ts)、[远程插件ADR-0003](https://github.com/natureworkds/nds-web-templ/blob/85252e29/docs/decisions/ADR-0003-v3-m0-remote-plugin-runtime.md)、[demo-map](https://github.com/natureworkds/nds-web-templ/tree/85252e29/src/features/demo-map)、[demo-dispatch](https://github.com/natureworkds/nds-web-templ/tree/85252e29/src/features/demo-dispatch)、[AI](https://github.com/natureworkds/nds-web-templ/tree/85252e29/src/ai) |
| AE 与授权 | [AE configure](https://github.com/natureworkds/nds-web-templ/blob/85252e29/src/nds-request.config.ts)、[OpenAPI sources](https://github.com/natureworkds/nds-web-templ/blob/85252e29/nds-api.config.json)、[生成API](https://github.com/natureworkds/nds-web-templ/tree/85252e29/src/api)、[Access 合同](https://github.com/natureworkds/nds-web-templ/blob/85252e29/docs/knowledge/v3-access-contract.md)、[ADR-0006](https://github.com/natureworkds/nds-web-templ/blob/85252e29/docs/decisions/ADR-0006-v3-access-session-boundary.md)、[真实IAM准备（暂缓）](https://github.com/natureworkds/nds-web-templ/blob/85252e29/docs/development/v3-iam-integration-checklist.md) |
| 工程约束 | [AGENTS](https://github.com/natureworkds/nds-web-templ/blob/85252e29/AGENTS.md)、[目录政策](https://github.com/natureworkds/nds-web-templ/blob/85252e29/config/directory-policy.json)、[Agent治理](https://github.com/natureworkds/nds-web-templ/blob/85252e29/docs/development/agent-governance.md) |
| 版本与交付 | [候选流程](https://github.com/natureworkds/nds-web-templ/blob/85252e29/docs/knowledge/v3-release-candidates.md)、[release-pack源码](https://github.com/natureworkds/nds-web-templ/blob/85252e29/scripts/release-pack.mjs)、[质量工作流](https://github.com/natureworkds/nds-web-templ/blob/85252e29/.github/workflows/quality.yml) |
| 当前状态与原始证据 | [current.md](https://github.com/natureworkds/nds-web-templ/blob/85252e29/docs/tasks/current.md)、[30项台账](https://github.com/natureworkds/nds-web-templ/blob/85252e29/docs/tasks/v3-monorepo-migration-ledger.csv)、[M4-03报告](https://github.com/natureworkds/nds-web-templ/blob/85252e29/docs/verification/v3-monorepo-m4-access-operations-20261228.md)、[v9 final audit](https://github.com/natureworkds/nds-web-templ/blob/85252e29/docs/verification/v3-monorepo-m4-access-operations-20261228/v9-final-audit.json) |

**推荐实施路线：** 产品定位 → 启动、熟悉基础能力 → 生成独立应用 → 写无壳业务与显式路由 → 确认主题域和布局 → 接真实 API 的规范与请求 → 独立插件装配与资源生命周期 → 权限 Adapter 与操作/数据拒绝 → 包级版本、完整质量、实际环境验收。真实 IAM 最后再按项目负责人确定时间恢复；无需为阅读或本地合成学习启动该项。

## 附录 A. V2.0 手册编制时的复核证据（原实践）

本次文档基于远端交接 SHA `85252e29` 对源码、脚本、生成器、候选清单、说明和原验收报告进行复核，原仓未被修改；文档及示例验证独立执行，不重启 M4-04、不推送、不发布。旧版本手册中根仓 `gen-route`、双 UI、AE alpha 等内容不用于当前实践。以下为本次新增的实际检查，区分于第 29 章历史完整验收。

| 本次检查 | 结果 |
|---|---|
| Git 源码 SHA 与远端 | `85252e29a809fddf6aba0cc4542a2931c8abc320` 一致，工作区未修改；读取实际 scripts/exports/路由/配置。 |
| 候选原始 ZIP、清单和 AE tgz | SHA-256 均与第 5 章一致；生成器验证目录归档与 SBOM。 |
| 新建 Hybrid `/portal/`、Screen `/screen-app/`、第三方 GIS 扩展 | 三工程真实生成、首次安装、冻结安装、类型/实际生产构建通过；两应用双产物均构建成功。Node 22.22.2 / pnpm 10.29.2，Linux。 |
| 第 19 章资产列表 | 在实际生成的门户中加入手册两份 Vue 文件和显式路由，类型检查/生产构建退出 0。 |
| 第 18.2 章插件实现 | 将示例替换独立插件入口后实际 typecheck/build 退出 0；三个 manifest 的真实 remoteEntry SHA 校验通过。 |
| 第 15 / 16 / 22 章纯合同 | 独立真实归档消费者执行 NavTree 切片、Theme Core 243 个 light token、Access 合成 grant/can/否定断言，均通过。最初把品牌 token 直接预期 `#0052D9` 的断言失败，正确值为 CSS 别名 `var(--td-brand-color-7)`；继续解析得到 `#0052d9`，复验通过。 |
| 子路径生产预览（HTTP 层） | 首次默认 Vite preview 对深链返回 HTML 200，但 config.js 返回的不是 Javascript；改为显式 `--base /portal/`、`--base /screen-app/` 并复验 8 个入口/深链/配置/manifest 均 HTTP200、JS MIME 正确、remoteEntry 摘要一致。手册已改写命令。此为 HTTP 与构建资源核验，不是浏览器 DOM 验收。 |
| 原仓治理 | `node scripts/check-governance.mjs` 退出 0，6 项软拆分提示、0 迁移基线；未重跑整套44项门禁。 |
| 浏览器与真实环境 | 本次补充练习尝试安装 headless Chromium 时官方下载返回 HTTP403，未新增 UI/E2E 运行证据；仍引用第29章真实既有浏览器验收。没有真实 IAM/生产数据、registry 发布、原生 Mac/Windows 或 CI 新证据。 |

V2.1 历史配套实践材料 ZIP 含第 19 章两份业务 Vue 文件、路由插入片段、第 18.2 章插件入口、第 15/16/22 章纯合同示例，以及原始 v9 候选 ZIP（同字节内嵌，不重打 tgz）；不附带整个业务仓、node_modules 或真实凭据。V2.2 源包保留历史练习示例；执行本轮生成命令时只使用新版完整 v3 封装，不用历史 v9 ZIP 作为默认输入，并在新建的合成演示工程练习。


## 附录 B. V2.1 图解与目录更新

V2.1 历史图解以交接提交 `85252e29a809fddf6aba0cc4542a2931c8abc320` 为唯一证据版本，远端 migration/monorepo-v3 同基线。未修改原仓或部署配置、未推送、未发布、未恢复真实 IAM。逐项核对实际 boot、package manifest、生成器、PluginHost、依赖图、远程加载器、Access 和 action 代码。重点更正历史 V1 图解、远程预检发生在 JS 执行前/后的区别、单插件事务与批量非原子边界、授权刷新与 commit 先后、当前卸载不自动级联的约束。

- **图形工具：** [Archify](https://github.com/tt-a1i/archify) 的离线、源码可追溯思想；本版选择本地 Graphviz 生成架构 DOT / SVG，确定性 SVG 序列图，以自包含 HTML 交互展示。不使用 V1 Archify 产物，不上传源码至第三方，也未安装全局技能。
- **15 张图、130 个节点或步骤的源码定位：** 每条路径与起止行在该 SHA 上核验；图形源 `figures/diagrams.json`、DOT 和 SVG、`build_diagrams.py` 均随图解源包交付。
- **目录索引：** 依据 Git ls-files 的 1489 个 tracked 文件生成目录树与 CSV，而非运行时扫描生成路由。HTML 可检索路径、职责并跳转固定提交；只收录文件路径，不将配置值或凭据复制进图解。
- **维护：** 先核实新提交与所有边/调用关系，再更新图形 JSON/脚本、重渲染和验证；不要仅替换 SHA 使旧图冒充新版本。仓库旧 `docs/architecture` 保留原版本证据。
- **验证范围：** V2.1 是文档与图形更新，原产品 44 项验收证据仍见第 29 章；V2.1 当时不重跑产品构建、真实后端或原生 Windows/Mac 验收；V2.2 新的真实验证见附录 C。图源、链接、HTML 交互和离线资源的验证结果见源包的 `verification.json`。


## 附录 C. V2.2 专项变更与可复验边界


本轮保留原主题、Shell、业务与十个公共包源码及原 v9 所有21个 core 文件；仅修改生成器、安全路径、冻结锁、构建/开发/预览工具、发布校验与质量工具。Linux Node22.22.2/24.24.0、pnpm10.29.2、Chrome158；Windows x64 本机 Node22.22.2/pnpm10.29.2、Chrome159.0.8154.113 与 Edge159.0.4402.78 已真实验证。MacBook Pro macOS 27.3 arm64，固定 Node22.22.2/pnpm10.29.2，原生 Chrome159.0.8154.113、Safari27.3 已真实验收；真实企业 IAM M4-04/G4 暂缓，托管CI/registry发布未执行。

### 验收证据矩阵

| 范围 | 已核验结果 |
|---|---|
| 旧有根/消费门禁 | 44/44，另9门禁；首次B远程素材正例超时1次，原参数独立3次成功，保留原证据 |
| 生成器冻结依赖 | 15/15；真实冷缓存752/131、热离线、首次lock字节与实装核对 |
| Linux | 九独立工程、六产品/路径真实preview & dev/HMR/12次AE mock、五共享、受管A↔B、普通Vue、App+pure；100轮单/双插件净增1.18/2.10MiB，低于4MiB |
| 原有UI | 60/60导航；官方预设28、主题文件54、rail89、固定标签74、brand80、20轮主题切换；原版Hybrid 11 CSS字节一致 |
| Windows | 首次frozen/离线、3产品与pure真实构建，Chrome/Edge各3真实运行，6×2 AE mock、CSS/代码HMR、生产完整SHA未变；两浏览器App+pure、4负例、纯插件本地mock/事件/HMR/卸载均通过 |
| macOS | 原生 Chrome159、Safari27.3 各3产品，12次AE、真实 preview/dev HMR、纯插件互装、生产全SHA保持；Safari 1280px桌面三次稳定复验和800px窄屏真实操作通过；97单测、10治理、9发布策略，实际冻结根933依赖 |
| 跨平台发布 | Windows 与 macOS 本地 core-only 十包诊断 pack/check 均通过；CRLF 仅规范分隔；诊断包不替换冻结v3、不代表正式发布 |
| 统一入口 | unit、consumer、composition 和最终 `pnpm test:scaffold:release` 聚合入口均实际执行 exit0；native 已在 Windows/macOS 实际通过，不自动执行托管CI或发布 |
| 未验 | 真实企业 IAM、生产CDN/私服发布与托管CI，不用 mock 代替；不属于本地生成器27项阶段完成的生产放行 |

### 原生 Safari 复验

macOS 使用内置 Safari WebDriver、真实浏览器而非 WebKit 近似；直接预览加回环 HTML 观察器、开发启动与刷新错误记录、真实点击动作等待、桌面与紧凑视口、全产物 SHA，并保留初始点击拦截/过渡失败和三次相同用例复验。参阅 `docs/verification/v3-scaffold-s5-macos-20261229.md`。

### 四条实践边界

- 旧 v9 核心候选与新 v3 生成器封装不是版本升级，十公共包及 SBOM 原 bytes 仍保持。同一封装内 app、plugin 各有独立确定锁，开发者采用首次 `--frozen-lockfile`；不要先安装再冻结。
- 生产 preview 是产物验证，不是 dev；Dev 中 AE runtime 的模块预构建专用隔离仅针对 dev，保证真实运行配置不会被重复模块实例化。
- `scaffold:plugin` 的本地 playground 不承诺真实授权；生产输出只提供 remote 和资源。需可信宿主测试访问、页面、动作及实际撤权，不让插件自行扩张可见权限。
- 原生平台应在独立新路径使用固定工具链；CRLF 清单解析只处理行分隔，不改变被校验许可证和归档摘要。Windows 使用实际 pnpm JS entry，避免嵌套 shell；若离线 bundle 缺 Changesets base 引用，仅恢复经核验的原基线引用，绝不修改全局设置或原工程。



## 当前本地源码定位（交付 bundle） {#local-source-reference}

专项分支已推送阶段提交 2cefb1ac，新增原生验收及最终增量待推送，请在交付源码 clone 中定位以下真实行号。目录检索中变更文件的本地链接指向本节，不伪造远端链接。

<span id="src16-core"></span>**原十包核心候选 / 归档＋SBOM**：`scripts/release-pack.mjs:14-63`，local pack 只生成 core-only；不得发布或重打同版冒充原冻结包。

<span id="src16-seal"></span>**scaffold:lock-candidate / 锁与源指纹绑定**：`scripts/scaffold-lock-candidate.mjs:10-55`，在已实际安装的独立 app/plugin 初始工程上校验 importer 与已安装归档内容，仅在新目录封装。

<span id="src16-full"></span>**完整封装 v3 / 24个实际文件**：`tools/create/scaffold-locks.mjs:87-107`，原21文件不变，增加两个锁模板和 scaffold-locks.json；严格检查 catalog、依赖、生成器指纹和外部目录。

<span id="src16-app"></span>**scaffold:app / 可运行宿主＋业务远程**：`tools/create/app-scaffold.mjs:16-33`，参数、目标目录、候选、产品路径统一验证，通过 staging 生成独立 app。

<span id="src16-plugin"></span>**scaffold:plugin / SFC＋playground＋remote**：`tools/create/plugin-scaffold.mjs:15-60`，只生成业务插件、公开SDK、真实Vue组件及独立开发夹具；生产不携带第二宿主。

<span id="src16-safe"></span>**路径与源输入门禁**：`tools/create/target.mjs:9-61`，禁止覆盖非空目标、源内/祖先目录、链接；生成阶段失败清理暂存而不是任意修改已有工程。

<span id="src16-install"></span>**冻结安装／实际消费**：`tools/create/candidate.mjs:82-100`，生成时复制指定 app/plugin lock 与精确候选归档，第一次 frozen；热缓存可 offline。

<span id="src16-dev"></span>**开发期／生产隔离**：`build/plugins/dev-runtime-optimizer.ts:19-35`，仅 ctx.dev 配置AE模块预构建边界，避免同一配置变成双实例；生产构建不启用该逻辑。

<span id="src16-pack"></span>**统一打包校验**：`scripts/release-policy.mjs:12-63`，归档列表仅归一 LF/CRLF 行分隔，许可证/SBOM/成员字节不放宽；Windows使用固定pnpm JS CLI。

<span id="src16-matrix"></span>**独立验证／回归 / 生产字节保持**：`tests/native-scaffold-matrix.mjs:44-94`，Windows Chrome/Edge 与 macOS Chrome 三产品、锁和实际安装；先构建并计算 host/remote SHA，再运行 preview/dev/HMR 和互装。

<span id="src16-safari"></span>**macOS 原生 Safari / 预览/开发/组合验收**：`tests/native-safari-probe.mjs:155-192`，原生 safaridriver 真实三产品，局部错误观察、HMR、AE；再用原生 WebDriver 点击验证纯插件与宿主互装。

