# DEV-15 · alpha.11 与本机 RuoYi 联调

alpha.11 真实文档与已采用规范一致；隔离旧基线检出差异，显式采用后同步。templ 双 UI 经开发代理验证公开响应、缺凭据、原始业务 401 与宿主异常提示。有效 token 未验证，Windows 最后验收。

RuoYi 使用 SDKMAN Java 21.0.10、dev 配置和已有 MySQL、Redis，服务地址为 `127.0.0.1:8080`。OpenAPI 3.1.0 有 288 个路径、313 个操作，未声明 securitySchemes。宿主从真实 /v3/api-docs 拉取，按已有配置仅选择 getCode、getInfo_6。运行时 origin 单独指向宿主 /ruoyi/，开发代理转发到 8080。隔离宿主复用 templ 已安装的 alpha.11，69 个客户端 JS 与 vendor 归档逐一相符。

## 真实来源与变化检测

- 项目基线对真实来源执行 check 时，规范、命名、配置均无变化；pull 给出 0 BREAKING、0 REVIEW、0 INFO。同步状态没有待审候选，直接 diff 会返回 CLI_SOURCE_STATE_INVALID。
- 为验证检测能力，在另一宿主副本从真实快照制作带必填查询参数 previousContractFlag 的旧规范，先用 CLI 采用。切回真实来源后，check 显示 spec changed，pull/diff 给出 1 条 REVIEW，定位 GET /auth/code 的参数声明移除。保留旧参数的基线和生成代码直到显式 apply；apply 的客户端分析另外报告 3 条 BREAKING。采用后生成文件和基线摘要均与真实对照一致，再 check 为 unchanged。该样例没有修改后端。
- 首次使用不支持的 --json 收到 CLI_ARGUMENT_INVALID；仅 diff 使用 --format json。新检出副本首次 generate/apply 在 Quasar prepare 前返回 GENERATION_FAILED，保留首轮诊断；完成 prepare 后重新生成成功。CLI 报告 CLIENT_TYPE_PROBE_LIMIT 和 Vue 宿主检查不可用，另行执行两套 UI 的 vue-tsc 和生成调用类型检查，均通过。

## 宿主页面观测

Naive UI、Ant Design Vue 分别独立启动并打开 /home。浏览器使用空白会话。下表每行的请求数为每套 UI 的结果，两套各 3 次，均经同源开发代理、无 Authorization 头。

| 页面操作 | 实际向后端发出的请求 | 页面显示 |
| --- | ---: | --- |
| 真实验证码 | 1 | HTTP 200、业务 200，有 uuid 和非空图像数据，仅保留是否存在和长度 |
| 缺凭据检查 | 0 | ApiAuthError / AUTH_CREDENTIAL_MISSING，定位 getCurrentUser |
| 原始鉴权响应 | 1 | HTTP 200、业务 401，显示服务端消息“登录状态异常，请重新登录” |
| 宿主业务码策略 | 1 | AUTH_REJECTED，保留原 HTTP 200、业务码 401 与操作名 |

分别完成两套生产构建。上述真实浏览器调用针对开发代理。后续已完成[本机生产代理复验](../verification/dev15-alpha11-production-proxy-20261125.md)。有效 token 下的用户信息与 Windows 均未验证。

## 本机复核

在 templ 的独立工作副本用 Node 22.22.2 安装锁定依赖并执行 quasar prepare；运行 pnpm exec nds-api check --source ruoyi、pull --source ruoyi。有候选时使用 diff --source ruoyi --format json；采用前保留旧基线。按上表逐项检查 Network 请求增量和页面结果。两套宿主均需在 public/config.js 的 origins 中登记 ruoyi 并映射至同源 /ruoyi/，启动时分别设置 UI_LIB=naive 或 antd，以及 NDS_RUOYI_PROXY_TARGET=http://127.0.0.1:8080。

[脱敏实测记录](dev15-alpha11-ruoyi-live-20261125.json) · [此前 alpha.6 的真实服务结果](ruoyi-live-20261107.md)

## 修订记录

| 版本 | 日期 | 修订 |
| --- | --- | --- |
| v1.1 | 2026-11-25 | 关联后续 Apache 生产部署的独立实测。 |
| v1.0 | 2026-11-25 | 首次登记同包真实文档、阳性对照、双开发代理、首轮失败及未验证范围。 |
