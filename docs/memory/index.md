# 项目记忆

- [MEM-0001 平台执行启动故障](errors/MEM-0001.md)
- [MEM-0002 先检索实际路径](errors/MEM-0002.md)

本轮新增最小事件：MEM-0003, MEM-0004, MEM-0005。具体证据/状态见 error-index.json；可复用结论见 knowledge 索引。第三次独立同根因须升级详细记录，未用同一故障的重复日志凑数。

- [MEM-0006 编排模板分隔符](errors/MEM-0006.md)：第三次独立发生已升级详细根因/防复发，产品代码未受半写影响。

MEM-0007/0008：Git状态解析与补丁结构空白的单次验证辅助错误已修正，详见error-index.json；未对重试重复计数。

MEM-0009：Windows Python 读取 UTF-8 文档必须显式指定编码；单次辅助核对错误已修正，未影响历史清理。详见 error-index.json。

MEM-0010/0011：扫描正则必须匹配完整四段地址；Windows 私有备份只在根目录收紧权限，子项保留继承并实际验证可读。单次辅助错误均已纠正，见 error-index.json。

- MEM-0015：Archify sequence 不接受 architecture 的节点图例键；本次尝试在 schema 阶段被拒，移除后四图 review-2 finalize 通过。以后先读取所选类型 schema；见 docs/architecture/evidence/review.md。 同一轮修正不重复计数。
