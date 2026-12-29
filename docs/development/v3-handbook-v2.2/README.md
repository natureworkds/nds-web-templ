# NDS v3 使用与开发手册 V2.2

版本 V2.2 · 2026-12-29。面向初学者、使用者、业务与三方插件开发者、框架维护者。

## 阅读与下载

| 文件 | 用途 |
| --- | --- |
| [使用与开发手册（Markdown）](./NDS-v3-使用与开发手册-V2.2.md) | 在线阅读工程场景、架构原理、目录职责、编码约束与实践。 |
| [使用与开发手册（HTML）](./NDS-v3-使用与开发手册-V2.2.html) | 下载到本地浏览器打开，可离线查看交互图。 |
| [架构图解与源码地图（HTML）](./NDS-v3-架构图解与源码地图-V2.2.html) | 下载后打开，16 张可交互结构与时序图，1602 条源码索引。 |
| [完整手册图解与实践源文件（ZIP）](./NDS-v3-V2.2-完整手册图解与实践源文件.zip) | 包含 Markdown/HTML、全部图形源文件、重建脚本、浏览复核与实践材料。 |
| [实践材料（ZIP）](./NDS-v3-V2.2-实践材料.zip) | 真实 SFC 插件、资产列表、GIS 和纯合同练习，并附经过校验的完整未发布 v3 候选。 |
| [目录清单](./directory-tree.txt) · [路径索引](./directory-index.csv) · [图形源码定位](./diagram-source-index.md) | 按模块搜索与追溯代码。 |
| [浏览器验证记录](./browser-verification-v2.2.json) | 两个 HTML 的 16 张图、1602 条路径及移动端实际验证。 |
| [生成器专项阶段验收报告](../../verification/v3-scaffold-stage-delivery-20261229.md) | 已通过项、已知问题、恢复方式及未验收事项。 |

GitHub 的 HTML 文件页一般显示文件源码；下载后用本地浏览器打开即可使用交互功能，不需要外部网络或服务。

## 源码与验收边界

- 手册与图册锁定源码 [56b0e8dd](https://github.com/natureworkds/nds-web-templ/commit/56b0e8ddd5aaedb0ddea69f8ebbb390d179460ff)，原迁移基线 [85252e29](https://github.com/natureworkds/nds-web-templ/commit/85252e29)。1602 条索引指编制时的受控源码文件，不包含本次文档归档新增文件。
- 本次将原交付材料按原字节纳入专项分支 `fix/v3-scaffold-hardening`；材料内“未推送”是 2026-12-29 编制时的历史快照，不等同本次远端分支状态。历史快照内容与摘要保留，最新验收状态以 [当前实施状态](../../tasks/current.md) 为准。
- 生成器 23/27 通过，Linux 与 Windows 原生已验，macOS 原生 Chrome/Safari 与依赖它的最终综合验收待完成。真实 IAM M4-04/G4 暂缓；未执行 registry 发布或托管 CI。源码推送不代表候选正式发行。
- 需要重新构建手册时，解压完整源文件 ZIP，按其 README 指令使用固定源码提交复现，不改业务运行时。
