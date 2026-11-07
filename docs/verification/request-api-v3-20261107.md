# DEV-15：templ 接入 alpha.6 本地验收

本记录说明新AE是否真正装进templ，并在两种UI的开发页面和生产构建中发出正确请求。结论只适用于下列固定归档和本机；新手操作见[接入说明](../development/request-api-v3.md)。

## 修订记录

| 版本 | 日期 | 修订内容 |
| --- | --- | --- |
| v1.1 | 2026-11-07 | 增加恢复后真实补验入口，保留本记录启动前的HTTP000/夹具原始事实和独立JSON，不改历史统计。 |
| v1.0 | 2026-11-07 | 记录DEV-15同包安装、真实生成/类型、双UI开发和生产调用、8+8回归与失败复盘；完整平台/真实后端等保持未验证。 |

状态补充：8080现已启动并完成[真实后端补验](./ruoyi-live-20261107.md)。下文HTTP000与未验范围描述初轮夹具验证时点；跨平台/有效token等仍未验，原始JSON/日志不改写。

## 1. 版本与原始证据

- templ从干净`dev@56442df0678e713e9ddd77ad85c36f0c483f945d`新建`feat/nds-api-rebuild`；dev没有本轮重构提交。
- AE实现提交：`759c79c`；包版本`3.0.0-alpha.6`。
- 同一归档：`vendor/nds-request-api-3.0.0-alpha.6.tgz`，SHA256为`26d7861cb78def5676684376d1c08836cfad3fd95b91fe462ca404badd384d97`。与AE的DEV-11归档逐字核对，实际安装路径在templ自己的node_modules内，没有源码link。
- macOS/arm64、Node22.22.2、pnpm10.29.2、Quasar2.35.0/Vue3.5.34/@quasar/app-vite3.10.2；实际HeadlessChrome156.0.0.0，原始UA与URL保存。

[机器证据](./request-api-v3-20261107.json)保存归档、锁/源码摘要、实际页面观察、协议请求、生产文件摘要和双UI回归统计；[完整日志](./request-api-v3-20261107-logs.txt)保留安装、CLI、类型、构建、开发、回归和失败记录。日志仅去除ANSI颜色、行尾空白并替换个人工作区路径，不改写测试结果。

## 2. 实现与结果

| 项目 | 真实执行结果 | 证据边界 |
| --- | --- | --- |
| 安装 | 本地同一tarball、更新锁、最终`pnpm install --offline --frozen-lockfile`与postinstall/prepare通过 | pnpm提示core-js构建脚本未运行，未执行全局approve-builds或修改个人工具配置 |
| 装配 | runtime-config/app之后显式定位AE client-only boot；删除旧request-init和逐接口client工厂 | 宿主只维护配置，不再次init默认实例；生产实际调用已验证boot就绪 |
| 生成 | 实际安装包执行pull/apply，Orval生成`src/api/demo`及静态总入口/source入口/实例工厂 | CLI的Vue宿主影响分析提示HOST_VUE_CHECKER_PENDING，另跑真实vue-tsc，不伪称该分析可用 |
| 类型 | Naive、Ant分别执行typecheck和typecheck:api，均通过 | 实际生成的参数/envelope/完整响应/422模型/Blob/实例工厂；正反例无any/手写DTO补洞；沿用skipLibCheck，不替第三方声明背书 |
| 生产构建 | build:naive、build:antd均Build succeeded，独立保存两份资源 | 同工作树串行编译；无lazy收益或SDK资源profile结论 |
| 开发调用 | 两UI均真实点击四类调用成功 | Vite宿主代理到独立127.0.0.1协议服务，不伪造页面结果 |
| 生产调用 | 两份实际构建资源同样四类调用成功，生产/ui-contract分别显示naive/antd | QA静态服务通过部署配置显式开启requestDemo；正式public/config.js仍false |
| 原有UI回归 | Naive 8/8、Ant 8/8，0 skipped/0 unexpected | 在各自生产资源上执行现有套件；包含4个配置阻断/延迟、iframe、布局/表格等用例 |
| 工程回归 | 治理10/10、生成器5/5；治理硬门禁通过 | 生成器含实际overlay/配置与基线复制，未执行完整新工程安装/浏览器/平台矩阵 |

两UI × 开发/生产 × 四个按钮共16次真实GET，四组协议记录均恰好为`/api/echo`两次、`/api/failure`一次、`/api/file`一次，状态200/200/422/200。参数包含中文及`& + /`，服务端收到的label与页面输入逐字相同；所有样例请求均匿名，无Authorization。没有启动即自动请求这四个接口的行为。

默认返回保留`{code,data}`完整业务体；完整模式同时保留body/data、status=200和x-protocol-fixture头；HTTP422通过生成isError守卫收窄到规范声明的reason:string和fields:string[]；文件为29字节Blob，类型application/octet-stream，内容和Content-Disposition一致。这里只验证文件响应读取，没有操作系统下载保存对话框验收。

每组浏览器控制台仅有主动422用例对应的1条资源错误，Warnings=0；不是“零错误”声明。生产UI回归则逐项检查其正常页面行为和配置错误情景。

生产截图：[Naive](./request-api-v3-20261107-naive.png)、[Ant](./request-api-v3-20261107-antd.png)。截图与DOM/协议证据共同核对，不凭截图证明类型或HTTP状态。

## 3. 失败与修复保留

首次安装在宿主prepare的hook安装保护处退出：现有hook确属固定simple-git-hooks输出，但旧脚本只按小写子串识别。复用AE已经验证的精确前置模板+本项目命令比较；只认完全匹配，自定义hook仍拒绝覆盖。复验frozen安装/prepare通过，10项治理中包含自定义hook追加命令等拒绝用例。没有跳过hook或修改全局设置。

额外Naive生产回归首轮7/8，失败URL是带编码IP地址的iframe路由；本轮QA静态服务按扩展名判断资源，错误返回404。修正为HTML Accept请求走SPA回退，缺失资源请求仍404；同一生产资源重跑8/8。before日志和最终结果均保存，SDK未因此修改。它是本轮测试服务故障，不是AE失败或浏览器兼容问题。

AR-02/03：业务样例移入既有common组件，首页只组合视图；部署JSON校验、AE运行期配置和QA服务各自负责不同环境。删除旧默认实例初始化和重复client工厂，没有并存两套运行时。生成源码按manifest和生成命令登记排除手写规模检查，临时.nds-api预览也不参与手写源码计数；既有4项未修改源码拆分提示保留，不自行新增手写源码豁免。

## 4. 如何复验与交接

使用[接入说明](../development/request-api-v3.md)的固定工具链，先frozen安装，再串行准备/类型/双UI构建。独立协议服务用`pnpm dev:request-demo --ui local`，按打印URL配置NDS_DEMO_PROXY_TARGET；实际点击首页按钮。生产产物独立复制后以同一QA服务的--static模式验收。原有UI套件可运行：

```sh
pnpm exec node scripts/test-ui.mjs naive test --url=http://127.0.0.1:<naive生产端口>
pnpm exec node scripts/test-ui.mjs antd test --url=http://127.0.0.1:<ant生产端口>
```

`scripts/verify-request-evidence.mjs`仅核验本轮已保存的观察和摘要，不运行或模拟浏览器。首次归档先加`--prepare`输出带prepared状态的资料，随后运行治理，再不带参数严格采集为verified；否则治理检查文档产物链接会与未生成证据形成循环。本轮已识别并解除该工具顺序问题，不把prepare阶段当验收完成。后续新一轮使用新日期/候选记录，不覆盖本轮。归档随templ保存，另附license来源于原AE包。服务/浏览器会话在本轮验收后已关闭；不停止原9527或其他非本轮服务。

## 5. 未验证范围与状态

RuoYi`http://127.0.0.1:8080/v3/api-docs`实际curl退出7、HTTP000，连接不可达。没有真实RuoYi操作、token、Cookie或鉴权成功结论；本轮使用独立协议样例明确分开。

DEV-15本机接入已实现待验收，后续跟随DEV-12/14等候选迭代；整轮E/AC/F不提前完成。Windows/Linux/其他架构、既定最低及验收稳定版浏览器、真实SSR宿主客户端、同页多应用完整场景、完整新工程生成安装矩阵、生产子路径重新验收未执行，均保留未验证。SSE/WS/ticket、跨流刷新、批量/幂等helper、高级投影仍待相应实现。本轮没有推送、npm发布或CI工作。
