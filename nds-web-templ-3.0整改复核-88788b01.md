# nds-web-templ 3.0 整改复核

**结论：原三个反例已修复，根工程通过本轮验证，正式发布仍有阻断项。** 本报告对照[原审核报告](./nds-web-templ-3.0升级过程与成果审核.md)，仅覆盖 3.0。feat/v3-rebuild 从 db483420 快进至 88788b01，最新提交仅新增 Windows 验证记录及索引。整改代码位于 db483420，原审核基点为 17a4a4f9。

## 本机独立验收

使用 macOS、Node 22.22.2、pnpm 10.29.2 和已安装依赖。未重新执行干净安装。

| 项目 | 实测结果 |
| --- | --- |
| SDK、宿主类型检查及治理 | 均通过，治理报告有两条拆分提示 |
| 单测 | 16/16 通过，0 跳过。另以临时内存测试复查下述反例 |
| pnpm build、pnpm build:plugin | 均成功。插件 NDS_PLUGIN_BASE 设为 http://127.0.0.1:19541/ |
| M1–M4 Chrome 端到端 | 均通过，页面错误为零。六布局、两种分辨率和两种大屏模式下的 Select/Dialog 检查通过 |
| M5 单插件装卸 | 预热 10 轮，实跑 100 轮，堆 6.81 → 7.31 MiB，净增 0.50 MiB，低于 4 MiB 阈值。活动插件、残留样式和远程动作均归零 |
| Windows | 仓库[原生报告第 30–44 行](./docs/verification/v3-windows-validation-20261220.md#L30-L44)记录根工程通过，100 轮净增 0.71 MiB。未在本机复跑 Windows |

## 原审核发现逐项处理

1. **路由回滚原反例通过，事务仍未完整。** 升级 c@1.0.0 到 1.1.0 时第二条路由使用无效路径 `:broken(`，复测仅保留 c.old。新增故障注入见下节。[插件提交阶段第 196–245 行](./packages/platform-runtime/src/plugins/plugin-host.ts)。
2. **版本准入原反例通过。** a@1.0.0 已激活，要求 a@^9.0.0 的 b 被拒绝。清单来源、SDK、能力及依赖检查已提前到远程加载前。[清单加载第 312–325 行](./packages/platform-runtime/src/plugins/plugin-host.ts)、[远程准入第 24–53 行](./packages/platform-runtime/src/plugins/remote-loader.ts)。[整改记录第 49 行](./docs/verification/v3-review-remediation-20261220.md#L49)还记载 M0 已换用不相交范围，本轮未单独复跑 M0。
3. **业务入口统一，三模式证据仍有缺口。** [导出入口第 1–6 行](./src/plugin-export.ts#L1-L6)与静态注册共用 demoMapPlugin。M2 实测 40 个宿主文件摘要不变，静态与远程行为一致。 [测试第 132–159 行](./tests/m2-plugin.e2e.mjs#L132-L159)将独立应用和静态组装合为同一页面，另需独立构建 A 后与 C 静态安装 A 分开验收。
4. **并发去重原反例通过。** 相同用户、动作、输入及 callId 同时调度两次，处理器只执行一次。同步失败后重试仍有问题。服务端业务重放未验。
5. **AI 和请求部分通过。** [插件客户端第 13–47 行](./src/boot/plugins.ts#L13-L47)已使用 AE 及会话回调。M4 模拟服务端确认脱敏、取消、500 降级、确认中切换用户拒绝、历史卡片失效。 [AI 适配器第 23–65 行](./src/ai/engine.ts#L23-L65)仍直接 fetch 和解析流，[会话第 4–10 行](./src/stores/auth.ts#L4-L10)默认演示身份及权限。按方案第 313–314 行，仍需 AE 传输、真实身份与刷新、后端重放验证。通过前维持生产 AI 写入限制。
6. **脚手架未通过。** 本机重新生成应用，生成器报告复制 14 个文件，仍缺 build/config/proxy.ts、src/boot/plugins.ts、src/router/index.ts 及地图业务入口。插件生成包无 devDependencies。[Windows 空目录实测第 76–87 行](./docs/verification/v3-windows-validation-20261220.md#L76-L87)记录两类工程均未独立构建通过。要求在仓库外生成、安装、构建、预览并装入宿主，全程不借用仓库依赖。
7. **CI 命令已修正。** 比对 [quality.yml](./.github/workflows/quality.yml) 与 package.json，原七条失效命令已移除，已配置 20 轮压测。托管 CI、Edge 与 3.0 HTTP/SSE/WS 联合 RL30 尚无本轮通过证据，见[Windows 报告第 240–245 行](./docs/verification/v3-windows-validation-20261220.md#L240-L245)。

## 新增反例与复验条件

**优先修复插件升级后段回滚。** 用内存路由创建宿主，激活 a@1.0.0，提供 a.read。升级 1.1.0 时保留同名动作，让候选上下文提供者读取 id 时抛错，模拟动作注册后提交失败。实测活动版本回到 1.0.0，但 hasAction('a.read') 为 false。原因见[注册表覆盖第 82–87 行](./packages/platform-runtime/src/ai/action-dispatcher.ts)与[撤销逻辑第 226–245 行](./packages/platform-runtime/src/plugins/plugin-host.ts)。应暂存候选注册项或逐项恢复被覆盖记录。复验要求旧动作仍可执行，新动作无残留，同时核对卡片、上下文及所有权表。

**明确同步异常后的重试策略。** 注册幂等只读动作，处理器第一次同步抛错，第二次可成功。顺序两次调用使用相同 callId，实测均返回第一次异常，执行计数仍为 1。[调度器第 172–215 行](./packages/platform-runtime/src/ai/action-dispatcher.ts)在同步异常时先执行 finally 删除，再将失败 Promise 放入在途表。让处理器在在途记录写入之后启动。验收同步抛错与异步拒绝策略一致，结束后无在途残留，正常并发继续只执行一次。

建议先补两条回归用例和脚手架空目录构建，再补生产 AI 边界、独立应用交付与发布门禁。原报告和源码保持不变。
