# alpha.11 在 templ 的双 UI 接入验证

Naive UI 和 Ant Design Vue 均使用 AE 提交 `1be13a1` 的同一份本地候选包，SHA256 为 `55dbee45ed2f32efcbd19243aa26128ec3373c5431adc9c3f76e4a83dcf1e850`。两个生产页面各通过 8 项 UI 测试和下列 4 次实际 HTTP 调用。[机器记录、模块与命令摘要](request-api-alpha11-20261124.json)

| 生成 API 使用方式 | 两套 UI 的服务端和页面结果 |
| --- | --- |
| 直接取业务数据 | GET /api/echo，200，业务数据 label 为 templ |
| 请求完整 HTTP 响应 | GET /api/echo，200，指定响应头为 templ-v3，原始响应体与 data 相同 |
| 捕获结构化错误 | GET /api/failure，422，API_HTTP_FAILED，返回字段 label |
| 下载文件 | GET /api/file，200，收到 29 B Blob，文件名 example.txt |

在 Node 22.22.2、pnpm 10.29.2、Chrome 157.0.8103.80 下，先更新锁再冻结安装。69 个已安装客户端模块逐项匹配归档。demo 和 ruoyi 从已采用基线重新生成；6 份基线、9 份 TypeScript 文件与起点提交逐字节一致。manifest 更新了工具元数据。宿主类型检查、API 类型用例、双 UI 生产构建和 6 项生成器测试均通过。

复验从 templ 根目录运行 `pnpm install --frozen-lockfile`，分别运行 `pnpm exec nds-api generate --source demo` 和 `pnpm exec nds-api generate --source ruoyi`，随后运行 `pnpm typecheck`、`pnpm typecheck:api`、`pnpm build:naive`、`pnpm build:antd`。四种调用使用回环协议服务，均未发送认证头。

11 月 24 日采样时 8080 拒绝连接。11 月 25 日恢复后的结果见[同包真实联调](../verification/dev15-alpha11-ruoyi-live-20261125.md)。有效 token 仍未验证。CLI 报告 HOST_VUE_CHECKER_PENDING，ruoyi 另有 CLIENT_TYPE_PROBE_LIMIT；本轮 Vue 类型结论来自独立 vue-tsc。本轮使用 HTTP；后续长连接压力结果见下节。

## RL30 本机长连接联合压力

在本提交版本的宿主副本中，临时加入生成的 HTTP/SSE 及由组件拥有的显式实例。两种生产 UI 各 36 次 HTTP、25 次 WS 握手。16 个实例连接、单连接 16 名消费者、实例 64 名消费者及 32 MiB 实例接收上限均触发预期边界。共享 64 B 底层仅计一次；两个慢消费者共享 16 B 待取帧，释放一人后仍占 16 B。移除 Vue 组件后客户端计量与服务端活动连接归零。Windows、最低及其余稳定浏览器与真实生产容量仍待验。

在同级 AE 仓库根目录执行 `node scripts/run-templ-rl30-v3.mjs ../nds-web-templ repeat01`。详细数据与四次准备或夹具失败保存在 AE 的 docs/verification/dev16-alpha11-templ-rl30-20261124.json。

Safari 27.2 已用同一 alpha.11 通过 RL30 的 templ 双 UI 联合压力。两套页面各完成 36 次 HTTP、25 次 WS 握手，共享计量和带 16 B 缓冲的卸载断言均通过。 Safari 在同源页面中运行相同生产组件；WebDriver 创建会话曾两次被拒。机器读数见同级 AE 仓库 docs/verification/dev16-alpha11-safari-rl30-20261124.json。Windows、Safari 17.4、其余约定浏览器和生产容量仍待验。

Firefox 124.0 与稳定版 161.0 在 SSE 首字节立即发出时通过 alpha.11 的 templ 双 UI 压力、共享缓冲与卸载验证。仅响应头对照四组均超时。 原始仅响应头每组 7 HTTP、0 WS。服务端提供首字节后，每组 36 HTTP、25 WS，32 MiB 边界成立，64 B 底层仅计一次，卸载前 16 B 的缓冲归零。其余缺环境项目仍未验证。详细结果见 AE 仓库 docs/verification/dev16-alpha11-firefox-rl30-20261125.json。

## Chrome 最低版本与 Windows 最终交接

macOS Chrome 119.0.6045.105 和 157.0.8103.80 已在重新构建的 templ 双 UI 上通过同包压力。Windows 排在最终验收，RL30 整项仍为未验证。 每组 36 次 HTTP、25 次 WS，32 MiB、共享 64 B、卸载前 16 B 及卸载归零均通过。[Windows 最终验收交接](https://github.com/natureworkds/nds-request-api-ae/blob/feat/nds-api-rebuild/docs/verification/dev16-alpha11-windows-handoff.md)。

| 版本 | 日期 | 修订 |
| --- | --- | --- |
| v1.5 | 2026-11-25 | 关联真实服务恢复后的同包文档与双 UI 结果。 |
| v1.4 | 2026-11-25 | 增补 Chrome 119/157 新构建实测与 Windows 最终交接。 |
| v1.3 | 2026-11-25 | 增补 Firefox 两版本条件性结果与首轮失败。 |
| v1.2 | 2026-11-24 | 增补 Safari 27.2 的同包联合压力与卸载实测。 |
| v1.1 | 2026-11-24 | 补充同包双 UI 的非空缓冲卸载与联合压力。 |
| v1.0 | 2026-11-24 | 记录同包冻结安装、基线生成、双 UI 生产页面与实际请求。 |
