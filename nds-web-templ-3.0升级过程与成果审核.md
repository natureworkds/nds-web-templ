# nds-web-templ 3.0 升级过程与成果审核

**结论：方向一致，阶段成果部分符合。建议保留现有实现继续整改，退回 M2 的事务验收、M4 的生产闭环验收和 M5 的发布验收。** 已通过的具体测试保留，不能据此宣告所有阶段已完成。

依据为[仓库内指定方案](./nds-web-templ-TDesign与AI原生架构改造方案%20%281%29.md)第 313–316、403–416、464–486 行。分支 feat/v3-rebuild，HEAD 17a4a4f9。下文源码路径均相对于 nds-web-templ。工作区另有未提交的 src/router/index.ts 第 6 行 SSR 判断调整，以及未跟踪的方案和 Starter 还原计划。类型与单测复查使用该工作区。未将 2.x 兼容或 Starter 视觉 1:1 还原列入验收。

## 一、过程与里程碑

git log 显示六次提交次序符合计划。M0 先于 M1 提交，不能从提交顺序推断具体规划何时开始。下表的报告数据来自仓库，独立复测见第二节。

| 阶段与提交 | 结论 | 证据与限制 |
| --- | --- | --- |
| M0 6794b37d | 原型有证据，冲突场景要补测 | [M0 报告第 68–75 行](./docs/verification/v3-m0-hotplug-prototype-20261219.md#L68-L75)记录 33 个宿主文件摘要未变、单例、Worker、样式、流式取消。所谓冲突范围 ^3.4.0 包含 3.5.34，本次 semver.satisfies 返回 true。补测真正不相交范围及预定拒绝或回退行为。 |
| M1 a2fa177e | 基本符合 | SDK 和主仓类型检查通过。首屏、深链接、生产构建见 [M1 报告](./docs/verification/v3-m1-sdk-and-host-20261219.md)。本次未重新构建或运行浏览器。 |
| M2 1351a6c0 | 部分符合，有反例 | 有拓扑、远程加载、冲突检查和安装阶段逆序清理。提交阶段失败会留下半套新路由。三种方式没有使用同一业务样例。 |
| M3 31dabcdb | 结构基本符合，交互证据有限 | tests/m3-layouts.e2e.mjs 第 56–74、81–144 行覆盖布局区域显隐、会话计数、令牌及弹层所在容器和视口。不能据此证明弹层锚点精度、地图拾取坐标或真实 SSE/WS 不断连。src/layouts/admin/AdminShell.vue 第 205–235 行以固定工作台菜单和插件路径构造菜单，尚未由完整路由树派生。 |
| M4 2861f854 | 演示流程可用，生产闭环未达 | 有确认票据、上下文预览、卡片和实例校验。真实对话、认证、外发筛选和并发防重仍需补齐。 |
| M5 17a4a4f9 | 发布条件未满足 | [M5 报告第 23–38、55–61 行](./docs/verification/v3-m5-release-baseline-20261220.md#L23-L61)记录同一入口 100 轮堆净增由 12.23 降至 0.46 MiB，低于设定 4 MiB。Windows 仍待验。未找到 3.0 RL30 联合压力通过记录，装卸测试不能覆盖该项。 |

方案第 414 行要求共享 Chat，实际 [ADR-0003 第 20–23 行](./docs/decisions/ADR-0003-v3-m0-remote-plugin-runtime.md#L20-L23)明确改为宿主独占懒加载，与 build/plugins/federation.ts 第 5–12 行一致。建议接受此变更并更新方案，要求插件通过宿主使用聊天能力。M0 原型的传输结果仍需在正式入口复验。

## 二、本次独立复测与整改条件

环境为 Node 22.22.2、仓库已安装依赖。运行 tsc -p packages/plugin-sdk/tsconfig.json --noEmit 和 vue-tsc --noEmit --skipLibCheck 均退出 0。node --import tsx --test tests/unit/*.test.ts 共 13 项，13 通过，0 跳过。以下为额外内存测试和空目录生成测试，不计入 13 项。

### P0 · 事务提交失败后旧实例与路由不一致

用 Vue Router 内存路由和 createPluginHost 安装 c@1.0.0，注册 c.old。升级到 1.1.0，依次注册 c.one 和路径为 `:broken(` 的无效路由。第二条报 Unfinished custom RegExp。实际活动版本仍为 1.0.0，路由列表只剩 c.one。旧路由丢失，新路由残留。

[plugin-host.ts 第 169–199 行](./packages/platform-runtime/src/plugins/plugin-host.ts)只捕获 install 失败，随后先移除旧路由再逐个添加新路由。建议将提交阶段纳入可撤销范围，逐项保存撤销句柄。回归要求失败前后旧页面、动作、槽位、样式一致，候选实例无残留。再测旧实例 deactivate 抛错，避免已切换成功却按失败清理新样式。

### P0 · 远程准入及版本兼容未落实

安装 a@1.0.0，再安装声明 requires.a 为 ^9.0.0 的 b，实测 b 仍激活。[dependency-graph.ts 第 17–55 行](./packages/platform-runtime/src/plugins/dependency-graph.ts)只比较 ID。[plugin-host.ts 第 255–279 行](./packages/platform-runtime/src/plugins/plugin-host.ts)先加载模块与 CSS，之后才进入能力预检。未见 sdkRange 判定或导出 id/version 与清单的比对。[remote-loader.ts 第 12–24、34–48 行](./packages/platform-runtime/src/plugins/remote-loader.ts)在来源列表为空时不限制来源，摘要检查请求与模块加载分开。默认 public/config.js 第 15 行已配置同源，不能将空配置分支当成默认部署。

先校验来源、清单、SDK、依赖版本、能力，再加载模块。明确已校验内容和实际执行资源的一致性保障。验收要求不兼容时不执行远程入口，无样式残留。可选依赖不满足时给出降级状态。

### P0 · 应用即插件缺少同一入口的实证

[src/plugins/registry.ts 第 1–9 行](./src/plugins/registry.ts#L1-L9)静态安装 demo-map 与 demo-dispatch。[src/plugin-export.ts 第 8–56 行](./src/plugin-export.ts#L8-L56)另写 RemoteBundleView 和 ping。能加载远程包不能证明同一业务在三种模式下行为一致。让同一个地图插件分别独立启动、静态装入 C、远程装入 C，用相同用例核对路由、权限、请求源、动作及结果。

### P0 · AI 与请求运行时尚未连通

- [engine.ts 第 15–57 行](./src/ai/engine.ts#L15-L57)导入聊天包就标记 ready，传输适配器直接 fetch 并自行解析流。检索 src 仅找到 createChatTransportAdapter 定义。[CopilotDrawer.vue 第 82–124 行](./src/ai/components/CopilotDrawer.vue#L82-L124)通过按钮生成固定卡片，以 demo-user 发起和确认动作。应使用真实会话或可控模拟服务完成发包、流式返回、工具调用、取消、异常降级全链路验收。
- [boot/plugins.ts 第 7–23 行](./src/boot/plugins.ts#L7-L23)另建 fetch 客户端，手工读取令牌。src/nds-request.config.ts 第 33–43 行只提供令牌快照。需验证插件与 AI 走 AE 受管客户端，同域并发刷新、匿名和独立域隔离。
- src/plugins/host/plugin-host.ts 第 62 行仅注入实例检查。src/ai/action-dispatcher.ts 第 99–105 行缺权限提供者时权限集为空。应由宿主注入用户和授权，测试确认期间切换身份。src/ai/context-hub.ts 第 46–55、84–105 行遍历所有提供者，缺省白名单返回原字段后再脱敏。抽屉仅传超时参数。模型端实际收到的字段尚未验证，不能据此认定已发生泄漏。

### P0 · 同一调用并发执行两次

注册 idempotent 为 true 的本地只读动作，处理器计数并等待 10ms。并发两次 dispatch，输入均为 hello，callId 均为 same。实测返回两次 hello，处理器计数 2。[action-dispatcher.ts 第 122–151 行](./packages/platform-runtime/src/ai/action-dispatcher.ts)在等待处理器结束后才缓存结果。建议按身份、动作、实例和调用标识管理在途请求，拒绝同键不同参数。另验服务端断流重放只产生一次业务结果。未通过前维持方案第 314 行的 AI 写入限制。此测试没有操作真实业务数据。

### 发布阻断 · 应用脚手架与 CI

- 在空目录执行应用生成器，实际只有 package.json、.env、public/config.js、README.md。[app-scaffold.mjs 第 16–78 行](./tools/create/app-scaffold.mjs#L16-L78)声明的插件构建配置和清单脚本未生成，亦缺应用入口。[单测第 39–55 行](./tests/unit/m5-scaffold.test.ts#L39-L55)只检查路径和说明。插件生成器另有输出，未验证独立安装构建。两种生成物都要从空目录安装、构建、启动、装入宿主。
- [quality.yml 第 58–68 行](./.github/workflows/quality.yml#L58-L68)引用 [package.json 第 47–75 行](./package.json#L47-L75)没有的七条命令，包括双 UI 测试、双构建、两条生成器命令与 test:ui-primitives。工作流未调用 3.0 的 20 轮装卸命令。先修复 CI 再取得平台日志。此项为命令清单静态比对，未运行远端工作流。
## 三、建议放行次序

1. 先把本次三个运行反例固化为回归测试，修复事务、版本准入及并发去重。同步修正 CI 与脚手架。
2. 使用同一地图业务跑三种交付方式，接通 AE 与真实会话身份，补齐模拟模型端断言，复测 M2 和 M4。
3. 用同一提交的生产产物补测 M3 真实连接、M5 Windows、RL30 和装卸压力。保留每一项的版本、命令、阈值和机器结果。

可并行开展不改变宿主契约的视觉设计。两条推进路径中，若准备发版，优先上述整改；若只需演示，可将现有成果标记为开发预览，限制为模拟数据和只读动作，不对外承诺生产闭环。
