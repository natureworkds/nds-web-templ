# alpha.12 长期与生产入口复验

同一冻结alpha.12借用templ已安装依赖，在独立探针中重新生成API后完成长期堆与生产入口复验。没有改templ业务代码或重打归档。包SHA256仍为 `f612f3387fc3ec71e0f019d378a65e4eb35a06ca20f58908b4354fd931826590`。

开启Network与从未开启Network分别使用独立Chrome158进程，串行各暖场180秒、观察720秒。原600/720秒窗口全部达标，原生Network记录分别为21620→55071→100068与0→0→0。显式GC下的有限JS/backing窗口通过，不等于自然GC、RSS或整夜无增长。

入口按固定RuoYi 288路径/313操作与3个demo操作重新生成。三种方案、两种调用顺序、冷暖各30次，共360次导航、732次协议请求。静态总入口与source独立入口通过原体积和首次调用P95预算；实验lazy首屏节省8111B，距8192B差81B，首次full新增35817B，超32768B上限3049B，继续延期。没有降低门槛或新增正式lazy入口。

原始CSV、快照摘要、失败数据、CLI诊断和全部样本位于同级AE仓库：

- `docs/verification/dev16-alpha12-long-comparison-20261127.md`及对应JSON/TXT。
- `docs/verification/dev16-alpha12-entry-20261127.md`及对应JSON/TXT。

CLI报告HOST_CONFIG_MISSING，独立strict类型检查不能代替全宿主影响检查。真实网络和有效token鉴权、自然GC/RSS、完整浏览器/Windows仍未验证；Safari iframe原反例保留，Windows最后。RL30完整平台仍未验，资源矩阵仍为43/0/1。

## 修订记录

| 版本 | 日期 | 修订 |
| --- | --- | --- |
| v1.0 | 2026-11-27 | 关联同包两组长期窗口及生产入口，保留lazy失败和未验边界，宿主业务不变。 |
