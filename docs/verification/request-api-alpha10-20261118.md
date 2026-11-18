# templ：alpha.10同归档接入验证

| 版本 | 日期 | 修订 |
| --- | --- | --- |
| v1.0 | 2026-11-18 | 同alpha.10冻结安装、两source只读生成、双UI类型/生产/浏览器及生成器通过；6基线/9API不变，独立生命周期与迟到响应分列。 |

当前依赖`vendor/nds-request-api-3.0.0-alpha.10.tgz`，SHA256为`0f7f1fff3412c83fe524033fd27f680434151b99ff473977f4d6c40c07fe2c40`。与AE已验证的alpha.10同一个归档，没有重打；旧vendor归档保留。它未发布npm，生成器默认精确版本同步10不等于能从npm下载该版本。

[机器结果](request-api-alpha10-20261118.json)、[命令和浏览器日志](request-api-alpha10-20261118.txt)。AE修复源码e87b1f9、前序候选验证4a40f96，templ验证起点b259f3f1。Node22.22.2/pnpm10.29.2、Chrome157.0.8103.79；已核对安装包全部69客户端JS。

## 这个宿主本轮做了什么

真实安装更新依赖锁后，再冻结锁安装、prepare；demo和ruoyi仅从已采用基线generate，未pull或采用远端变化。6份基线与9个生成API文件均和Git起点完全一致，manifest仅更新生成工具元信息。

类型、API正反类型、Naive/Antd生产构建、生成器6项通过。两套实际生产页面各8项原UI测试通过，再各执行4个GET，验证业务原体、withResponse的状态/头、HTTP422结构化错误与29字节Blob下载，共8请求，无Authorization。422是主动错误样例，不宣称控制台全零错误。

CLI的HOST_VUE_CHECKER_PENDING/unavailable和ruoyi客户端partial保持原义；独立vue-tsc通过不能把CLI的Vue影响分析变成完整可用。

## 其余证据的归属

- AE另建的JS/TS宿主验证同包HMR、迟到configure、manual、默认销毁与私有实例隔离、uninvoke/remove保护：16GET，每宿主21受保护文件；没有移除templ依赖。卸包前由测试显式迁移Home/boot，未声称卸包后全量类型检查可直接通过。
- templ实际安装依赖的隔离生产探针完成10阶段快照：响应头/部分body未完成时认证失效，两个旧响应进入宿主策略0、最终交付0；请求结算和宿主释放后原对象ID消失。3HTTP和7个类型负例通过；不是templ产品登录流程或自然GC/长时堆证明。
- 上述完整方法与ID/强路径见AE仓库`docs/verification/dev16-alpha10-hosts-20261118.md`及本页JSON。没有往产品加测试路由。

## 本地使用和验证

在templ根目录使用Node22.22.2/pnpm10.29.2：

```sh
pnpm install --frozen-lockfile
pnpm typecheck
pnpm typecheck:api
pnpm build:naive
pnpm build:antd
pnpm test:generator
```

正常开发从`src/api`静态入口调用，无需手写路径/method。升级候选时保持vendor文件、package.json、pnpm-lock.yaml版本一致，先核对SHA，再从当前基线generate；查看diff后提交，不因“生成成功”自动采用新远端规范。

RuoYi8080本轮ECONNREFUSED；未验证真实token/后端认证/ticket/幂等。新包SSR、多应用、完整流/投影UI、资源/长时与Windows/最低稳定浏览器矩阵仍未验。旧版本验证不自动升级为本候选通过；本轮无CI/推送/npm发布，DEV-15及整轮验收不提前标全部完成。
