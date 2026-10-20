# CI 和公开准备

quality.yml 仅配置质量检查，无部署、评论代理或发布动作。固定 Node 22.22.2、pnpm 10.29.2，Ubuntu/Windows 矩阵；检查新提交范围、格式、lint、类型、治理、UI 单测、双库浏览器、构建/性能和双输出生成器。Action 使用已核对官方 tag 的不可变 SHA。

2026-10-20 已上传 GitHub main/dev；本轮未核验 GitHub Actions 实际结果，不能标为通过。YAML/脚本本地检查不等于托管 CI 通过。继承的发布、部署、linter 和 opencode 评论触发工作流已从新工作树移除；源仓库保持不变。

## 未发布候选的 CI 供给

当前宿主依赖是内部 file: tarball。CI 先检查供给模式；候选模式需要仓库变量 NDS_REQUEST_AE_REF（审阅后的 AE 完整提交 SHA），从 AE 仓库独立 checkout/build/pack 到声明路径，之后宿主 frozen 安装。缺少变量则明确失败，不猜 main/latest，不用未验证下载物或源码 link。AE main/dev 已上传；变量、私有仓库跨仓读取权限、重建包与锁文件一致性仍须配置和实际验证，上传不等于候选供给已验收。

AE 公开且 registry 接入通过后，改为精确 registry 依赖/锁文件，再通过完整质量门；此时不需要兄弟仓库候选供给。生成器携带的通用 quality 模板不携带模板仓库的候选 checkout；内部 tarball 模式输出须保留 vendor 包才可安装，不能直接作为公开默认。

## Git 与发布边界

只检查新增非合并提交；config/commit-policy.json 的 inheritedBase 排除公开上游历史。新工程生成时 inheritedBase 为空，检查新工程自己的全部提交。本地 hook 不代替 CI。

main/dev 已按明确目标和授权上传；首次公开节奏仍为先 AE、宿主后续稳定再公开，本轮未执行部署或 npm publish。首版由维护者交互 npm login + 2FA，从 AE 的 ae/ 发布；OIDC 模板保留在 AE docs/development，尚未启用。已有 Windows/本机 Linux 证据按日期保留；最终发布候选仍需对应质量回归、账户/2FA、权属/历史范围、界面验收、工作树/历史/包清单扫描、真实 CI 与 registry 安装验收。

来源：[GitHub workflow 语法](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax)、[npm Trusted Publishers](https://docs.npmjs.com/trusted-publishers/)、本项目 .github/workflows/quality.yml 与独立 AE 发布手册。
