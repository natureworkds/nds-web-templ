# NDS Web Template

同alpha.13补100秒暖场/交付对照及35秒单PID控制，15普通响应均在归档绑定Page/Frame/Task、PID492实时仍0。精确确认宽读取器丢2387/879688条；准入获允且去掉宽订阅仍未恢复，底层原因未确认。纠正辅助进程标签，19自然404身份仍未验，RL30未达标，Windows最后。 [本轮延时与单PID对照](docs/verification/request-api-alpha13-safari-log-delivery-20261207.md)

同alpha.13普通进程10UI为8过2败（288HTTP/200WS）；模块图无静态环，捕获Ant托管期Naive入口404，七依赖可导入。五组无SDK最小复现显示入口/依赖404恢复边界不同，根因未闭合；RL30未达标，Windows最后。13d7f4b/9cec55dc已在连接恢复后补推送。 [本轮摘要](docs/verification/request-api-alpha13-safari-graph-20261206.md)

6102ace/babe37bc已推送；同alpha.13确认普通Safari因非自动化启动模式拒绝会话。经授权退出后由驱动启动，共享/每UI新建/保留旧标签反序12UI全过（432HTTP/300WS、6会话各DELETE一次）。退出前固定origin7次Naive模块导入失败保留，原生控制9过7败（324HTTP/225WS）；RL30仍未达标，Windows最后。 [宿主摘要](docs/verification/request-api-alpha13-safari-modules-20261205.md)

同alpha.13实际连接用户Terminal驱动：8次创建均HTTP500，45秒观测窗口确认驱动自身约30秒创建超时，真实会话行为未验证。原生控制固定origin为1通过/1失败，独立origin两UI通过，合计108HTTP/75WS；失败首次有Naive正确入口DOM和静态200证据。RL30仍未达标，Windows最后。 [宿主摘要](docs/verification/request-api-alpha13-safari-terminal-20261205.md)

f4c5945/ef7fc12c已推送；同alpha.13原生打开双UI两轮4次通过（144HTTP/100WS）。共享/新建驱动仍在POST /session超时；已定位AppIsReady之后的阻塞阶段，GUI bootstrap仅线索，严格会话对照未验证。旧反例及RL30未达标保留，Windows最后。 [宿主验收摘要](docs/verification/request-api-alpha13-safari-driver-20261205.md)

5f40b99/18463d1b已推送；同alpha.13固定origin重复41次UI，40通过/1失败（反转后Naive入口未挂载），1440HTTP/1000WS；WebDriver开关/认证已确认，重启前后POST会话均超时，严格会话对照未验证。旧失败保留，RL30仍未达标，Windows最后。 [固定origin会话复验](docs/verification/request-api-alpha13-safari-sessions-20261205.md)

e6181d7/01c0e1f9已推送；同alpha.13的Safari隔离11组/21次UI均通过（756HTTP/525WS），12次独立origin；修正夹具缺资源仍200的问题。原Safari根因未确认、反例保留，RL30整项仍未达标，Windows未验。 [Safari隔离复验](docs/verification/request-api-alpha13-safari-isolation-20261204.md)

同alpha.13本机4版双UI资源压力通过（288HTTP/200WS）；Safari Ant原观测启动失败保留，RL30标未达标，诊断轮不覆盖。Windows及完整平台未验证，留到最后。 [alpha.13本机RL30](docs/verification/request-api-alpha13-rl30-20261204.md)

2026-11-27：alpha.12独立探针长期窗口达标，静态/source性能预算通过；lazy体积未达继续延期。[范围与数据](docs/verification/request-api-alpha12-performance-20261127.md)。完整平台、自然GC/RSS和有效token仍未验。

2026-11-27：同一alpha.12在五版浏览器双UI联合压力通过，共360HTTP/250WS。32MiB、共享计量与显式组件卸载归零已核对；完整平台仍待验。[本机RL30](docs/verification/request-api-alpha12-rl30-20261127.md)。

当前候选为 `3.0.0-alpha.13`。同包双UI安装、两源生成、各自类型检查、生产构建和Chrome调用通过；六份基线和九份生成TS不变。[alpha.13同包验证](docs/verification/request-api-alpha13-20261204.md)。alpha.12及以下记录保留各自历史范围，Windows原生与新候选完整平台/资源仍未验证。

2026-11-18：[alpha.10宿主接续](docs/verification/request-api-alpha10-20261118.md)：同alpha.10 templ双UI类型/生产/各8项及各4HTTP、6生成器通过，6基线/9API不变；独立JS/TS生命周期16GET/各21文件保护，templ依赖迟到响应10快照/7类型负例通过；完整平台/资源未验。

2026-11-16：[alpha.9同包复验](docs/verification/request-api-alpha9-20261116.md)：同归档冻结安装、两source只读生成、类型/双UI生产、原有UI各8项及请求各4条通过，6基线不变；完整平台/资源仍未验。

2026-11-15：[alpha.8同包复验](docs/verification/request-api-alpha8-20261115.md)：接入同alpha.8归档并保持alpha.7冻结；双UI类型/生产/UI各8项/页面各4次请求及templ依赖Chrome迟到响应通过，6份基线不变，完整平台/资源仍待验。

## 修订记录

| 版本 | 日期 | 修订内容 |
| --- | --- | --- |
| v1.26 | 2026-12-07 | 补延时与单PID对照、准入及丢消息证据；纠正辅助Networking标签，根因和自然404身份未验，不改验收结论。 |
| v1.25 | 2026-12-07 | 分层校准实时日志；12控制归档关联、19自然404延后复查仍缺直接身份；稳定同包双UI通过，保留失败与排除证据。 |
| v1.24 | 2026-12-06 | 捕获19条MIME自然404及7条文档归属；记录原生缺口、实时流失效和端口冲突，新增协作租约；排除项不删。 |
| v1.23 | 2026-12-06 | 验证六个响应直接关联原生Page/Frame/Task；十UI未复现，预置显式404标记，历史归属不回填。 |
| v1.22 | 2026-12-06 | 更正历史CSS未覆盖；新JS/CSS404关联失败Ant根iframe，补父页URL佐证和上层未验；10UI九过一败留证。 |
| v1.21 | 2026-12-06 | 补齐0/15/40秒时间对照和历史传输候选佐证；六UI通过但两个静态404保留，上层对象及精确过期未验证。 |
| v1.20 | 2026-12-06 | 同包17UI未复现，补推测加载校准摘要，保留历史归属缺口及RL30未达标。 |
| v1.19 | 2026-12-06 | 精确关联三个失败文档，完成12次未注入稳定托管重复，保留首次发网对象及检查器404未验证边界。 |
| v1.18 | 2026-12-06 | 补齐跨阶段请求上下文、预加载发起链及64文件稳定托管反向对照，保留原失败和具体页面归属边界。 |
| v1.17 | 2026-12-06 | 同步模块图、双UI与无SDK最小复现，保留不同404恢复边界和推送待办。 |
| v1.16 | 2026-12-05 | 同步Safari驱动启动后三种模式通过与普通进程模块失败，保留旧证据。 |
| v1.15 | 2026-12-05 | 同步Terminal实际HTTP500、原生固定origin新失败和独立origin通过，旧证据保留。 |
| v1.14 | 2026-12-05 | 同步alpha.13原生双UI控制、驱动预检和Terminal对照未验，保留历史失败。 |
| v1.13 | 2026-12-05 | 5f40b99/18463d1b已推送；同alpha.13固定origin重复41次UI，40通过/1失败（反转后Naive入口未挂载），1440HTTP/1000WS；WebDriver开关/认证已确认，重启前后POST会话均超时，严格会话对照未验证。旧失败保留，RL30仍未达标，Windows最后。 |
| v1.12 | 2026-12-04 | e6181d7/01c0e1f9已推送；同alpha.13的Safari隔离11组/21次UI均通过（756HTTP/525WS），12次独立origin；修正夹具缺资源仍200的问题。原Safari根因未确认、反例保留，RL30整项仍未达标，Windows未验。 |
| v1.11 | 2026-12-04 | 同alpha.13本机4版双UI资源压力通过（288HTTP/200WS）；Safari Ant原观测启动失败保留，RL30标未达标，诊断轮不覆盖。Windows及完整平台未验证，留到最后。 |
| v1.10 | 2026-12-04 | 升级冻结alpha.13；同包安装/两源生成/双UI类型生产浏览器通过，关联SSR；原失败、CLI partial和Windows未验保留。 |
| v1.9 | 2026-11-27 | 关联同包长期与生产入口结果，lazy体积失败保留，宿主业务源码不变。 |
| v1.8 | 2026-11-27 | 同包五版双UI RL30本机达标，完整平台/原iframe反例/有效token边界保留。 |
| v1.7 | 2026-11-26 | 当前候选升级到冻结alpha.12；双UI安装/生成/类型/生产/浏览器通过，关联SSR证据并保留CLI及平台限制。 |
| v1.6 | 2026-11-24 | 更新 alpha.11 安装、宿主接入和验证入口。 |
| v1.5 | 2026-11-18 | 同alpha.10 templ双UI类型/生产/各8项及各4HTTP、6生成器通过，6基线/9API不变；独立JS/TS生命周期16GET/各21文件保护，templ依赖迟到响应10快照/7类型负例通过；完整平台/资源未验。 |
| v1.4 | 2026-11-16 | 同alpha.9完成冻结安装/基线生成/双UI类型生产及浏览器，6基线不变；历史归档冻结，完整平台和资源仍未验。 |
| v1.3 | 2026-11-15 | 接入同alpha.8归档并保持alpha.7冻结；双UI类型/生产/UI各8项/页面各4次请求及templ依赖Chrome迟到响应通过，6份基线不变，完整平台/资源仍待验。 |
| v1.2 | 2026-11-09 | 升级同一alpha.7归档，双UI类型/生产/UI与四模式HTTP通过；基线不变，8080本轮不可达，平台/完整SDK仍待验。 |
| v1.1 | 2026-11-07 | RuoYi恢复后增加真实source/生成调用，双UI生产与Naive开发代理补验；8080不可达限制解除，认证成功和平台仍待验。 |
| v1.0 | 2026-11-07 | 从本次实质修改起补记；DEV-15在重构分支接入alpha.6同包、自动boot与生成API，双UI验证入口和边界同步。 |

基于 RuoYi-Plus-Soybean 公开上游改造的 Quasar CLI Vite 基座，当前处于 V1 本地实施阶段。保留布局、主题、静态导航、标签页、国际化和基础组件；V1 无登录、权限与业务后端依赖。

RuoYi在2026-11-07曾恢复并完成[真实接口补验](docs/verification/ruoyi-live-20261107.md)；2026-11-09复核连接失败。本轮继续按已采用基线离线生成，不把历史成功外推为当前可达或登录态成功。

当前feat/nds-api-rebuild使用vendor中的同一AE 3.0.0-alpha.13归档，源码起点为dev@56442df；新手接入见[请求AE使用说明](docs/development/request-api-v3.md)，新包结果见[alpha.13双UI验证](docs/verification/request-api-alpha13-20261204.md)。下面较早的Windows/Linux/旧候选结论不代替新包验收。

实际结果与未完成事项见 [执行记录](docs/verification/progress.md)，智能体先读 [AGENTS.md](AGENTS.md)。

阶段范围、已完成内容与剩余交付门禁见 [V1 / V2 范围与实施状态](docs/development/v1-v2-scope-and-status.md)；V1 核心实现及主要本地验收已完成，完整交付/公开发行与 V2 实施仍待推进。

换机继续工作先看 [Mac 接续实施与验收清单](docs/tasks/mac-handoff.md)：包含成果提交/迁移、仓库外候选包恢复、Mac 命令、待办和真实 CI/发行前提。该清单为旧2.0候选的换机记录；当前重构分支已保存alpha.13同归档和SHA，旧候选与换机记录按各自历史范围使用。

第一次接触工程，先看 [新手架构图解](docs/architecture/README.md)：四张交互图串起整体职责、启动顺序、插件接入与 HTTP 内部调用，并提供按需求找源码的导航。

开始写业务前阅读 [本仓库目录与业务编码要求](docs/development/directory-guide.md)：独立说明目录作用、pages/features 分工、类型、组件、状态与请求编码要求；新增一级目录须登记职责并通过治理检查。

2026-10-18 补验：现有 Docker Desktop/WSL2 已完成 Linux 双工程、双 UI、生成器及同包分发验收；Windows 默认临时目录断言已修复，OpenCode 只读根/模块会话已测试。三工具完整情景、真实托管 CI 和公开发布仍未完成，工具最新结果见 [本轮记录](docs/verification/environment-20261018.md)。

## 本地开发

固定 Node 22.22.2、pnpm 10.29.2、Quasar 2.35.0、app-vite 3.10.2；补丁随仓库维护，不能绕过锁文件或手改 node_modules。

补丁的用途、安装注入方式、确认生效与升级处理见 [patches 说明](patches/README.md)。正常 frozen 安装会使用仓库登记的补丁，不需手工打补丁。

```sh
pnpm install --frozen-lockfile
pnpm dev
pnpm typecheck
pnpm build
pnpm preview
```

安装生命周期运行 quasar prepare。原入口 main.ts 已迁为 Quasar router/stores/boot；UnoCSS 从 boot 导入。

默认 UI 为 Naive；两库共用页面和行为契约。可运行：

```sh
pnpm exec node scripts/test-ui.mjs naive dev
pnpm exec node scripts/test-ui.mjs antd build
pnpm exec node scripts/test-ui.mjs antd test
pnpm test:governance
pnpm check:governance
```

浏览器测试默认使用本机 Chrome；可通过 NDS_TEST_CHANNEL 选择已安装的 Chromium 通道。未安装浏览器时需先准备浏览器，不声称自动完成跨浏览器验收。

## 配置与发布状态

.env 仅承载资源 base、路由模式、标题和可选开发代理。public/config.js 承载部署 API 配置；校验失败显示独立错误界面并阻断请求初始化。已接入独立请求 AE，由src/nds-request.config.ts配合AE客户端boot自动初始化，业务静态调用src/api，不发默认业务/认证请求。当前使用alpha.13内部tarball，SDK已具备SSE/WS；templ完整长连接/投影矩阵仍待验证，正式公开须另验供给和完整范围。生产 history 路由托管须配置 index.html fallback；hashed 资源与配置文件缓存策略分别验收。

目标仓库为 natureworkds/nds-web-templ；2026-10-20 已上传 main/dev 并核对远端 SHA。该历史 dev 基线使用 --branch dev；当前本地重构工作在 feat/nds-api-rebuild，按实际远端分支选择，不将历史指令冒充新分支交付。公开节奏仍为先请求 AE、后稳定宿主；Git 上传不代表公开内容/用户/发行门禁完成。

Windows 和本机 Linux 容器的独立请求 tarball、双库与生成器验收已通过；真实托管 CI、三工具完整场景、用户验收和公开/发布门禁尚未完成。继承历史已按 A 方案清理并保留作者和脉络，见 [历史清理记录](docs/verification/history-cleanup.md)；其他公开门禁仍待完成，当前不公开。

## 来源与许可证

继承 [RuoYi-Plus-Soybean](https://github.com/m-xlsea/ruoyi-plus-soybean) 与其上游 Soybean Admin 的公开历史和 MIT 许可证。原作者与贡献者归属保留于 [LICENSE](LICENSE)、Git 历史和 package metadata；新实现与原业务的恢复依据见 docs/verification/upstream.json。

旧 webinit/zy-theme 的替代说明由新仓库维护；原参考目录保持只读。原业务仅从源提交恢复，不把 legacy-v2 归档提交到新公开仓库。

开发入口：[V1 手册](docs/development/v1-handbook.md)、[UI 契约](docs/development/ui-contract.md)、[生成器](docs/development/generator.md)、[CI/公开准备](docs/development/ci-and-release.md)、[执行记录](docs/verification/progress.md)。
