# templ：alpha.9 同归档接入验证

| 版本 | 日期 | 修订 |
| --- | --- | --- |
| v1.0 | 2026-11-16 | 接入同alpha.9并完成冻结安装、基线只读生成、类型、双UI生产/浏览器和生成器测试；完整平台/协议未验。 |

本轮安装 `vendor/nds-request-api-3.0.0-alpha.9.tgz`，SHA256 `0f5471891c0ac7cb6e639f99d05a4366911bc6854b3e3bdad5b823479f9c905b`，来自AE候选记录 `2d47648`（SDK修复基线 `461ccf4`）。alpha.8和更早归档保留，没有重打同版本。机器观察/安装模块/构建/基线摘要见[JSON](request-api-alpha9-20261116.json)，失败与成功命令见[日志](request-api-alpha9-20261116.txt)。

在Node22.22.2/pnpm10.29.2下，安装prepare及再次frozen安装通过。demo/ruoyi分别从采用基线generate，6份基线摘要不变；生成API文件字节不变，manifest记录新工具/格式上下文元信息。generate仍报告HOST_VUE_CHECKER_PENDING/unavailable和client partial，不用后面的独立类型检查改写它。

宿主类型与API正反类型检查、Naive/Antd生产构建通过。原有浏览器UI测试每库8项，共16项；真实生产请求页面每库4条GET验证原体、withResponse、HTTP422结构化错误、29字节Blob下载，共8请求，无Authorization。错误样例的422资源日志与宿主捕获错误分开，不宣称控制台全零错误。生成器默认精确版本alpha.9，原有6项身份/overlay/负例通过；没有新增测试文件。

请求通过既有运行期配置与AE自动boot，业务页面继续调用src/api，不增加默认实例初始化或逐接口路径。固定文件载荷中的alpha.6只是协议文本。新宿主的完整SSR/微前端/流/高级投影矩阵没有由这些HTTP样例证明。

AE侧同一归档另在全新JS/TS含空格宿主完成首次prepare/invoke、生成/类型/构建、自动HMR/slow迟到/manual所有权/销毁和卸载：16GET、各21文件保护，显式迁移页面/boot消费者后卸包构建通过。该独立宿主卸载不影响templ依赖，且不承诺卸包后原配置/生成源码仍能完整typecheck。详细证据在AE仓库docs/verification/dev16-alpha9-hosts-20261116.md及专用生命周期JSON。

两次失败原样保留：编排从pnpm exec启动而缺pnpm run入口环境，导入拒绝；templ-only首轮仍读未启动的独立后端统计而fetch失败。正式入口和模式边界修正后重跑通过，不是SDK故障，不重打包。自有Chrome/服务已停止。

## 本机复核

执行目录为templ根目录。普通同事只需同一vendor文件和锁文件，不需源码link：

```sh
pnpm install --frozen-lockfile
pnpm exec nds-api generate --source demo
pnpm exec nds-api generate --source ruoyi
pnpm typecheck
pnpm typecheck:api
pnpm build:naive
pnpm build:antd
pnpm test:generator
```

独立生产浏览器复验由AE仓库的test:templ-candidate和test:candidate-browser编排，固定profile记录同一SHA和两份dist；不让最后一次构建冒充两库产物。生成器导出身份按实际输入，不继承模板验收声明。

## 尚未完成

2026-11-16只读探测RuoYi8080为ECONNREFUSED；本轮只用采用基线和协议夹具，不自动pull/apply，不声明真实鉴权成功。下一步同alpha.9 SSR客户端/独立多应用与迟到认证响应/资源复验。Windows、最低/稳定版浏览器、Safari远程自动化、真实token/ticket/持久化幂等、长期/自然GC/后台/RSS及完整流/投影宿主矩阵仍未验。DEV-15保持已实现待验收，AE DEV-16/17及整轮交付未全部完成，无CI/发布/推送。
