# 在 templ 使用新请求 AE

当前候选为 `3.0.0-alpha.13`。同包双UI安装、两源生成、各自类型检查、生产构建和Chrome调用通过；六份基线和九份生成TS不变。[alpha.13同包验证](../verification/request-api-alpha13-20261204.md)。alpha.12及以下记录保留各自历史范围，Windows原生与新候选完整平台/资源仍未验证。

2026-11-18：[alpha.10宿主接续](../verification/request-api-alpha10-20261118.md)：同alpha.10 templ双UI类型/生产/各8项及各4HTTP、6生成器通过，6基线/9API不变；独立JS/TS生命周期16GET/各21文件保护，templ依赖迟到响应10快照/7类型负例通过；完整平台/资源未验。

2026-11-16：[alpha.9同包复验](../verification/request-api-alpha9-20261116.md)：同归档冻结安装、两source只读生成、类型/双UI生产、原有UI各8项及请求各4条通过，6基线不变；完整平台/资源仍未验。

2026-11-15：[alpha.8同包复验](../verification/request-api-alpha8-20261115.md)：接入同alpha.8归档并保持alpha.7冻结；双UI类型/生产/UI各8项/页面各4次请求及templ依赖Chrome迟到响应通过，6份基线不变，完整平台/资源仍待验。

本页面向第一次在宿主接接口的开发者。当前分支使用本轮已复验的`3.0.0-alpha.13`本地包；它没有发布npm，也不与旧2.0 SDK兼容。需要固定Node22.22.2/pnpm10.29.2，执行目录都是templ仓库根目录。

## 修订记录

| 版本 | 日期 | 修订内容 |
| --- | --- | --- |
| v1.8 | 2026-12-04 | 升级冻结alpha.13；同包安装/两源生成/双UI类型生产浏览器通过，关联SSR；原失败、CLI partial和Windows未验保留。 |
| v1.7 | 2026-11-26 | 当前候选升级到冻结alpha.12；双UI安装/生成/类型/生产/浏览器通过，关联SSR证据并保留CLI及平台限制。 |
| v1.6 | 2026-11-24 | 更新 alpha.11 安装、宿主接入和验证入口。 |
| v1.5 | 2026-11-18 | 清理旧alpha.8摘要/来源误写，固定当前alpha.10身份； 同alpha.10 templ双UI类型/生产/各8项及各4HTTP、6生成器通过，6基线/9API不变；独立JS/TS生命周期16GET/各21文件保护，templ依赖迟到响应10快照/7类型负例通过；完整平台/资源未验。 |
| v1.4 | 2026-11-16 | 同alpha.9完成冻结安装/基线生成/双UI类型生产及浏览器，6基线不变；历史归档冻结，完整平台和资源仍未验。 |
| v1.3 | 2026-11-15 | 接入同alpha.8归档并保持alpha.7冻结；双UI类型/生产/UI各8项/页面各4次请求及templ依赖Chrome迟到响应通过，6份基线不变，完整平台/资源仍待验。 |
| v1.2 | 2026-11-09 | 当前候选切alpha.7并更新归档SHA，双UI生产/生成API验证与离线基线说明；保留真实后端/平台待验。 |
| v1.1 | 2026-11-07 | 增加真实RuoYi来源、origin fallback/可选业务码策略与诊断覆盖；说明已恢复8080、实际文档差异及局部source命令。 |
| v1.0 | 2026-11-07 | DEV-15接入alpha.6同包、双配置/自动boot/静态API、可选协议样例与双UI本地验收方法，明确RuoYi和平台未验边界。 |

本轮同alpha.13验证双UI生产构建、各自类型检查及页面四种生成调用。[alpha.13同包验证](../verification/request-api-alpha13-20261204.md)。独立宿主生命周期和迟到响应的历史测试见上方相应版本记录。

## 1. 先理解两份配置

```mermaid
flowchart LR
  S[OpenAPI文件或URL] --> J[nds-api.config.json]
  J --> C[本地pull / diff / apply]
  C --> G[src/api下的函数和类型]
  D[public/config.js部署地址] --> R[src/nds-request.config.ts]
  R --> B[AE客户端boot等待初始化]
  G --> P[页面只传业务参数]
  B --> H[AE / Ky发出请求]
  P --> H
```

`nds-api.config.json`只负责生成来源和逻辑origin。当前有demo和ruoyi两个source：ruoyi从本机8080拉取真实规范，只选择getCode/getInfo_6并生成稳定alias。demo源读取`config/request-demo.openapi.json`，生成至`src/api/demo`，绑定origin标签`api`。规范文件明确声明匿名；它是独立协议样例，不是RuoYi规范或其返回类型。

`public/config.js`保存部署地址，修改后刷新页面即可；地址可为宿主代理路径。它仅接受`origins`和可选`requestDemo`，origin字段为`tag/baseURL/timeoutMs`。旧配置中的`name/timeout`需移除/改为`timeoutMs`。这里没有token、回调函数或生成器配置；文件会公开给浏览器。

`src/nds-request.config.ts`将已校验的部署origin交给AE，并在运行时读取凭据。本例provider每次请求从sessionStorage的`nds-access-token`读Bearer材料，仅授权已登记的`api`/`ruoyi`继承；没有token时返回null。只有规范/显式fallback要求认证才注入，demo的`security: []`不会附带token。真实业务应由自己的登录store供给，不把密码/token写入配置或Git，也不把本例当作已经实现登录。

Quasar boot顺序为runtime-config → app → AE客户端boot → uno。AE等待configure后初始化默认实例，并管理HMR/销毁；宿主已删除旧request-init，不再手写initNdsRequest或创建逐接口client。public配置加载错误时独立错误页阻断挂载；现有四个配置回归已覆盖缺失、非法、网络失败和延迟加载。

## 2. 安装和生成

归档保存在`vendor/nds-request-api-3.0.0-alpha.13.tgz`，内容摘要应是：

```text
5f6f94854fcb96e8b900cba8f90a78fdca3f5b420dc5e28b1b90155ee1e94cea
```

该文件复制自 AE 的 alpha.13 枚举值空间修复候选，本轮验收源码为 `431c59c`，按上面的 SHA256 识别同包。在 templ 根目录执行以下命令。

```sh
pnpm install --frozen-lockfile
pnpm exec nds-api check --source demo
pnpm exec nds-api pull --source demo
pnpm exec nds-api diff --source demo
pnpm exec nds-api apply --source demo
```

仓库已经保存demo的采用基线与生成物，不需每次启动拉取。pull只准备候选，apply由开发者明确采用；未改规范时不必执行apply。只按已采用版本重生成用`pnpm exec nds-api generate`，预演加`--preview`；它不改基线。Vue宿主调用影响分析目前报告`HOST_VUE_CHECKER_PENDING`，不能用它声称Vue代码兼容；务必另跑下方实际vue-tsc。

`src/api/**`、`.nds-api/baseline/**`和`reports/**`随Git保存，使用LF；不手改生成物或独立格式化。候选、预览、建议、锁与事务临时资料不入Git。现有旧`.nds-api/snapshots`也继续忽略。生成器安装新工程会复制示例配置、已采用基线与生成API；真正的端到端新工程安装矩阵仍需另验。

## 3. 业务调用不写路径或方法

```ts
import { api } from '@/api';

const body = await api.demo.example.getEcho({ label: '订单页面' });
body.data.label; // string，来自规范；没有手写DTO或补泛型。

const full = await api.demo.example.getEcho({}, { withResponse: true });
full.status; // 200
full.headers; // Headers
full.body.data.label; // 原始业务响应体
full.data.data.label; // 默认未解包时与body同类型
```

`code`只是接口声明的数据字段，AE不默认判断成功码。解包和业务规则由宿主自愿配置。当前样例验证HTTP错误，而不是自动把业务code当异常：

```ts
try {
  await api.demo.example.getFailure();
} catch (error) {
  if (api.demo.example.getFailure.isError(error, 422)) {
    console.log(error.response.body.reason); // string
    console.log(error.response.body.fields); // string[]
  }
}
```

文件接口默认返回Blob；完整模式还可读取Content-Disposition等头。示例读取文件内容和字节数，不宣称已经验证操作系统下载保存对话框。需要无元数据请求时使用AE的http门面；高级多实例用`src/api/factory.ts`的`createGeneratedApi(instance)`，不回退默认实例。

## 4. 本地运行双UI与协议样例

正常`pnpm dev`不会启动假后端、拉规范或自动发业务请求。首页在开发模式显示样例卡片，生产默认隐藏。需要完整运行样例时，先启动显式QA服务：

```sh
pnpm dev:request-demo --ui local
```

它只监听127.0.0.1临时端口，打印URL。例如打印`http://127.0.0.1:61000`后，在第二个终端执行：

```sh
NDS_DEMO_PROXY_TARGET=http://127.0.0.1:61000 pnpm dev
```

通过页面按钮读取数据/完整响应、观察422错误、读取文件；没有点击时不会发这四类请求。UI选择使用现有`UI_LIB=naive`或`UI_LIB=antd`。两个构建/prepare和开发编译共用`.quasar`，在同一工作树串行运行；完成后Ctrl+C关闭自己启动的服务。

```sh
UI_LIB=naive pnpm exec quasar prepare
UI_LIB=naive pnpm typecheck
UI_LIB=naive pnpm typecheck:api
pnpm build:naive

UI_LIB=antd pnpm exec quasar prepare
UI_LIB=antd pnpm typecheck
UI_LIB=antd pnpm typecheck:api
pnpm build:antd
```

`typecheck:api`包含真实生成签名的正反例：参数、envelope、原体/完整响应、422错误模型、Blob、实例工厂。延续宿主既有`skipLibCheck`，不宣称全部第三方声明无错误。生产验证可将本次构建复制到独立目录，再用`pnpm dev:request-demo --ui naive-prod --static <目录>`；该QA静态服务明确开启requestDemo展示卡片，不修改正式public/config.js。

部署普通业务时requestDemo保持false，代理/网关由宿主运维配置；生产不会继承本地开发代理。改用真实服务时先将自己的规范配置为source，再生成并核对调用，不要把demo模型用于真实后端。

## 4.1 真实RuoYi接入

2026-11-09本机8080连接失败；本轮仅按已采用基线generate。服务恢复后再运行`pnpm exec nds-api pull --source ruoyi`，审阅后`apply --source ruoyi`；裸pull会读取全部来源，离线只处理demo时保持显式选择。运行期模块在开发/样例模式添加ruoyi origin，baseURL为`/ruoyi/`，开发用`NDS_RUOYI_PROXY_TARGET=http://127.0.0.1:8080 pnpm dev`提供代理。生产必须由宿主网关配置，规范servers不替代部署路由。

真实规范没有security声明，宿主明确给ruoyi origin配置Bearer fallback，公开验证码通过一次operationPolicy声明匿名。source业务策略显式使用`/code`和`/msg`，200通过、401映射认证拒绝；这是宿主选择，SDK默认没有此业务规则。全局provider仍从运行时store读取，未提供有效token不宣称鉴权成功。

页面调用`api.ruoyi.default.getCaptcha()`和`getCurrentUser()`；普通受保护调用缺凭据会在发网前失败。诊断按钮显式`auth:none`只读探测，并用`responsePolicy:false`保留原始HTTP200/code401；另一个按钮使用已配置策略得到AUTH_REJECTED。原始RuoYi错误体的data:null与规范成功体未声明允许null存在差异，类型跟随规范，不能据此消费为成功用户数据。

[真实补验记录](../verification/ruoyi-live-20261107.md)区分已验证与上游文档/有效token等待验项。QA静态服务新增显式`--ruoyi-target http://127.0.0.1:8080`转发，不模拟响应。

## 5. 验证范围

本轮同alpha.13验证双UI生产构建、各自类型检查及页面四种生成调用。[alpha.13同包验证](../verification/request-api-alpha13-20261204.md)。独立宿主生命周期和迟到响应的历史测试见上方相应版本记录。

alpha.11历史能力预检：缺少所需浏览器API时在凭据和发网前得到API_CAPABILITY_MISSING；只用HTTP不因缺少未用SSE/WS能力而初始化失败。不是最低浏览器版本已通过，参见本页最新验证记录。
