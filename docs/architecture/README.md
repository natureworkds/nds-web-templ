# 从这里理解 NDS V1

这份说明面向第一次接触工程的人。先打开 [交互图解入口](index.html)，按 01 → 04 阅读，再带着一个小需求找源码。HTML 可以直接在浏览器打开；在线仓库若只显示源码，先下载本目录，再打开 index.html。四张图均可独立使用。

## 先理解两个工程

想先认目录、或准备新增业务时，阅读 [工程目录与业务扩展约定](../development/directory-guide.md)。该页逐层说明根目录与 src 职责，并给出业务域放置示例和目录检查范围。

| 工程                           | 负责什么                                                | 从哪里看起                                                               |
| ------------------------------ | ------------------------------------------------------- | ------------------------------------------------------------------------ |
| nds-web-templ（本仓库）        | 页面外壳、布局、主题、静态导航、UI 选择、配置与插件装配 | [quasar.config.ts](../../quasar.config.ts)、[App.vue](../../src/App.vue) |
| nds-request-api-ae（独立仓库） | HTTP、SSE、WebSocket，以及 Quasar 扩展钩子              | ae/src/index.js、ae/src/client/runtime.ts、ae/README.md                  |

“宿主”就是使用这些能力的前端项目。“AE”是 Quasar App Extension（应用扩展），负责接入 Quasar 的构建流程。“boot”是挂载页面之前执行的初始化模块。“运行时”指代码已经在浏览器里执行的阶段。

当前 V1 提供可运行的前端基座，没有默认登录、权限、业务后端调用或自动长连接。图中的“服务端”仅表示将来显式请求的配置目标，不代表仓库提供了后端服务。图例的执行逻辑包含浏览器代码，不表示这些模块部署在服务器。

## 用四张图回答四个问题

1. [整体架构](architecture.html)：谁负责页面，谁负责公共能力？箭头表示使用或装配关系，不表示执行时间。UI 通过 virtual:ui-adapter 这个构建别名选择 Naive 或 Ant；它不是浏览器里的动态切换开关。
2. [启动流程](startup.html)：为什么要先读配置再显示页面？沿正常分支看 runtime-config → app → request-init → Uno 样式与挂载，再看加载失败、校验失败和销毁分支。
3. [插件接入时序](plugin.html)：安装包之后到底发生什么？分别看安装/invoke、dev/build、浏览器初始化、可选卸载。向下滚动读完整图；箭头顺序表达调用先后，间距不代表耗时。
4. [HTTP 内部时序](http.html)：一次 http.get 如何经过实例、并发队列、策略、传输和响应处理？这是显式调用后的路径，不是首屏启动时的网络请求。

## 为什么这样拆分

下面是依据现有代码职责作出的阅读解释，不是新增的功能承诺。

- 页面依赖统一 UI 契约，让共同页面在选定的 UI 库上工作。该契约只覆盖已实现的组件能力，不承诺两库全部原生 API 等价。细节见 [UI 契约](../development/ui-contract.md)。
- 宿主决定何时加载部署配置、如何显示错误和何时释放资源；独立请求包负责协议能力。插件不反向依赖宿主的主题、页面和登录业务。
- 构建配置与部署配置分开：.env、UI_LIB 和 quasar.config.ts 影响构建；public/config.js 在浏览器启动时加载并校验。修改后者不能改变已编译的路由模式或 UI 库。
- 初始化和使用分开：init 建立可用实例；业务代码随后按需调用 HTTP，或显式创建并连接 SSE/WS。destroy 回收实例所拥有的资源。

## 跟着启动流程读源码

| 顺序 | 源码入口                                                                                         | 重点看什么                                          |
| ---- | ------------------------------------------------------------------------------------------------ | --------------------------------------------------- |
| 1    | [quasar.config.ts](../../quasar.config.ts)                                                       | boot 顺序、router/stores 入口、UI 别名与构建插件    |
| 2    | [runtime-config.ts](../../src/boot/runtime-config.ts)、[runtime.ts](../../src/config/runtime.ts) | 等待 config.js；校验配置；错误时阻断后续启动        |
| 3    | [app.ts](../../src/boot/app.ts)                                                                  | 主题、语言、错误反馈、静态路由和页签装配            |
| 4    | [request-init.ts](../../src/boot/request-init.ts)                                                | 使用配置显式 init；提供实例；卸载和热替换时 destroy |
| 5    | [App.vue](../../src/App.vue)                                                                     | UiProvider 包裹页面外壳，RouterView 显示当前路由    |

热替换（HMR）指开发时更新模块而不完整刷新页面。请求资源在这个阶段也要清理，防止旧实例遗留。

## 插件有两种入口

独立仓库的 ae/package.json 把 main 指向 ae/src/index.js，供 Quasar CLI 读取扩展钩子；exports 指向编译后的 dist/client，供浏览器业务代码导入。这两个入口面对不同执行环境。

扩展钩子检查兼容版本并追加 boot；扩展自己的 boot.register.ts 只提供运行时版本标记。真正的请求初始化由本宿主的 request-init.ts 完成。安装钩子和卸载钩子当前都是空函数，不生成或删除业务页面。

当前宿主已经登记了扩展并依赖 vendor 中的本地候选 tarball（打包归档文件），不用每次启动都重新 invoke。候选包尚未公开发行；不要直接把依赖改成一个假定已存在的 registry 版本。

新增到另一个干净宿主、升级候选包或卸载时，先看独立仓库 ae/README.md 与 scripts/verify-distribution.mjs。uninvoke 取消扩展登记但保留包，remove 还会卸载包；使用 remove 前先迁移宿主对该包的 imports 和初始化代码。不要把本图当成可直接复制的公开安装命令。

## 我想改功能，该看哪里

| 需求                   | 修改入口                                   | 要保持的约束                                                                  |
| ---------------------- | ------------------------------------------ | ----------------------------------------------------------------------------- |
| 增加页面、菜单与标题   | src/pages、src/router/routes、src/locales  | 按现有 metadata 加路由；用 pnpm gen-route 生成路由，不手改 src/router/elegant |
| 改布局、主题、页签     | src/layouts、src/stores/modules、src/theme | 先追踪已有状态和组合函数，避免再建一套主题状态                                |
| 切换 Naive/Ant         | src/ui-libs、scripts/test-ui.mjs           | 构建时选择；页面使用共同契约，新增能力同时核对两库                            |
| 更换 API 地址、超时    | public/config.js、src/config               | 用真实部署配置；字段必须通过校验                                              |
| 发起业务请求           | 页面对应的业务模块、request-init.ts        | 等初始化就绪；明确响应契约与错误处理                                          |
| 改重试、队列、响应解包 | 独立仓库 ae/src/client/core                | 属于请求包能力；重建并验证同一 tarball 后再更新宿主                           |
| 使用 SSE/WS            | 独立仓库 ae/src/client/sse.ts、ws.ts       | 按需创建与 connect，明确销毁归属；不会随首屏自动连接                          |

## 第一次运行

前提：Node 22.22.2、pnpm 10.29.2，以及本仓库完整的锁文件、补丁和 vendor 候选包。在本仓库根目录执行；你当前机器目录是 F:\frameupdate\nds-web-templ。

```powershell
node --version
pnpm --version
pnpm install --frozen-lockfile
pnpm dev
```

预期：版本与前提一致；安装执行 Quasar prepare；开发服务器启动后按终端显示的地址访问（当前配置 127.0.0.1:9527）。正常应显示基座页面；如果出现配置错误页，从 config.js 的加载与校验查起。不要为了首屏而虚构业务服务器。

需要确认修改后的类型与构建时，在另一个终端的同一目录执行：

```powershell
pnpm typecheck
pnpm build
```

要体验另一套 UI，在结束当前开发进程后执行 pnpm exec node scripts/test-ui.mjs antd dev。常用运行与验收命令见 [根 README](../../README.md)；本说明列出的上手步骤不是本次重新执行的产品测试。

## 图解来源、验证与更新

- 生成器：[tt-a1i/archify](https://github.com/tt-a1i/archify)，本次实际使用 3.1.0。HTML 是工具生成文件，不在项目运行时引入 Archify 依赖。第三方模板许可见 [ARCHIFY-LICENSE](ARCHIFY-LICENSE)。
- 源码基线：宿主 a74b0d8d7a09480763030aa03dce547e25c86ea2；请求包 0dfd442bc4a7672e2dffe4c5661f1ec1606b4f03。引用片段与当时工作区文件核对一致；其他已有未提交修改未作为新功能画入图中。
- 插件仓库未配置 origin，因此使用固定提交的独立本地副本核验；仓库身份取自 ae/package.json，没有修改原仓库远程配置，也未核验远端是否公开存在。
- sources 下保留四份 Archify JSON；evidence 下保留原始生成/浏览器验收记录和片段清单。HTML 为通过检查的原产物逐字节复制件，SHA-256 对照见 evidence/distribution.json。原始记录中的绝对路径属于生成现场，不代表拷贝后重新执行过检查。
- 图形/schema、源码溯源、严格产物检查与真实 Chrome 浏览器检查已通过。截图检查结果另见 evidence/review.md；这些检查验证图解，不替代应用功能、托管 CI 或发布验收。
- 失效条件：boot 顺序、UI 选择机制、扩展 main/exports、初始化生命周期或 HTTP 处理顺序发生变化时，必须重新追踪源码、更新 JSON 和文中基线，再运行 Archify finalize 与浏览器检查。维护方法见 [MAINTENANCE.md](MAINTENANCE.md)。
