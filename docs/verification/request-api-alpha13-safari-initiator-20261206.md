# alpha.13：Safari推测加载校准与未复现边界

5fd10b5/4bc997a9已推送；同alpha.13本轮17UI全过（612HTTP/425WS），原404未复现。无SDK最小对照三次复现跨阶段404复用，原生采样及慢缓存日志指向推测加载；历史检查器404仍未归属，RL30保持未达标，Windows最后。

AE先推送5fd10b5、templ先推送4bc997a9，两仓exit0。归档仍为3.0.0-alpha.13，SHA256 `5f6f94854fcb96e8b900cba8f90a78fdca3f5b420dc5e28b1b90155ee1e94cea`，Node22.22.2/Safari27.2，复用templ@8aba5b04生产产物和已安装69文件及真实生成API，没有重构建或重打包。

本轮原树切换共17UI全通过，612HTTP/425WS、结束活动连接和卸载实例资源归零，静态404为0。保留此前失败，不能将未复现写成修复。RL30仍未达标，DEV-16/17/18开发中。

AE仓库另以不含SDK/templ的最小页面，三次复现历史A模块在B阶段被提前请求并404、后续A资源记录消费同一响应ID且模块不执行。原生采样出现推测加载完成/重验证函数，前两组各一条慢缓存“Was speculative load”。这是机制阳性校准，不是历史检查器404首次发网对象的精确归属。旧检查器组约40.4秒间隔是额外混杂；公开源码10秒寿命未匹配本机构建，过期因果仍未验证。

宿主版本检查的DOMParser四种最小页面均没有发请求或执行模块，当前不支持把故障归因此处，不改宿主源码。原生系统日志/指针留在AE忽略目录，只提交摘要及SHA。

本仓源码、依赖、基线、vendor归档不变。有效token鉴权、alpha.13长期堆/入口预算、完整平台及Windows原生仍未验证，Windows最后；原Safari iframe、Firefox headers-only及lazy反例继续保留。[本仓机器摘要](request-api-alpha13-safari-initiator-20261206.json)记录AE完整证据的SHA256，AE对应文件为`docs/verification/dev16-alpha13-safari-initiator-20261206.md/.json`。

26项诊断相关Node回归与两仓治理、同候选审计分开记证，以AE机器证据finalChecks为准，不代替SDK全量或平台验收。

## 修订记录

| 版本 | 日期 | 修订 |
| --- | --- | --- |
| v1.0 | 2026-12-06 | 记录17UI未复现、无SDK推测加载阳性及历史对象未归属边界。 |
