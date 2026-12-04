# alpha.13：本机双 UI 资源联合压力

后续：[Safari隔离复验](request-api-alpha13-safari-isolation-20261204.md)的11组/21UI通过，但未证明原失败根因，原记录及RL30未达标保留。

同一冻结alpha.13（SHA256 `5f6f94854fcb96e8b900cba8f90a78fdca3f5b420dc5e28b1b90155ee1e94cea`），以templ@8aba5b04的受控源码副本实际生成sample API、类型检查、双UI生产构建。未修改实际宿主基线、SDK或归档，未重打同版本。详细逐组数据见[机器记录](request-api-alpha13-rl30-20261204.json)。

Safari原模式Ant出现两次100秒无回传和一次15秒后runChecks缺失，三轮Naive通过。诊断轮结果单列，不关闭未解释的原失败；RL30因此标未达标，Windows仍未验证。最终显式诊断轮也见module-start/frame-load后15秒仍未挂载入口，协议0；没有证据将启动失败归因SDK资源内核。全部RL30对照含部分成功共504HTTP/350WS，正式完整通过版本的288HTTP/200WS另列。

本机4版浏览器、8组UI均通过，共288 HTTP/200 WS；每UI36HTTP/25WS、结束活动连接0。通过版本：chrome119、chrome158、firefox124、firefox161，实际版本/UA按JSON保存。Firefox使用initial-byte，历史headers-only失败保留，不称修复。

实际生效32MiB实例预算，额外256KiB被拒且容量可复用；连接2SSE+14WS、消费者每连接16/实例64均核对。两1B视图共享64B底层占用至最后释放；组件卸载前16B、两个消费者，显式卸载后bytes/connections/consumers/retained/sharedWork/active全部0、实例destroyed。各浏览器使用同一生产文件树，逐文件摘要相等。

AE的24组资源样例另为1234HTTP/101WS、55项Node检查通过，RL01–RL44整体为43/1/0。RL30完整平台仍未验证，Windows原生留到最后；本次不替代长期堆、生产入口性能或真实RuoYi/token复验。Safari原DOM-only iframe反例、lazy体积未达标不被显式卸载通过覆盖。DEV-16/17继续开发中。

## 修订记录

| 版本 | 日期 | 内容 |
| --- | --- | --- |
| v1.1 | 2026-12-04 | 关联后续Safari隔离对照；不覆盖原失败或提高完整平台状态。 |
| v1.0 | 2026-12-04 | 记录同alpha.13的本机双UI联合压力与未验平台边界。 |
