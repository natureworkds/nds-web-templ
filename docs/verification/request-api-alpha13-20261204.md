# alpha.13：templ 安装与双 UI 验收

当前宿主依赖升级为alpha.13；新手按[使用说明](../development/request-api-v3.md)运行。逐命令退出码、各UI请求与原始证据SHA见[机器记录](request-api-alpha13-20261204.json)。

唯一候选为 `3.0.0-alpha.13`，SHA256 为 `5f6f94854fcb96e8b900cba8f90a78fdca3f5b420dc5e28b1b90155ee1e94cea`。Node 22.22.2、pnpm 10.29.2；没有重打归档、发布 npm 或使用 SDK 源码 link。归档内 README 停在 v1.29，源码 README v1.30，仍按冻结字节审计，不为文档重打包。旧 alpha.12 归档保留。

## 实际执行范围

起点templ@2c6cb43a。先在受控源码副本使用同一tarball安装，真实执行demo/ruoyi generate、typecheck、typecheck:api、build:naive、build:antd及test:generator（6/6）；八条候选检查均0。两种UI各自prepare后的类型检查也通过。

Chrome158生产页面两套各8/8 UI用例、各4次生成调用，共8 HTTP：原始业务体 code/data 完整返回；withResponse保留body/data、status200和响应头；422显示API_HTTP_FAILED和声明字段label；文件29字节且下载名example.txt。夹具载荷中的alpha.6文字不是SDK版本。

验证后将package.json、pnpm-lock.yaml、tools/create/options.mjs、src/api/nds-api.manifest.json及vendor同包同步到实际仓库。实际根目录 frozen install、两源generate、宿主/API类型检查通过；六份采用基线、九份生成TS未变，260份安装代码与归档一致。锁变化仅SDK的文件路径/版本/完整性，不升级无关依赖。生产构建与浏览器运行位置为受控副本，根目录的五条复验另记，不能混称。

另建全新含空格路径templ宿主，从空node_modules离线frozen安装、首次prepare及API类型检查成功，锁不变、260份代码一致。普通typecheck仍使用skipLibCheck，未宣称完整第三方声明全部通过。

## 关联 SSR 客户端证据

同一归档的全新含空格SSR宿主在Chrome158/Safari27.2开发及生产通过，共24 HTTP/4 WS；服务器未初始化、凭据读取/发网0，浏览器端仅一次configure。真实生成调用严格探针0正例/2预期反例，服务端请求主动拒绝API_PLATFORM_UNSUPPORTED。SSR不是templ SPA增加的新模式，完整执行证据在配套AE记录及本页JSON中。

## 失败与待验

首次离线安装缺缓存而失败的原日志保留；补缓存后重新空安装通过。安装后一个工具文件可执行位漂移已记录并恢复，内容未变，具体触发根因未验证。没有放宽hooks/构建脚本策略。

CLI仍报告Vue调用影响检查未完成（HOST_VUE_CHECKER_PENDING），ruoyi客户端类型探测partial（CLIENT_TYPE_PROBE_LIMIT）；两种独立类型检查通过不代表CLI分析complete。真实RuoYi文档/代理/有效token未在本轮重验；既有证据按其候选保留。

Windows原生执行、alpha.13完整最低浏览器/资源/长期/性能矩阵未验证；Safari原iframe反例、Firefox headers-only失败与lazy体积未达标继续保留。旧alpha.12包与记录均未删除。DEV-15/17继续开发中，不宣称整轮交付。

收尾文档回归首次生成器5/6：可复制目录指南带本仓库专有验收链接，真实overlay中的断链被治理阻断。移除链接和固定候选身份后6/6；原失败/恢复日志分别保留，templ MEM-0023第二次登记。此处是文档引入问题，不清除既有SDK或平台反例。

最终治理检查通过，治理测试10/10、生成器6/6通过；首轮文档断链失败单独保留在机器记录中。SDK导出/声明和验收台账审计结果见配套JSON的finalChecks，不替代Windows执行。

## 修订记录

| 版本 | 日期 | 内容 |
| --- | --- | --- |
| v1.0 | 2026-12-04 | 同包安装、生成、各UI类型/生产/浏览器及根目录提升；关联SSR，保留失败和Windows未验。 |
