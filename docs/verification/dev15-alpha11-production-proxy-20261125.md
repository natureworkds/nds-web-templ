# DEV-15 · 本机生产反向代理与真实 RuoYi

同一 alpha.11 的 Naive UI 和 Ant Design Vue 生产页面通过本机 Apache 反向代理访问真实 RuoYi。两套各 3 次上游请求，缺凭据检查各 0 次发网；原始 HTTP 200 / 业务 401 与宿主 AUTH_REJECTED 提示均已核对。

## 部署和证据

Apache 2.4.67 分别在 127.0.0.1:9542、9543 托管两套构建目录，/home 回退到各自的 index.html。浏览器访问的 HTML、config.js 和入口 JS 均逐字节匹配相应磁盘文件。运行期 config.js 显式开启演示面板并登记同源 /ruoyi/；Apache 去掉此前缀，将请求转至 127.0.0.1:8080。浏览器分别在独立的无 token 会话中点击四个按钮。两套构建来自同一 templ 提交，安装的 69 个客户端模块逐一匹配 alpha.11 归档。

| 操作 | 每套 UI 转发次数 | 浏览器与代理观测 |
| --- | ---: | --- |
| 公开验证码 | 1 | GET /ruoyi/auth/code，上下游均为 HTTP 200；页面显示业务 200、有 UUID、图像长度大于零 |
| 受保护接口，缺省认证 | 0 | 页面显示 AUTH_CREDENTIAL_MISSING，记录操作 getCurrentUser |
| 显式匿名，保留原始响应 | 1 | GET /ruoyi/system/user/getInfo，上下游均为 HTTP 200；页面显示业务 401 和服务端消息 |
| 显式匿名，启用宿主策略 | 1 | 同一代理路径，上下游均为 HTTP 200；页面显示 AUTH_REJECTED，并保留 HTTP 200、业务 401 和操作名 |

六条转发记录的处理器均为 proxy-server。浏览器确认它们全部同源，均无 Authorization 头。两套页面仅保存验证码长度及 UUID 是否存在。有效 token 的成功鉴权、外部部署的 TLS/网关及 Windows 仍待验。

## 复核方式

在 templ 根目录核对 vendor 归档摘要后，以 Node 22.22.2 分别运行 pnpm build:naive 和 pnpm build:antd。每次构建完成后将 dist/spa 复制到独立目录，以免下一次覆盖。把[机器记录](dev15-alpha11-production-proxy-20261125.json)中的 deploymentConfig 写入两个静态目录的 config.js。该记录也包含实测 Apache 配置，将其中的 &lt;RUN&gt; 替换为这两个目录的父目录；子目录名为 naive 和 antd。确认 RuoYi 已在 8080 就绪，使用 httpd -t -f 检查指定配置后启动该实例，分别打开两个 /home。按表点击按钮，在 Network 和 Apache 日志中比对次数、路径与状态。

首次配置检查通过，但启动因系统默认互斥锁目录不可用而失败（AH00023 / AH02478）；将 DefaultRuntimeDir 和 Mutex 放在本轮目录后成功。只针对本机回环地址验收。此前的[开发代理实测](dev15-alpha11-ruoyi-live-20261125.md)保留原条件。

## 修订记录

| 版本 | 日期 | 修订 |
| --- | --- | --- |
| v1.0 | 2026-11-25 | 登记双 UI 生产文件匹配、六次真实上游转发、缺凭据拦截及首次 Apache 启动失败。 |
