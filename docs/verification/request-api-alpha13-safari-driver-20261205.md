# alpha.13：Safari 驱动诊断与双 UI 对照

后续实测：同alpha.13实际连接用户Terminal驱动：8次创建均HTTP500，45秒观测窗口确认驱动自身约30秒创建超时，真实会话行为未验证。原生控制固定origin为1通过/1失败，独立origin两UI通过，合计108HTTP/75WS；失败首次有Naive正确入口DOM和静态200证据。RL30仍未达标，Windows最后。 [新记录](request-api-alpha13-safari-terminal-20261205.md) 本页JSON仍保留原字节，历史“待启动”状态以本轮已执行记录接续。

AE `f4c5945` 和 templ `ef7fc12c` 已推送。本轮继续使用同一 alpha.13 tarball 和原双 UI 生产构建；宿主源码、依赖、生成 API 和基线没有改动。[机器摘要](request-api-alpha13-safari-driver-20261205.json)绑定 AE 完整证据的路径和 SHA256。

WebDriver 会话是测试工具控制 Safari 的连接，不是 AE 请求实例。本轮固定 origin 原生打开执行 Ant→Naive 两轮，4 次 UI 全通过，共 144 HTTP / 100 WS；32 MiB、共享 64 B 计量、卸载前持有 16 B 与卸载后资源归零均通过。此次成功不覆盖此前固定 origin 切换时 Naive 未挂载的反例，也不证明重启、清缓存或浏览器缺陷已解决。

自建驱动的共享会话和每 UI 新会话仍在 `POST /session` 超时。结构化新建对照中两 UI 的 created=false、driverStopped=true，协议 0、结束 active 全 0；共享入口在进入 UI 前失败。未取得会话 ID，所以创建、ID 复用/隔离及真实 DELETE 验收继续未验证，不计 SDK 资源断言失败。更早四次新建超时单独留证，不混入通过数。

官方驱动日志显示 Safari 已进入 `AppIsReady` 并请求原生会话，伴有 WindowServer / GUI bootstrap 访问错误。GUI bootstrap 是进程访问图形服务的启动环境；日志相关性没有证明因果，普通及提升本任务执行权限的启动均失败。`platformName:mac` 也超时，mac 配合 `safari:useSimulator:false` 被官方驱动明确拒绝，不作为修复。

Terminal 启动环境对照因电脑控制工具禁止操作 Terminal 未执行，已请求用户在新窗口运行 `/usr/bin/safaridriver -p 9588 --diagnose`。AE 的显式外部驱动入口仅接受回环地址，只删除自己成功创建的会话，保留外部驱动所有权；3 项协议夹具测试通过，但真实外部驱动仍未验证。首次回环监听被沙箱拒绝的日志保留，不再要求重复管理员认证或修改其他安全权限。

完整步骤与逐轮结果位于 AE 仓库 `docs/verification/dev16-alpha13-safari-driver-20261205.md` 和同名 JSON。独立启动驱动后，应串行核对共享 ID 哈希相同、新建 ID 哈希不同、生成请求及卸载断言通过、自有会话删除成功；外部驱动由启动者结束。当前仍等待此步骤，不把测试工具的所有权单测当成 Safari 真实验收。

Node 22 执行器回归 16/16、两仓治理测试各 10/10 通过。台账 v1.154 的 154 份唯一证据路径无缺失，25 个导出目标和 8 份公共声明与冻结候选一致；旧机器证据和两份归档 SHA 保持不变。这些工程检查不替代真实会话和完整平台验收。

RL01–RL44 继续 43 已达标 / 1 未达标（RL30），Windows 原生和完整平台在项内继续未验证。DEV-16/17/18 保持开发中；Safari iframe、Firefox headers-only、lazy 旧失败保留，alpha.13 长期堆、入口预算及真实有效 token 本轮未验。Windows 留到最后。

## 修订记录

| 版本 | 日期 | 内容 |
| --- | --- | --- |
| v1.1 | 2026-12-05 | 关联Terminal已执行与客户端竞争修正，历史机器证据不覆盖，RL30状态不升级。 |
| v1.0 | 2026-12-05 | 同步驱动阶段诊断、原生双 UI 控制、共享/新建预检和 Terminal 对照未验边界，保留失败证据。 |
