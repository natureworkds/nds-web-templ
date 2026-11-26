# alpha.12 在 templ 的安装、生成与双 UI 验证

本机已用同一 alpha.12 完成安装、重复 invoke、真实 API 生成、类型检查、双 UI 生产构建及 Chrome 浏览器调用。[机器记录](request-api-alpha12-20261126.json)保存安装、命令、响应、基线和实际生产文件摘要。完整 DEV-17 与平台验收仍在进行。

## 包与接入

当前依赖为 `file:vendor/nds-request-api-3.0.0-alpha.12.tgz`。包的 SHA256 是 `f612f3387fc3ec71e0f019d378a65e4eb35a06ca20f58908b4354fd931826590`，直接复制 AE 的冻结包，没有重打。Node 22.22.2、pnpm 10.29.2、macOS arm64 上离线安装和后续冻结锁安装通过，重复 invoke 保留已有运行期配置。

宿主根目录的 nds-api.config.json 提供开发期 source；src/nds-request.config.ts 提供运行期地址和策略。页面继续使用 src/api 中的生成 API，AE 自动 boot。工程生成器的默认精确版本同步到 alpha.12；本地候选未发布 npm，生成新工程应显式提供本包的 --ae-tarball。

两 source 的 generate、typecheck、typecheck:api、Naive UI/Ant Design Vue 生产构建以及 6 项生成器回归均通过。六份已采用基线和九个受管 TypeScript 文件摘要不变，manifest 记录的生成 profile 元信息更新。

## 浏览器实际完成了什么

Chrome 158.0.8127.88 执行两套生产页面，各 8 项 UI 测试通过；每套由按钮发起四次生成 API 请求。

| 调用 | 结果 |
| --- | --- |
| 默认数据 | /api/echo 返回原始 code/data 业务体 |
| 完整响应 | /api/echo 同时返回业务体、status 200 和 x-fixture 响应头 |
| HTTP 错误 | /api/failure 返回422，页面展示 API_HTTP_FAILED 及声明的 reason/fields |
| 文件 | /api/file 返回29 B Blob，媒体类型和下载文件名响应头核对通过 |

这些请求使用本地协议夹具，两套共8次GET，认证头均未注入。文件正文的 alpha.6 是历史固定载荷，实际候选身份由 alpha.12 归档及69个发布客户端模块的摘要证明。

CLI 仍报告 HOST_VUE_CHECKER_PENDING/HOST_TYPECHECK_UNAVAILABLE，ruoyi 还报告 CLIENT_TYPE_PROBE_LIMIT。独立 vue-tsc 通过不替代这些尚未完成的 CLI 检查。

## SSR 和未验范围

同一包另在 AE 的含空格路径独立宿主验证 SSR 仅客户端 boot。Chrome119/158、Firefox124/161、Safari27.2 各完成开发和生产两组，合计60HTTP/10WS。服务端默认实例未初始化、凭据读取和业务I/O为0，客户端配置各执行一次并完成生成调用。详情见[AE 同包 SSR 与宿主记录](https://github.com/natureworkds/nds-request-api-ae/blob/feat/nds-api-rebuild/docs/verification/dev17-alpha12-client-hosts-20261126.md)。templ 本身未改成 SSR 工程。

Safari iframe DOM移除原反例保留；真实 RuoYi 有效 token 鉴权保持未验证。alpha.12 的完整资源、长期堆和其他平台仍待复验，Windows留到最后。旧 alpha.11 归档和证据不覆盖。包内README保持v1.21，后续仓库说明不重打归档。

## 如何复验

在 templ 根目录使用 Node22.22.2/pnpm10.29.2执行冻结安装、typecheck、typecheck:api、build:naive 和 build:antd。双 UI 浏览器编排命令从同级 AE 根目录运行：

```sh
pnpm test:candidate-browser ../nds-web-templ tests/fixtures/candidate-alpha12-browser-profile-v3.json
```

该编排依赖本轮准备好的独立生产目录；新一轮应按 AE 记录先保存基线摘要，再执行 test:templ-candidate。验证记录不是对真实鉴权或 Windows 的通过声明。

## 修订记录

| 版本 | 日期 | 修订 |
| --- | --- | --- |
| v1.0 | 2026-11-26 | 登记同一 alpha.12 安装、生成、双 UI 类型/生产/浏览器，关联五版 SSR 客户端证据，保留限制与未验项。 |
