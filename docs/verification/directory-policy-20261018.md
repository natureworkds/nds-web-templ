# 目录说明与业务扩展检查：2026-10-18

目的：新手能从目录职责找到源码，新增业务沿明确扩展点组织；用工程检查阻止未登记的新一级目录。本次没有搬迁既有产品源码，也没有创建示例业务。

## 实施范围

- [目录说明](../development/directory-guide.md) 独立覆盖本仓库的根目录、src、workspace 包、业务域示例、编码要求与文档分区；不依赖仓库外的总览或目录布局。
- pages 保留路由入口职责；features 作为按需创建的业务域扩展点，当前没有预建订单等业务目录。
- config/directory-policy.json 登记根目录、src、packages 的一级目录及职责；scripts/governance/directories.mjs 已接入 check:governance。
- README、架构图解入口、开发手册、AGENTS、治理规范和生成器均已接入目录说明。生成器复制政策、检查器与说明；它不复制目录 overlay 自测文件到业务工程。

目录政策、检查器和测试均保存在本仓库，按本仓库的职责独立维护。调整检查器时运行本仓库的目录测试。

## 实际验证

工作目录为 nds-web-templ，Node 22.22.2。以下命令实际执行通过：

| 检查                                                                                              | 结果                                              |
| ------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| node scripts/check-governance.mjs                                                                 | 通过；已有四处 300 行拆分提示，未改动对应产品文件 |
| node --test tests/governance.test.mjs tests/commit-range.test.mjs tests/directory-policy.test.mjs | 9/9                                               |
| node --test tests/generator.test.mjs tests/directory-overlay.test.mjs                             | 5/5                                               |
| 增强后的 directory-overlay.test.mjs 单独复验                                                      | 1/1；实际复制 overlay，并运行生成工程的治理命令   |

目录测试覆盖正常新增业务域、可选目录不存在、未登记根/src/公共包、无效政策、越界配置路径、空职责与缺失说明。overlay 集成测试先证明生成工程治理通过，再在该临时工程创建 src/services，证明治理返回 1 并指出未登记目录。

最初沙箱运行中，旧提交范围测试无法写临时 Git config，旧生成器测试无法创建 Windows junction；新增目录/overlay 测试已通过。经工具批准在沙箱外重跑后，两组完整测试通过；没有通过修改测试预期或跳过钩子绕过检查。多份日志不算多次独立故障。

## 边界与维护

本次没有重跑业务 UI、协议、完整 frozen 安装、Linux 或托管 CI。机器只检查政策列出的目录层级和职责是否登记，不做深层目录命名、文件业务语义或 import 架构分析。CI 已有对应命令入口，实际托管运行仍需之后验收。

目录和生成器变更后，重新执行治理与相关测试，更新本说明；新业务应在自己的工程重新执行类型、业务场景和构建检查。
