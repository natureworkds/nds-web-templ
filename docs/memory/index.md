# 项目记忆

2026-12-25：MEM-0035 [顶部菜单图标](../tasks/v3-top-menu-icons-20261225.md)。缺失的是图标插槽而非主题色；几何回归须明确开启混合菜单分割。

2026-12-25：MEM-0031–0034 [主题用户反馈累计整改与恢复](../tasks/v3-theme-feedback-recovery-20261225.md)。记录调色弹层过渡、底部草稿样式、SVG 固有尺寸及云端未推送工作区重启丢失，恢复必须重新验证。

2026-12-24：MEM-0026–0030 官方主题全量整改复验，保留字号阶梯受控 Slider 反馈、弹层遮挡、并行生成组件声明类型竞争、云端 tsx IPC 及依赖 ESM 测试夹具故障的原始证据；见 [官方主题整改](../tasks/v3-theme-official-parity-20261224.md) 和 error-index.json。

MEM-0023第二次：可复制目录指南泄露模板专有链接，真实overlay检出5/6，移除后6/6；原失败证据保留。

2026-12-04：[alpha.13同包验证](../verification/request-api-alpha13-20261204.md)保留AE执行器中首次离线缓存缺失日志，补缓存后独立空安装通过；可执行位漂移仅恢复原位，内容不变、具体触发未验证。CLI partial与独立类型通过分层，不修改旧失败。

2026-11-15：[alpha.8同包复验](../verification/request-api-alpha8-20261115.md)：接入同alpha.8归档并保持alpha.7冻结；双UI类型/生产/UI各8项/页面各4次请求及templ依赖Chrome迟到响应通过，6份基线不变，完整平台/资源仍待验。

## 修订记录

| 版本 | 日期 | 修订内容 |
| --- | --- | --- |
| v1.7 | 2026-12-25 | 顶部菜单分组图标缺失及官方插槽对照记录。 |
| v1.6 | 2026-12-25 | 用户反馈三项主题整改与恢复记录。 |
| v1.5 | 2026-12-24 | 记录完整主题整改实际故障诊断与复验，保留原始失败及修复。 |
| v1.4 | 2026-12-04 | 关联alpha.13首次缓存失败、恢复和工具模式漂移证据，不改变历史失败。 |
| v1.3 | 2026-11-15 | MEM-0002第八次路径假定更新详细记录；MEM-0025记录overlay版本断言过期并修复，6项生成器回归通过。 |
| v1.2 | 2026-11-09 | MEM-0022记录Git大文件采集预算；MEM-0023/24记录导出指南复制模板历史和重复fixture变量，独立生成指南/真实overlay治理6项通过；SDK未改。 |
| v1.1 | 2026-11-07 | 记录真实开发网络已发出但Resource Timing缓冲满造成计数缺失，测量重置和网络交叉证据复验通过。 |
| v1.0 | 2026-11-07 | 从本次实质修改起补记；记录自有hook误拒、静态验收服务HTML回退和证据/治理依赖循环，保留失败/修复证据。 |

- [MEM-0001 平台执行启动故障](errors/MEM-0001.md)
- [MEM-0002 先检索实际路径](errors/MEM-0002.md)

本轮新增最小事件：MEM-0003, MEM-0004, MEM-0005。具体证据/状态见 error-index.json；可复用结论见 knowledge 索引。第三次独立同根因须升级详细记录，未用同一故障的重复日志凑数。

- [MEM-0006 编排模板分隔符](errors/MEM-0006.md)：第三次独立发生已升级详细根因/防复发，产品代码未受半写影响。

MEM-0007/0008：Git状态解析与补丁结构空白的单次验证辅助错误已修正，详见error-index.json；未对重试重复计数。

MEM-0009：Windows Python 读取 UTF-8 文档必须显式指定编码；单次辅助核对错误已修正，未影响历史清理。详见 error-index.json。

MEM-0010/0011：扫描正则必须匹配完整四段地址；Windows 私有备份只在根目录收紧权限，子项保留继承并实际验证可读。单次辅助错误均已纠正，见 error-index.json。

MEM-0012：Windows TEMP 长短路径别名导致生成器测试断言失败；预期路径改用 realpath 后，Windows 默认 TEMP 与 Linux 均 4/4，已解决。MEM-0013：同一 PowerShell 进程调用的脚本改变当前目录，后续相对路径调用失败；已改用绝对脚本路径。见 error-index.json 和 verification/environment-20261018.md。

MEM-0014：Codex Windows 只读会话的 UTF-8 输出与受限语言模式冲突；保留原编码错误，转义传输后完成读取，不把退出码 0 当作没有非终止错误。见 error-index.json 和 verification/native-tools-20261018.md。

- MEM-0015：Archify sequence 不接受 architecture 的节点图例键；本次尝试在 schema 阶段被拒，移除后四图 review-2 finalize 通过。以后先读取所选类型 schema；见 docs/architecture/evidence/review.md。 同一轮修正不重复计数。

- MEM-0016：目录治理回归的临时 Git 写入受沙箱限制；先区分权限失败，批准后完整重跑通过，不将它归为产品缺陷。见 verification/directory-policy-20261018.md。
