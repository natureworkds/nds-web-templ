# 本地执行记录

2026-12-05：5f40b99/18463d1b已推送；同alpha.13固定origin重复41次UI，40通过/1失败（反转后Naive入口未挂载），1440HTTP/1000WS；WebDriver开关/认证已确认，重启前后POST会话均超时，严格会话对照未验证。旧失败保留，RL30仍未达标，Windows最后。 [固定origin会话复验](request-api-alpha13-safari-sessions-20261205.md)

2026-12-04：e6181d7/01c0e1f9已推送；同alpha.13的Safari隔离11组/21次UI均通过（756HTTP/525WS），12次独立origin；修正夹具缺资源仍200的问题。原Safari根因未确认、反例保留，RL30整项仍未达标，Windows未验。 [Safari隔离复验](request-api-alpha13-safari-isolation-20261204.md)

2026-12-04：同alpha.13本机4版双UI资源压力通过（288HTTP/200WS）；Safari Ant原观测启动失败保留，RL30标未达标，诊断轮不覆盖。Windows及完整平台未验证，留到最后。 [alpha.13本机RL30](request-api-alpha13-rl30-20261204.md) 独立AE矩阵43/1/0，RL30内另保留Windows/完整平台未验，不把失败包装为未测。

2026-12-04：当前候选为 `3.0.0-alpha.13`。同包双UI安装、两源生成、各自类型检查、生产构建和Chrome调用通过；六份基线和九份生成TS不变。[alpha.13同包验证](request-api-alpha13-20261204.md)。alpha.12及以下记录保留各自历史范围，Windows原生与新候选完整平台/资源仍未验证。 首次缓存缺失失败与修复后空安装通过分列，不以普通skipLibCheck类型检查冒充第三方全声明验收。

2026-11-16：[alpha.9同包接入](request-api-alpha9-20261116.md)：冻结安装、两source生成、宿主/API类型、双UI生产/UI各8项/请求各4次、6生成器通过，6基线不变；RuoYi8080拒绝连接，完整资源/平台仍未验。原始失败、历史归档保留，无CI/发布/推送。

## 最新补验：2026-10-18

最新工具结果：用户已明确授权，Codex 根/子目录两个只读会话均完成，OpenCode 规则/记忆/政策情景复核完成；Cursor 输入效果无法确认，未提交模型提示。见 [原生工具记录](./native-tools-20261018.md)。后文审批拒绝为授权前历史，不再作为当前阻塞。

已利用现有 WSL2/Docker Desktop 完成 Linux 容器的双工程安装、类型/治理/构建、双 UI 浏览器、生成器及同一 SHA256 请求包完整生命周期；生成工程性能也通过。Windows 针对性回归通过，但默认临时目录的长短路径断言问题仍有记录。OpenCode 两个只读新会话已实测，Cursor/Codex 全部原生情景与真实托管 CI/公开发行仍未完成。详见 [本轮记录](./environment-20261018.md) 与 [Linux 摘要](./acceptance-linux.json)。以下 10-16 内容为历史快照，不再据此称本机无 Linux/Docker。

同日后续：长短路径断言已修复并在 Windows 默认 TEMP/Linux 各 4/4；本地包预检、候选哈希审计、提交规范通过。Cursor 工程已打开，模型提示未提交；Codex 新会话被自动审批拒绝，待明确私有内容及外部服务授权。三工具全体验收仍未通过。

更新时间：2026-10-16。Windows 本地候选的代码、分发、生成器和 CI 配置已落地；**Linux/托管 CI/工具原生加载/公开发布门未闭合，不称作 V1 整体完成。** 未创建 GitHub 仓库、推送或发布。

## 已完成实现

- 固定 create-quasar 5.0.32 薄封装：官方骨架不安装 → 白名单 overlay/补丁 → 复用验证锁图 → frozen 安装。支持双 UI、base、元数据、可选代理和仓库 URL；内部 tarball 明示/SHA256，默认 registry 版本先查可获取性。
- 写出前拒绝非空目录/源树/链接和不匹配名称版本的候选包。生成工程空白 memory/knowledge/tasks、零历史行数豁免；携带团队规则、项目编辑器设置、手册和质量模板。Git 本地 main/dev/中文首提交，不推送/改全局身份。
- hook 现在实际安装；已有自定义 hook 管理器不覆盖。CI 独立查新提交/PR title，上游历史由明确 base 排除。检查器不是语义抽象/知识质量的自动裁判。
- 两仓库 quality：固定工具、Windows/Linux；宿主类型/lint/治理/双 UI/生成器/性能，AE 类型/协议/真实分发。AE 一次 pack 后双平台下载同 archive/核验SHA256。继承发布/部署/评论代理工作流已从新树移除，OIDC 仅未启用模板。
- app-vite peer ^3.10.2 与固定 compatibleWith 分工；不把整个范围/pnpm11记为已验证。版本来自包manifest；V1不保留PontCore/旧业务生成模板，直接HTTP不依赖Pont，见AE ADR-0002。
- Ant 26个实际 ESM 入口显式预构建；生产版本通知用DOMParser；公共CSS从选中库稳定入口装配，保持Table懒加载。UiProvider/主题转换分库，组件差异包装；真实confirm、输入方法、表格边线和水印有共同测试。
- 记忆、知识与ADR已更新；SDK缺陷、验证驱动错误和文档修正分别记录。六源仓库不回写。

## 实测范围

固定：Node22.22.2、pnpm10.29.2、app-vite3.10.2+Windows补丁、Quasar2.35.0、Vue3.5.34、Pinia3.0.4、router5.0.7、TS6.0.3、Naive2.44.1、Ant4.2.6。浏览器是本机Chrome155.0.8059.84；独立Chromium下载未成功，不声称跨浏览器支持。

- G0：新clone保留上游公开历史；六源tracked SHA256/status/HEAD/remotes最终比对一致。旧Vite安装/类型/构建见[原基线](./baselines.md)；补采登录页截图，没有认证后端/完整旧业务验收承诺。
- 宿主最终typecheck通过；lint 0错误/7条Vue风格警告。治理硬门禁通过，4个300～500行职责提示、零超500迁移基线；提示不等于失败，修改时仍需评估。
- SDK 19项运行时/配置/生命周期回归通过，含真实HTTP/SSE/WS。覆盖query/hash/重复数组键/serializer、FormData、空/错误body、取消隔离/排队、异步scheme/初始化、SSE重连、WS有限重试/心跳。公开types、CLI checkJs/playground类型通过。
- 两仓库各6项治理/真实Git范围测试；生成器4项选项/路径/链接/候选包拒绝测试；颜色/水印2项回归通过。
- 完整tarball在workspace外Windows含空格宿主实际安装，自己的node_modules解析根/core/sse/ws，prepare/typecheck/build；重复invoke、浏览器实际三协议/destroy/HMR、uninvoke留包、remove后选定用户文件摘要/共享依赖与构建通过。驱动显式迁移自己的consumer，不靠uninstall删除用户import。
- 全新Naive根路径、Ant /nds-demo/工程均frozen实际安装、类型/治理/构建和各8项浏览器通过。另一个--no-install metadata/Git工程实测name/product/description/author/proxy/base/repository、main/dev/中文首提交、空白记忆/零基线；没有把它记作实际安装。
- 根/子路径静态服务、异步路由/config.js、同版本安静/新版本通知通过；两库未选UI模块均0。机器/浏览器和原值见[Windows验收摘要](./acceptance-windows.json)。

## 最终性能

- naive（/）：首屏JS gzip 289801 bytes；三次冷启动 12968.6, 9621.6, 10012.5ms，中位 10012.5ms；亮暗/auto最大分组中位 57.0ms，五预设最大中位 58.3ms。
- antd（/nds-demo/）：首屏JS gzip 297483 bytes；三次冷启动 9753.2, 13646.0, 13304.3ms，中位 13304.3ms；亮暗/auto最大分组中位 58.0ms，五预设最大中位 60.8ms。

目标：≤300000 bytes（保守KB=1000）、冷启动三次中位≤15000ms、主题/预设分组中位≤100ms。每次冷启动都清.quasar和node_modules/.q-cache；旧混合冷热数据不用于此门。首屏统计首页可见前实际请求JS；主题计点击到双rAF可见token帧，动画单列，不称所有动画100ms内结束。Ant整库入口曾15.50s超目标，失败保留；深入口优化后重新测试。

## 同一候选与证据

- quasar-app-extension-nds-request-api-2.0.0.tgz，版本2.0.0，SHA256：eb2aca03decfe8ddddc006e6afaa566588c70ef340fa357d363deb51ff0b817d。

- final-generated-apps：两份全新输出安装/类型/治理/构建、各8项浏览器和三次真冷启动；位于工作区.workbuddy/generator-validation-onP9sY/。
- final-preset-performance-naive / final-preset-performance-antd：补齐五预设的生产帧测量，同步复核首屏/子路径/版本通知。
- formatted-shared-archive：上述同一archive的Windows独立宿主完整生命周期；浏览器协议/HMR截图与JSON在AE .workbuddy/verification/。
- delivery-runtime-tests、delivery-public-types、delivery-ae-typecheck、delivery-type-final、named-import-lint-final、delivery-gov-final、delivery-ae-gov-final、final-generator-guards、delivery-primitives-final。后续新增脚本/文档的检查见同目录最新日志。
- generator-metadata-result.json：第三输出的元数据/代理/Git/新索引实测，不含安装。
- 完整原始日志在工作区.workbuddy/nds-execution/logs/；脱敏摘要进docs/verification，原始日志未上传。格式化前旧archive/首次性能报告保留，没有覆盖为同一摘要。
- 最终Ant输出src与当前源逐文件一致（排除构建默认选择文件）；Naive只差未选中Ant的具名导入整理。后续metadata/手册及测量脚本改动另做针对性检查，未伪称重新生成整套。本地Git检查点单列记录，不创建发布tag。

## 待闭合门禁

- G3：Linux同archive/补丁/独立宿主；本机无可用WSL/Linux/Docker。真实GitHub Actions从未运行，YAML检查不等于双平台通过。
- G4：Codex/Cursor/OpenCode原生加载及跨会话工具任务尚未全部实测；共同入口/自动治理/场景回归不代验。
- G5：用户界面/权属、账号/2FA、真实CI、首版人工发布、registry接入和后续OIDC待执行。当前不创建远端、不push、不发布；宿主内部file:必须在公网包验证后改为精确registry并重验。
- 历史清理：2026-10-16 用户选择 A，已完成目标副本清理、全部提交/标签核对和所有本地对象的模式复扫，见 [清理记录](./history-cleanup.md)。原先未扫的大 SVG 已补验；不把有限模式扫描当成全类型秘密不存在的保证。其他公开门禁仍待完成。
- app-vite可选devtools的Vite peer警告、playground的Volar rootDir提示、开发态曾观察的ResizeObserver未宣称根治；Chromium下载TLS/Windows资源不足等平台故障保留原始证据。

统一用户事项见工作区docs/nds-web-templ-quasar-plugin-user-preparation.md（USR-04～08）。名称、main/dev和A节奏已定，不重复索要；代码和常规检查由执行者负责。

## 行数提示的职责评估

palette.ts为同一色阶常量表；1566行颜色名称数据已独立为JSON。中英词条为各自locale资源，按领域扩展时再拆，不为越过300提示机械切文件。tab store当前围绕页签/缓存/刷新这一职责，维持一处状态入口，已用真实tab/cache/refresh测试覆盖；未来引入业务权限前重新评估。这四处均低于500硬线，没有新增历史豁免。

## 本地 Git 检查点

实现提交（A 清理后）：ed8ff968b66340649c3274a6188a3fff419cad9e（dev）；main未合入本候选，未建发布tag。校验树与分支见[检查点元数据](./checkpoints.json)。后续提交仅归档文档/许可证说明，具体HEAD以本地Git为准。

## 2026-10-16：历史 A 清理和文档可读性

原实现提交树保持不变；宿主新标识已同步到 checkpoints.json 和提交检查基线，原来源标识在 upstream.json 单独保留。两仓库及生成器模板已加入 AR-08。复核结果和恢复边界见 [清理记录](./history-cleanup.md)，本次不重新声明浏览器/跨平台或发布通过。
