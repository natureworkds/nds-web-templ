# nds-web-templ 目录与业务编码要求

依赖、锁文件和生成器的精确版本应保持一致。src/api只由工具生成；项目自己的候选身份和验收记录留在其README及验证文档，本文会复制到新宿主，不携带模板独有验收链接或固定归档身份。

## 修订记录

| 版本 | 日期 | 修订内容 |
| --- | --- | --- |
| v2.3 | 2026-12-28 | M3-02：通用宿主运行时（插件事务、动作确认、上下文与资源预检）移入独立 platform-runtime；Quasar 应用保留装配、UI、真实服务适配。 |
| v2.2 | 2026-12-27 | 新增 shell，六布局能力和纯导航契约独立。 |
| v2.1 | 2026-12-27 | 新增 theme-core，纯模型/官方编译、类型及 CSS/JSON 导出独立。 |
| v2.1 | 2026-12-28 | 登记独立 Access 权限契约候选；主题/Shell 不依赖 IAM。 |
| v2.0 | 2026-12-19 | 升级至 3.0.0 目录政策：新增 `packages/plugin-sdk`、`src/ai`，移除 2.x `src/ui-libs`、`src/enum`、`packages/color`、`packages/materials`。 |
| v1.3 | 2026-12-04 | 明确候选身份留在工程自身README；真实overlay检出本仓链接不可复制后移除，保留通用目录职责。 |
| v1.2 | 2026-11-26 | alpha.12沿用vendor/锁/生成器精确版本，SSE修复包不重打；本机SSR证据与templ SPA双UI分开记录。 |
| v1.1 | 2026-11-18 | alpha.10 vendor/锁/生成器精确版本一致；不增加实验产品路由，隔离验证与真实双UI分责。 |
| v1.0 | 2026-11-07 | 从本次实质修改起补记；登记src/api受管生成物、双配置与新AE boot，临时预览排除手写源码检查。 |

用途：第一次阅读 nds-web-templ 时知道“每层负责什么”，新增业务时知道“应该放哪里、怎样编码”。本文随本仓库维护，单独下载本仓库即可阅读；生成器输出的业务工程也沿用这些约定。先读根 README 完成运行，再按本页定位源码。

标记含义：**业务**可以按规则扩展；**框架**维护共同能力；**生成**由工具写入；**工具/资料**不参与浏览器业务执行。不是所有目录都需要每个开发者修改。

## 1. 本仓库的结构

```text
nds-web-templ/
├─ src/       应用源码与业务扩展点
├─ public/    部署配置与公开静态资源
├─ packages/  已有的 workspace 公共包
├─ build/     构建配置与插件
├─ tools/     新工程生成器
├─ scripts/   工程检查与自动化
├─ tests/     自动化测试
├─ config/    工程治理配置
├─ patches/   固定依赖补丁
└─ docs/      本仓库文档与验收记录
```

所有示例路径都相对本仓库根目录。正式代码通过声明的包依赖使用独立能力，不通过 ../ 导入仓库外源码；业务源码不写入临时工具目录。`.nds-api/baseline`和reports保存已采用规范及报告，随Git管理；候选/预览/建议/事务不入库，不保存凭据。src/api由nds-api生成，不手工编辑。

## 2. 仓库根目录

下表覆盖维护中的根目录；有些只在安装、构建或内部候选模式下出现，不需要为凑齐目录而手动创建。允许的根目录和职责机器清单见 [directory-policy.json](../../config/directory-policy.json)。

| 目录                                         | 作用                                                   | 修改范围                                       |
| -------------------------------------------- | ------------------------------------------------------ | ---------------------------------------------- |
| src/                                         | 浏览器应用源码，见下一节                               | 业务与框架分层维护                             |
| public/                                      | 原样部署的 favicon.svg、config.js 等；文件对访问者公开 | 部署配置和无需构建转换的资源；不放密钥         |
| build/config、build/plugins                  | Quasar/Vite 构建辅助配置、路由扫描、UI 自动导入等      | 框架；不放业务 API                             |
| config/                                      | 行数例外、提交、目录等工程治理配置                     | 工具；不同于 src/config 和 public/config.js    |
| packages/                                    | Workspace 公共包，见下表                      | 框架；不为每个业务域建包                       |
| .changeset/                                  | 包级独立版本变更集配置                                 | 仅模板作者维护；不自动发布 registry                  |
| tools/create/                                | 生成新宿主的工具                                       | 模板作者使用；生成后的业务工程可能没有 tools/  |
| scripts/                                     | 类型之外的治理、UI、生产、生成器等检查脚本             | 工具；不被业务页面导入                         |
| tests/、tests/e2e/                           | 单元/治理/生成器测试与浏览器场景                       | 测试；新业务测试按业务名归类                   |
| patches/                                     | 固定版本依赖的补丁                                     | 框架；与锁文件一起维护，不改 node_modules 替代 |
| docs/                                        | 文档；各分区作用见后文                                 | 资料                                           |
| vendor/                                      | 内部候选 tarball；按需出现                             | 生成器内部测试用途，不是业务代码目录           |
| .github/、.gitee/                            | CI/协作配置；.gitee 为继承目录                         | 工具；新流程优先复用现有入口                   |
| .cursor/、.codex/、.claude/                  | 项目或本地编码工具配置，来源与是否提交按现有约定       | 工具；不能承载产品功能或替代 AGENTS.md         |
| .vscode/                                     | 共享编辑器设置                                         | 工具                                           |
| .git/                                        | Git 历史与内部数据                                     | Git 维护，不能手工修改内容                     |
| node_modules/、.quasar/、dist/               | 安装依赖、Quasar 生成文件、构建产物                    | 生成；不手改、不存业务源码                     |
| coverage/、test-results/、playwright-report/ | 测试输出                                               | 生成；不当成源码提交                           |
| .workbuddy/                                  | 本地临时执行资料                                       | 工具；无正式模块可依赖它                       |

patches 的逐项用途、Windows 故障原理、pnpm 安装注入链、只读检查与升级撤除步骤见 [补丁目录说明](../../patches/README.md)。补丁文件、workspace 注册和锁文件需要一起维护。

请求AE的开发期根JSON与运行期src/nds-request.config.ts、public/config.js协作见[新手说明](request-api-v3.md)。旧request-init已删除，AE boot负责默认实例所有权。

根文件也有分工：package.json 声明命令和依赖，pnpm-workspace.yaml 声明 workspace 包，pnpm-lock.yaml 固定依赖结果；quasar.config.ts 装配应用与 boot，uno.config.ts 配置样式工具；.env\* 是构建配置；AGENTS.md 是协作规则入口。不要新增 main.ts 绕过 Quasar 的启动装配。

| packages 子目录 | 用途                         |
| --------------- | ---------------------------- |
| theme-core      | 纯主题模型、官方映射及编译   |
| theme-runtime   | 独立主题域生命周期、Vue 事务与存储协调 |
| theme-studio    | 可选主题工作室、工具条、编译后样式与图标 |
| access          | 产品无关的授权快照、可信注册与生命周期（M4 候选） |
| shell           | 六布局、纯导航、布局控制器与独立 Admin/Screen/Blank Shell |
| hooks           | 不绑定具体业务的组合函数     |
| plugin-sdk      | 插件契约与类型护栏           |
| platform-runtime | 通用插件宿主、远程准入与可撤销事务、动作确认和上下文 |
| scripts         | 工程 CLI 命令                |
| uno-preset      | UnoCSS 规则预设              |
| utils           | 跨工程可复用的公共工具       |

workspace 包不反向导入宿主 src。只有出现稳定的跨工程使用需求时才评估新增包；一个页面的 helper 不需要变成 packages 下的新包。

## 3. src：从页面到框架

| 目录                                 | 职责与已有结构                                      | 扩展规则                                                          |
| ------------------------------------ | --------------------------------------------------- | ----------------------------------------------------------------- |
| pages/                               | 文件路由页面；已有 home、ui-contract 和 \_builtin   | **业务入口**；只放路由页面，普通子组件不要放这里以免参与扫描      |
| features/                            | **本次登记的业务扩展点，尚未创建业务目录**          | 按业务域放 API、组件、组合函数、类型和局部状态；按需创建          |
| components/common、components/custom | 共享组件、现有自定义展示组件                        | 不继续堆入仅一个业务使用的组件；放回 features/<业务域>/components |
| hooks/common                         | 跨页面 Vue 组合函数，即复用响应式逻辑的函数         | 业务专用逻辑放 features；不重复造请求生命周期                     |
| stores/modules                       | Pinia 全局状态；已有 app、route、tab、theme         | 仅跨页面共享且需要持续保存的状态；局部表单留在业务域              |
| router/routes                        | 内置路由与静态路由装配                              | 按既有 metadata 与生成流程扩展                                    |
| router/elegant                       | 文件路由生成结果                                    | **生成**；用 pnpm gen-route 更新，不手改掩盖扫描问题              |
| layouts/                             | base-layout、blank-layout 等外壳                    | **框架**；页面内容不直接写进布局                                  |
| ui-libs/                             | 构建时 UI 选择、Naive/Ant 适配和共同组件契约        | **框架**；页面不能直接按 UI 库写两套业务分支                      |
| api/ | nds-api按source生成的函数/模型/门面 | 生成；用pull/apply或generate维护，业务不手写DTO补泛型 |
| boot/                                | runtime-config、app、AE客户端boot、Uno等初始化入口 | **框架**；按启动依赖顺序维护，不塞入某个页面的数据加载            |
| config/                              | 部署 API 配置加载、校验和错误展示                   | **框架**；业务请求参数放业务域，不混成部署配置                    |
| plugins/                             | 预装业务插件清单与应用级基础能力装配 | **框架**；通用宿主事务位于 @nds/platform-runtime |
| ai/ | AI入口、引擎和助手组件，由宿主连接通用运行时 | **框架**；UI不进入平台运行时包 |
| theme/、styles/                      | 共享主题、全局样式                                  | **框架**；仅一个页面使用的样式留在对应组件                        |
| locales/                             | 国际化配置、语言词条                                | 按既有结构添加业务词条，不在页面硬编码多语言分支                  |
| assets/imgs、assets/svg-icon         | 经构建处理的共享图片与 SVG                          | 共用资源在这里；业务私有资源放业务域 assets                       |
| constants/、enum/                    | 共享常量与枚举                                      | 业务专有常量/类型放业务域，不为归类而变成全局                     |
| typings/                             | 全局类型及生成声明                                  | 不承载某个接口的响应 DTO；生成声明不手改                          |
| utils/                               | 无界面、无业务状态的跨业务纯工具                    | 不放业务请求、全局实例或订单/客户等专有规则                       |

## 4. 新业务放置示例

这是本次确定的项目目录约定，不代表当前模板已经实现了“订单”业务。新业务域使用小写英文 kebab-case（例如 order、customer-center）；先搜既有域，再按需加文件。不要预建空的 api、model、components 目录。

```text
src/
├─ pages/order/index.vue             路由入口，组合业务视图
└─ features/order/                   订单域实现，按需要选择以下内容
   ├─ api.ts                        订单接口函数，使用已接入的请求包
   ├─ types.ts                      订单请求/响应类型
   ├─ components/order-list.vue      不参与路由扫描的业务视图
   ├─ composables/use-order-list.ts  订单域响应式逻辑
   ├─ model/                        复杂时再拆的纯规则/局部状态
   └─ assets/                       订单私有资源
tests/order/                        对应业务测试，按需要创建
```

api.ts 增长后可在**同一业务域内**拆为 api/；types.ts 同理按实际职责拆分。目标是让同一个需求的改动聚在一起，不要求每个业务域拥有同样多的文件。

依赖方向：pages → features → 共享组件/组合函数/工具或请求包。features 不反向导入 pages、build 或 tools；公共 packages 不导入 features；业务域之间不直接访问彼此的内部文件。需要跨域协作时先定义明确接口，稳定的共同规则再按 AR-03 评估提取。

具体步骤（工作目录为业务工程根目录）：

1. 搜索现有 pages 和 features，确认业务名称与路由没有重复。
2. 在 pages/<业务域>/ 增加路由入口，需要复杂实现时再放到 features/<业务域>/；不把子组件留在页面扫描目录。
3. 按现有路由 metadata 与 locales 结构添加标题、菜单和词条；执行 pnpm gen-route，再检查实际生成 diff，不能把多余路由直接从生成文件删掉。
4. 页面通过共同 UI 契约使用组件，通过已初始化的请求包发请求；不新建另一套 axios/fetch 全局客户端或登录机制。
5. 执行 pnpm typecheck、pnpm check:governance、相关业务测试和 pnpm build。预期没有未登记目录，生成路由只包含计划中的页面；界面相关改动再验证两套 UI。

这些步骤是后续扩展指南，本次没有生成示例订单或调用真实业务接口。

## 5. 业务编码要求

- **职责与依赖**：路由页面负责组合视图；接口、业务规则和局部状态放在对应 features 业务域。共享目录只接收已有跨业务用途的能力，不把业务名称藏进通用 utils。
- **类型与输入**：新增业务逻辑使用 TypeScript，组件的 props、emits 与接口参数/返回值写明类型。接口数据类型（DTO，即服务端与页面交换的数据结构）留在业务域；外部不确定数据先校验再使用，不用 any 掩盖未确认的字段。
- **组件与状态**：页面使用已有 UI 契约与组件，不按 Naive/Ant 复制两套业务。临时表单和加载状态留在组件或域内组合函数；确实跨页面共享时才进入 Pinia。
- **请求与资源**：复用已初始化的请求包，显式处理加载、空数据、失败与取消；不把配置缺失伪装为成功。页面创建的订阅、定时器和连接必须在对应生命周期释放。
- **样式与语言**：业务专用样式留在组件，主题值从现有主题能力取得；界面词条按 locales 结构补充，不另建语言或主题全局实例。
- **生成与验证**：不手改路由/类型生成文件、依赖安装目录或构建产物。变更后执行上节的类型、治理、相关场景与构建检查；声明验证结果时区分实际执行与待执行。

通用文件规模、重复设计、提交格式与证据要求统一以 [AGENTS.md](../../AGENTS.md) 和 [治理规范](agent-governance.md) 为准；本页补充业务放置与编码边界，不另立一套通用规则。

## 6. 新建目录的判断与检查

- **正常新增**：已有 pages/<域>、features/<域>、tests/<域> 内按职责扩展；不需要修改根目录清单。
- **需要说明的新边界**：根目录、src 一级目录或 packages 新包。先说明既有目录为何不合适、负责什么、允许依赖谁、是否发布/生成，再同步本说明与 config/directory-policy.json。涉及跨工程架构变化时记录 ADR。
- **避免别名重复**：src/api由AE独占管理生成函数/类型，不再作为手写业务入口；不并建src/services、src/service、src/modules、src/business、src/common等重复入口。业务编排可放features/<域>/api.ts并调用生成API，框架请求协议归独立请求包。
- **临时内容**：演示与调试放本地 .workbuddy 或测试 fixtures；稳定自动化用 scripts/tests，不建根目录 temp、demo、backup 等作为长期产品入口。

pnpm check:governance 现在读取 directory-policy.json，检查根目录、src 一级目录、packages 一级目录，发现未登记的目录会失败；目录名之外还必须登记非空职责。已登记的可选目录允许不存在，不会自动创建。这个检查已经接入现有提交钩子和 CI 的治理命令。

机器检查不判断文件里的业务语义，也不检查全部深层目录或解析 import 依赖方向；不能靠“改名/加一条清单”代替职责评审。必要的新能力可以通过明确的目录政策变更扩展，不把当前结构永久冻结。

## 7. 文档放置与维护

docs/architecture 放交互图和源码导读；development 放操作规范；decisions 放架构决策（ADR，即记录为何选择某种设计）；knowledge 放可复用结论；memory 放错误与防复发记录；tasks 放当前进度；verification 放真实验证证据。业务说明优先补已有分区，不平行再建一套 wiki。

来源与核验：2026-10-18 实际目录、package.json、pnpm-workspace.yaml、quasar.config.ts、build/plugins/router.ts、src/router/elegant/imports.ts、tools/create/overlay.mjs。目录职责来自当前实现；features 扩展点与目录检查是本次新增约定。生成器会复制此说明、政策和检查器，新工程仍需自行执行检查，不能继承模板的验收结论。目录政策或生成器改变时复查本文。

## alpha.10验证的职责边界

继续沿用src/api、src/nds-request.config.ts和AE自动boot；本轮只换同归档依赖、锁和生成器精确版本，9个API文件不手改。既有请求演示页负责真实双UI四模式，迟到认证/堆快照放AE仓库隔离探针，不新增产品测试路由。vendor旧归档保留；生成器默认10为本地未发布候选，使用外部工程时提供对应tarball，不能当作已发布npm版本。

### M3-02 通用宿主边界

通用插件事务、动作确认、卡片/上下文注册和可信清单预检集中于 `packages/platform-runtime`，应用通过 `@nds/platform-runtime` 公开入口装配；`src/boot/plugins.ts` 仅组装宿主 Router/Pinia、主题域、授权快照、AE逻辑服务、回退与助手命令。业务插件只依靠 SDK，不引入平台运行时，避免重复宿主。
