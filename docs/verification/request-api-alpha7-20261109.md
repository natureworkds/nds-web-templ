# templ：alpha.7同归档双UI接入验证

## 修订记录

| 版本 | 日期 | 内容 |
| --- | --- | --- |
| v1.0 | 2026-11-09 | 记录新归档安装、只读基线生成、双UI类型/生产构建/UI及HTTP浏览器证据；真实RuoYi和平台边界独立维护。 |

本轮从 `feat/nds-api-rebuild@8d07015e` 继续，升级至AE `ed21845`首次生成的 **3.0.0-alpha.7**。归档为 `vendor/nds-request-api-3.0.0-alpha.7.tgz`，SHA256为 `bcb193e88e369fad6a0bce87ea2ba466a6c74c7270926b0c5cc521efba0a5328`。旧alpha.6归档保留，新归档和锁文件随本仓Git保存；没有源码link、重打、npm发布或推送。

机器版本/实际安装位置、基线和生成物hash、浏览器原始结果、8次网络及检查命令见[JSON](./request-api-alpha7-20261109.json)，完整脱敏输出见[日志](./request-api-alpha7-20261109.txt)。[Naive截图](./request-api-alpha7-20261109-naive.png)、[Ant截图](./request-api-alpha7-20261109-antd.png)只补充页面观察，不能替代类型或网络断言。

## 已执行

macOS/arm64、Node22.22.2、pnpm10.29.2，实际HeadlessChrome156.0.0.0；不是最低或稳定版矩阵结论。在templ根目录：

```sh
pnpm add file:vendor/nds-request-api-3.0.0-alpha.7.tgz
pnpm exec nds-api generate --source demo
pnpm exec nds-api generate --source ruoyi
pnpm typecheck
pnpm typecheck:api
pnpm build:naive
pnpm build:antd
```

安装的prepare成功。两个source均从已采用基线生成，基线内容逐文件与起点提交一致；没有pull/check远端。生成API仍由原静态入口和AE自动boot调用，宿主无需再手写初始化、URL、method或DTO。

两个构建分别保存后，显式运行本仓 `scripts/request-demo-server.mjs` 提供生产静态页面与协议样例，再以仓库已有 `pnpm test:ui:naive --url=...`、`pnpm test:ui:antd --url=...` 各跑8项。Playwright CLI另在两生产页面实际点击数据/完整响应/错误/文件按钮，各4次请求。此处URL是本轮9542、9543两个隔离端口，准确命令/日志在机器记录，不修改用户9527服务。

| 模式 | 两UI实际结果 |
| --- | --- |
| 默认数据 | 保留 `{code:200,data:{label,source}}`，没有配置unwrap也有准确类型 |
| 完整响应 | body/data保留完整envelope，status=200，响应头x-protocol-fixture=templ-v3 |
| 声明错误 | HTTP422，kind=http、API_HTTP_FAILED、reason和fields经生成错误守卫展示 |
| 文件 | Blob 29字节，application/octet-stream，文件名example.txt；正文沿用既有alpha.6协议文本，不能据此判断SDK版本 |

两UI的控制台各有一次预期422资源错误，原始日志保留；未声称零控制台错误。SDK错误在宿主被捕获并展示。原有UI套件各8项和这8次请求是不同验收，不相加成“24个接口”。

## 限制与接续

- 8080本轮连接失败；ruoyi生成物来自2026-11-07已采用基线，不把离线生成计作真实服务成功。此前[真实补验](./ruoyi-live-20261107.md)保留历史事实，有效token/刷新仍未验。
- 包内报告给出生成环境变化REVIEW，Vue宿主影响检查不可用，ruoyi客户端比较仍partial。实际vue-tsc通过仅是独立宿主检查，不改写报告结果。
- 安装输出保留core-js脚本被pnpm策略忽略的提示；没有执行全局approve-builds或修改个人工具策略。构建/类型/UI结果按实际命令记录。
- 首次采集Git历史meta.json时子进程缓冲不足，报ENOBUFS；按已读取文件的字节数加64KiB设置本次读取上限后，6份基线逐字节比较通过。该失败不属于生成器/SDK；其后依赖采集只在前序成功时执行，未修改基线。MEM-0022留证。
- 生成器回归发现导出指南携带未复制的模板验收链接及固定alpha.6归档路径；现由tools/create/request-guide.mjs按生成参数输出本工程版本/通用归档身份与“尚未验收”，不复制模板本机状态、SHA或验证链接。默认目标版本随基座更新为alpha.7，registry仍须实际存在，内部测试明确传tarball。真实overlay治理及版本/归档正反例共6项通过；只证明本地overlay/选项，不替代新工程完整安装验收。MEM-0023留证。
- 加强既有overlay断言时一次重复声明requestGuide被解析器拒绝；改为复用原变量，再经node --check与6项回归。MEM-0024记录一次夹具错误，不修改SDK或放宽断言。
- Windows、最低/稳定浏览器、SSR客户端/多应用、真实后端认证及完整投影/流/资源矩阵未验；本轮模板页面仅验证HTTP四模式，不把AE独立Node协议测试计为模板浏览器SSE/WS通过。

`node scripts/verify-alpha7-evidence.mjs`只核验/收集本轮已保存结果，不运行安装或浏览器。旧两个采集器有不同历史source/断言，保持冻结；不通过复用有副作用的脚本重写旧证据。当前工具复用既有目录和纯文件/摘要操作，协议服务、业务组件及SDK保持各自职责。

职责评估：overlay此前按正文标题截取、硬编码版本路径并替换历史说明，变化原因随模板验收文档反复变化。生成工程需要独立身份和操作步骤，现将该职责放入纯生成指南模块；overlay仅写入结果，当前模板指南继续维护实际验证。测试验证跨版本、内部路径不泄露及真实导出治理，不重写历史验收或引入另一套SDK。

DEV-15仍已实现待验收，完整E/AC/F未完成；接续AE生产资源/入口对照及可执行的平台/协议验收。测试服务已停止，无CI、发布或自动推送。
