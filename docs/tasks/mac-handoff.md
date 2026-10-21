# Mac 接续实施与验收清单

更新：2026-10-21。用途：把本机成果通过 GitHub 迁到 Mac 后，按本页恢复工程、继续 V1 收口和规划 V2。前提：两个仓库最终成果已提交并上传获授权的远端、Mac 已准备固定工具链。2026-10-21 已在 Node 22.22.2 / pnpm 10.29.2 验证当前候选；已取得原 Windows/Linux tarball 并完成 SHA 对照，但原包缺少当前宿主生成代码依赖的 API。结果见 [macOS 记录](../verification/macos-20261020.md) 与 [当前任务](./current.md)。

## 版本修订记录

| 版本 | 日期       | 修订内容                                                       |
| ---- | ---------- | -------------------------------------------------------------- |
| v1.2 | 2026-10-21 | 记录原 Windows 包 SHA 复验失败原因，并区分当前候选集成结果。   |
| v1.1 | 2026-10-21 | 记录 Node 22 本机复验结果，并明确原候选包同 SHA 复验仍待完成。 |
| v1.0 | 2026-10-20 | 建立 Mac 接续实施与验收清单。                                  |

先读根 AGENTS.md、README、memory/knowledge 索引及 [当前任务](./current.md)，再读 [V1/V2 范围](../development/v1-v2-scope-and-status.md)。现状是 V1 核心实现及 Windows/Linux 主要本地验收完成，完整交付/发行未闭合，V2 未实施。本文记录接续工作，不替代验收证据。

## 1. 离开 Windows 前：必须带走什么

2026-10-20 进展：成果已分批提交并上传明确 GitHub 目标的 main/dev，两端 SHA 核对一致；提交/上传部分已完成，以下清单保留供后续增量复核。Mac 检查、额外资料传输与可见性/公开发行审查仍分别执行。远端及首次上传检查点见 [当前任务](./current.md)。

- [ ] **H-01 成果入库**：复核 git status --short，把需要迁移的代码、文档、补丁、目录政策、测试和 Linux 摘要等修改/未跟踪文件纳入提交。当前工作分支为 dev；创建 GitHub 空仓库本身不会上传这些文件，提交过的文件也要 push 后 Mac 才能取得。main 不能假定已包含 dev 成果。
- [ ] **H-02 远端与历史**：用户建好仓库后核对实际 URL、可见性和上传范围；完成对应审查与授权后再上传需要的 main/dev。保留现有清理后的历史，不用重新初始化或强制覆盖，不把旧未清理的上游历史合回来。远端若已初始化 README 等内容，先比较历史再处理。
- [ ] **H-03 候选包迁移**：带走下节的 tgz 或私有迁移 zip，核对 SHA256。它不在两个仓库的 Git 内容中，也尚未发布 npm。
- [ ] **H-04 后续恢复资料**：为 V2 另行保留只读源代码与提交历史，或确认来源提交仍可获取，参见 docs/verification/upstream.json。六个参考源仓库及其私有备份不并入本目标仓库；敏感日志/备份单独审查、私下保存。仅有本仓库不能保证所有旧业务资料可恢复。
- [ ] **H-05 迁移标识**：上传后记录两个远端 URL、dev 完整提交 SHA、所需分支/tag，以及候选包校验值；Mac 克隆后逐一比对。不要把访问令牌或个人配置写进交接文档。

## 2. 克隆之外还要恢复的文件

根 package.json 和 pnpm-lock.yaml 目前共同引用 AE dev 工作区新打包的候选文件：

```text
../nds-request-api-ae/.workbuddy/ci-artifacts/quasar-app-extension-nds-request-api-2.0.0.tgz
```

当前锁定内容 SHA256 为 `15dc8cca287873ae4ecbe17062b736b5015e34a6f76f0d0f458bca0329d8efc1`。Windows 迁移包中的原候选大小 17934 bytes，SHA256 为：

```text
eb2aca03decfe8ddddc006e6afaa566588c70ef340fa357d363deb51ff0b817d
```

本机额外迁移副本在 F:/frameupdate/.workbuddy/nds-execution/mac-handoff-20261020/，其中 migration-artifacts.zip 只装候选 tgz 和 SHA256SUMS。该目录是私下传输资料，不随 Git 克隆取得。

Mac 建议采用以下相对布局，顶层名字可以自选：

```text
nds-work/
├─ nds-web-templ/          克隆 dev
├─ nds-request-api-ae/     克隆 dev，用于后续请求包开发
└─ .workbuddy/nds-execution/artifacts/acceptance-formatted/
   ├─ quasar-app-extension-nds-request-api-2.0.0.tgz
   └─ SHA256SUMS
```

将 zip 解压到最后一个目录，在该目录执行 `shasum -a 256 -c SHA256SUMS`，预期原候选文件显示 `OK`。该目录用于保存原包验收证据；运行 `pnpm test:generator:integration <原包路径>` 时，生成器会把显式传入的包复制到隔离工程中。原包 SHA `eb2aca03…0b817d` 不具备当前生成代码所需的 `generated` 和 `AuthProvider` API，因此当前 Templ 集成应使用锁文件指向的 AE dev 候选；不要把原包覆盖到 `../nds-request-api-ae/.workbuddy/ci-artifacts/`，否则会改变已锁定依赖内容。重新 pack 的同版本包若字节不同，也必须按新 SHA 记录并审查依赖/锁文件及受影响证据。

Mac 重新安装 node_modules，不复制 Windows 的 node_modules、.quasar、dist 或工具可执行文件。保留 pnpm-lock.yaml、patches 和 workspace 配置；Mac 上同样保留已登记补丁，它关系到工程继续支持 Windows。

## 3. Mac 上的操作顺序

进入本仓克隆目录后，提交前先执行以下本地配置；GitHub 克隆不会携带 Windows 的 .git/config。用户已指定本仓署名，生成的新业务工程可采用其自己的身份，不修改全局配置：

```sh
git config --local user.name natureworkds
git config --local user.email natureworkds@gmail.com
git var GIT_AUTHOR_IDENT
```

预期显示 natureworkds <natureworkds@gmail.com>。2026-10-20 历史署名更正已改变实施提交 SHA，旧记录按 [映射](../verification/author-attribution-20261020.md) 查找，不要把改写前 dev 合回新分支。

前提：本机可用 Node 22.22.2、pnpm 10.29.2、Git 和本机 Chrome，联网可访问依赖源。先核对 node --version、pnpm --version、uname -m，记录 macOS 版本和 arm64/x86_64；本页不假设工具已安装，不使用 latest 升级代替恢复。浏览器任务串行运行，9527、9530、9531 不被其他服务占用。

在 nds-web-templ 根目录依次执行；任何一步失败先保存完整日志及退出码，定位后再继续依赖它的步骤：

```sh
pnpm install --frozen-lockfile
pnpm fmt:check
pnpm typecheck
pnpm lint
pnpm check:governance
pnpm test:governance
pnpm test:ui-primitives
pnpm test:generator
pnpm test:ui:naive
pnpm test:ui:antd
pnpm build:naive
pnpm build:antd
pnpm test:generator:integration ../.workbuddy/nds-execution/artifacts/acceptance-formatted/quasar-app-extension-nds-request-api-2.0.0.tgz
```

预期：安装应用锁文件和补丁，各脚本退出码 0；双 UI 各 8 项浏览器契约通过；生成器实测 Naive 根路径及 Ant 子路径工程。首次 Mac 运行还要检查默认临时目录、含空格路径、大小写敏感路径、原生依赖及子进程清理。pnpm fmt:check 若报已有格式问题要据实处理，不直接记为迁移通过。

然后 pnpm dev，向用户展示默认界面；自动化结束后按需关闭开发服务。用户验收不能仅以打开首页代替主题/菜单/标签/语言等完整检查。

## 4. 待实施与待验证：执行台账

| 编号 | 优先级/性质    | 要做什么                                                                                             | 完成依据/依赖                                                                                                                                   |
| ---- | -------------- | ---------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| T-01 | P0 迁移验证    | Node 22.22.2 下本机检查和当前候选生成器链路已完成；原 Windows 包 SHA 已核对，但与当前宿主 API 不兼容 | 原包 `eb2aca03…0b817d` 的集成类型检查失败；当前候选 `15dc8cca…9d8efc1` 的双 UI 完整集成通过。AE 与宿主需协调同一候选 SHA 后再评估可交付迁移状态 |
| T-02 | P0 功能验收    | 用户确认 Naive/Ant 的布局、菜单、标签、主题预设、亮暗和语言                                          | 保存确认范围及问题清单，不宣称全部原 RuoYi 业务等价                                                                                             |
| T-03 | P1 治理验证    | Codex/Cursor/OpenCode 完整治理情景：实际小任务、修改、提交约束、第三次抽象/错误升级、跨会话知识检索  | 现有根/子目录基础只读结果可引用，Mac 工具安装/版本和实际结果另记；Cursor 自动化旧限制不假定已修复                                               |
| T-04 | P1 CI 接入     | 用户建仓后审查并启用真实 quality 流程、提交范围和候选供给                                            | 见下节；取得实际 Actions run URL/提交/平台/产物结果                                                                                             |
| T-05 | P1 交付收口    | 收敛工作树，确认最终版本、main/dev 合入、tag、更新日志、兼容与已知问题                               | 审查最终候选；main/tag 不提前代表验收完成                                                                                                       |
| T-06 | 发行门         | 权属/许可证/公开资料和历史复核；先请求 AE 首发，再验证 registry 供给并切换宿主/生成器                | 用户完成账号/2FA和必要公开授权；真实全新安装/构建/双 UI/生成器证据                                                                              |
| T-07 | 后续发行验证   | OIDC 配置后的真实发版/provenance 结果                                                                | 归请求包发行，不把仅配置模板标为通过                                                                                                            |
| T-08 | V2 准备/未实施 | 冻结认证/权限与后端契约，确定恢复业务、测试角色/数据、SSO/免登及 Pont 是否需要                       | 参照范围文档；先认证和代表性业务纵向联调，再分批恢复                                                                                            |
| T-09 | 可选/未立项    | nds-docs、工具链升级、SSR、Pont 新生成支持                                                           | 单独决定范围与验收，不混入迁移成功条件                                                                                                          |

## 5. GitHub 建仓后的特殊检查

- 宿主 quality 当前在内部候选模式下需要仓库变量 NDS_REQUEST_AE_REF，值是已审阅请求仓库的完整提交 SHA。流程会从请求仓库 checkout/build/pack 后安装宿主，详见 [CI 手册](../development/ci-and-release.md)。先检查真实仓库 URL、权限及生成包与锁文件的内容一致性，缺条件就记录阻塞。
- 当前流程按既定公开 AE 供给设计；若先用私有仓库迁移，跨仓读取权限须另行配置/验证，不能假定默认 GITHUB_TOKEN 能读取另一私有仓库，也不能把凭据写进项目。必要时单独调整并审查 CI 供给方式。
- quality 现有矩阵是 Windows/Linux，未声明 macOS CI；Mac 本地通过不会自动增加托管 macOS 支持。公开 registry 未准备好之前，不直接删 file 依赖改成同名 2.0.0。

## 6. 如何持久化新结果

在 docs/verification 新建带实际日期的 macOS 记录，记录机器架构、工具/浏览器版本、两仓库提交、候选 SHA256、是否有未提交修改、逐项命令/退出码、日志位置、失败和修复、未验证项。将脱敏摘要纳入 Git，完整日志保存在私下迁移资料或受控 artifact 中；不得引用 Mac 上不存在的 Windows 原始日志作为本次执行证据。

完成一项就在本台账勾选对应 H 项或更新 T 项状态/证据链接，再更新 current.md；受环境阻塞写明原因和下一步，不以阅读文档或历史结果替代本次执行。Windows/Linux 已有记录保留日期，Mac 结果单列。

本轮实际检查：两仓库交接文档/导航的格式及治理检查，候选包复制前后 SHA256 和 zip 解包校验。Mac、GitHub、npm 和真实后端未执行。后续范围/候选/工作流变化时更新本页。
