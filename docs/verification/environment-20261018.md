# 2026-10-18 本地环境与补充验收

这份记录说明现有电脑能执行哪些迁移测试，以及哪些事项仍未完成。无需另装 Linux 测试机：本次已使用现有 Docker Desktop 和 WSL2 完成 Linux 容器验收。测试不等于公开发布许可。

## 最新：明确授权后的原生工具结果

用户已批准下述范围与目的地，原“待授权”仅为历史记录。Codex 根目录和 AE 子目录两个独立只读会话均完成，OpenCode 新增规则编号/错误计数/证据情景复核也完成。Cursor 本地工程已打开，但输入动作未能确认修改编辑器值，未发送项目提示；这仍是自动化交互限制。详见 [原生工具记录](native-tools-20261018.md)。现阶段不再因相同外发内容与目的地重复索要授权，三工具整体验收仍未通过。

## 同日后续补验：生成器断言已修复

本节覆盖下文较早的“默认临时目录尚未修复”和“Cursor 工程无法打开”状态，原失败记录保留用于追溯。

- tests/generator.test.mjs 的预期输出改为基于 realpath(owned) 的规范路径，修复 Windows 8.3 短路径与长路径比较差异；未修改生产生成器的路径/链接拒绝逻辑。默认 TEMP/TMP 未改动时 Windows 4/4 通过，Linux 固定 Node 容器只读挂载后同样 4/4 通过。Windows 日志为 windows-generator-default-temp-fixed.log；Linux 命令为 docker run --rm（只读挂载宿主到 /source，工作目录 /source）node:22.22.2-bookworm-slim node --test tests/generator.test.mjs，实际退出码 0。
- 修改文件的 oxfmt 格式和 ESLint 检查通过；两仓库新增提交范围检查分别通过 3、4 个非合并提交。请求包 --worktree 元数据预检及现有 CI 候选包 SHA256/包入口审计通过。这些均为本地只读预检，不代表正式 tag、main 合入或真实 CI/发行通过。
- 全仓格式检查发现上一轮生成的 Linux JSON 和宿主验收 Markdown 未规范化；仅格式化这些文件，再检查。最终格式/治理结果记录在 continuation-local-results.json。
- Cursor 3.24.18 通过已有 CLI 的 --new-window --classic 直接打开 nds-web-templ，Computer Use 可访问树明确显示工程、资源管理器和 New Agent 输入区；已绕过此前的文件夹控件问题。截图捕获与可访问树内容不一致，截图不作为通过证据。本次没有输入或提交项目提示，不能宣称原生规则已加载。
- Codex CLI 实测 0.163.0-alpha.10.2，--help 支持 read-only 和 ephemeral。新只读会话尚未启动即被自动审批拒绝：选定私有项目文件及规则会被发送到外部 Codex 服务，缺少对具体内容和目的地的明确授权。未重试被拒绝的动作，也没有改用 Cursor/OpenCode 发送同样内容绕过。剩余本地检查照常完成。

待明确授权的具体范围：仅将两个目标工程适用的 AGENTS.md、README.md、memory/knowledge 索引、当前任务和一个相关详细记忆条目，交给现有 Codex/Cursor/OpenCode 模型服务执行只读规则加载与跨会话检索验证；不包含凭据、环境文件、个人配置或业务源码，不允许编辑、安装、发布或委派任务。授权尚未取得，不会自动执行。Codex 参数依据为已读取的 [OpenAI 非交互模式文档](https://learn.chatgpt.com/docs/non-interactive-mode) 与本机实际 --help，文档说明不代替本项目验证。

## 环境与执行范围

- 用户确认通过 Scoop 安装软件；本机 Scoop 清单包含 Node 22.23.3。当前 PATH 的 pnpm 为 11.25.0，均不冒充原验收组合。
- Windows 测试实际使用工作区保留的 Node 22.22.2，直接执行已安装的测试入口；原 pnpm shim 引用旧用户路径，本次未复用或改动它。项目内另有 pnpm 10.29.2。
- WSL2 已开启，检查时仅注册 docker-desktop，初始为停止。获准启动 Docker Desktop 后，引擎 29.8.2 实际可用。
- Linux 使用 node:22.22.2-bookworm-slim 一次性容器，安装 pnpm 10.29.2、Git 和 Chromium 156.0.8078.4。源码只读挂载后复制进容器，不复用 Windows node_modules，不改动旧源仓库。
- 测试源码来自宿主 a74b0d8d、请求扩展 0dfd442；容器副本不带 .git 历史。提交范围单测自行建立临时仓库，本轮未重新审计继承历史。
- 原始日志：工作区 .workbuddy/nds-execution/environment-20261018/；结构化结果见 [Linux 摘要](acceptance-linux.json) 和 [工具验证](tool-loading.json)。

## 实际通过

Linux 共 22 个执行步骤退出码均为 0，包括环境依赖准备和以下检查：

| 检查                                   | 结果                                                                                                                      |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| 请求扩展 frozen 安装、类型、构建、治理 | 通过；运行时 19 项、治理/提交范围 6 项通过                                                                                |
| 宿主 frozen 安装、类型、lint、治理     | 通过；治理/提交范围 6 项、生成器 4 项、UI 原语 2 项通过                                                                   |
| 双 UI 构建与浏览器                     | Naive、Ant 构建通过；各 8 项浏览器测试通过                                                                                |
| 全新生成工程                           | Naive 根路径、Ant /nds-demo/，各自安装、类型、治理、构建、8 项浏览器与性能检查通过                                        |
| 同一请求包真实生命周期                 | 含空格独立宿主安装、类型/exports、重复 invoke、HTTP/SSE/WS、销毁/HMR、uninvoke 留包、remove 后用户文件/依赖保留和构建通过 |

候选包 SHA256（文件内容校验值）为 eb2aca03decfe8ddddc006e6afaa566588c70ef340fa357d363deb51ff0b817d，与 2026-10-16 Windows 验收包一致。

全新工程性能：Naive 三次冷启动中位 3160.28ms、首屏 JS gzip 289789 bytes；Ant 中位 3479.89ms、297489 bytes。主题/五预设分组中位数均低于 100ms，实际原值保留于 Linux 摘要。结果只代表本机容器与该固定组合。

Windows 本次通过：双 UI 构建、类型、两仓库治理检查和各 6 项治理回归、19 项请求运行时、2 项 UI 原语、双 UI 各 8 项浏览器回归。Windows 完整包生命周期沿用 10-16 证据，本次未重跑。

## 失败、处理及仍有限制的项目

1. 沙箱内 WSL 访问拒绝、OpenCode 无法写用户日志、Git 临时配置和目录链接受限、回环网络不通。获准沙箱外执行后，相应环境检查、治理与协议测试通过；不能据初次失败认定软件未安装或产品协议失败。
2. Windows 生成器默认临时目录测试为 3/4：实际规范路径为 Administrator，断言预期为 ADMINI~1。仅将本次进程的 TEMP/TMP 设到工作区后 4/4 通过；默认目录的测试断言兼容问题仍未修复，未修改产品源码或测试来隐藏失败。日志：unrestricted/host-generator-tests.log、windows-generator-canonical-temp.log。
3. 首轮沙箱浏览器进程占用 9527，导致沙箱外重试超时；核对命令行后仅结束本轮进程树，串行重跑两库各 8/8。当前 unrestricted/ 日志保存最终重跑，首轮沙箱日志和本记录保留故障信息。
4. Cursor 3.24.18 已读取版本并通过 Computer Use 启动实际界面；cursor agent --help 返回 IDE 帮助。打开本地目录时，Computer Use 返回 element 233 is not available in cached app state for Cursor.exe，无法可靠定位选择控件。本轮没有提交 Cursor 项目智能体提示，规则加载/跨会话验收未完成。安装存在与功能验收分开记录。
5. OpenCode 桌面版内置 CLI 2.0.28 不在 PATH，但使用完整路径可运行。宿主根目录、AE 子目录各完成一个新会话只读任务，实际 read 事件验证入口/索引读取，第二会话读取详细 MEM-0003，并正确指出三次独立事件、根因未知。自动注入来自模型自述，尚无内部指令跟踪；回答存在不准确的 AR 编号，不将叙述逐字当作事实。编辑任务、完整情景矩阵和三工具整体验收仍待完成。
6. 当前 Codex 会话已读取项目入口与索引；本轮没有另开 Codex 根/模块原生会话，不据此闭合三工具门禁。
7. GitHub 托管 Actions、npm registry 安装、首次 npm 发布和 OIDC 发布未执行：仍受既有远端/推送/公开授权与账户准备边界约束。未创建远端、推送、发布、改全局设置或安装新 Windows 系统组件。

容器运行结束后已自动移除。命令日志、退出码、性能 JSON 和分发结果已写回本机；容器内截图、trace 和生成工程为临时文件，未归档，不声称可以从旧容器打开它们。Docker Desktop 保持运行。

## 如何复核

工作目录为 F:/frameupdate。Linux 执行脚本是 .workbuddy/nds-execution/environment-20261018/linux-test.sh；Windows 为 .workbuddy/nds-execution/test-environment-20261018.ps1。前者需要 Docker 引擎与公网依赖源，后者需要工作区固定 Node 和已有 node_modules。先查看脚本及对应日志，再按同一参数执行；浏览器任务须串行并确认 9527 空闲。预期结果见 acceptance-linux.json 的 steps，每项退出码应为 0。不要直接运行历史目录中的其他迁移/清理脚本。

下一阶段：修复或明确 Windows 默认临时目录断言限制、补齐 Cursor/Codex 原生情景；用户界面/权属与真实 CI、公开发行仍为独立门禁。Linux 测试条件已落实，不再要求用户提供另一台 Linux 机器。
