# templ：alpha.8同包接入与修复复验

| 版本 | 日期 | 修订 |
| --- | --- | --- |
| v1.0 | 2026-11-15 | 同alpha.8归档完成安装/只读生成、双UI类型/生产/UI/API，以及使用templ安装依赖的Chrome迟到响应复验；保留未验边界。 |

本轮从templ `899a42df`继续，分支feat/nds-api-rebuild。使用AE候选基线`99f864b`（含解码隔离修复`20c8d45`）首次打出的同一`3.0.0-alpha.8`，归档为`vendor/nds-request-api-3.0.0-alpha.8.tgz`，SHA256：

```text
64d10ecb4776d363a10308613d741537810850e276d4b5a92689400e597e1499
```

alpha.7保持原字节和SHA，未重打。SDK实际解析到本工程node_modules，三个关键执行模块与归档摘要匹配，没有源码link。候选包内README为v1.17，后续仓库说明不改归档；[机器记录](request-api-alpha8-20261115.json)保存安装来源、环境、基线摘要、UI/请求结果及命令日志哈希。配套完整AE记录位于nds-request-api-ae仓库docs/verification/dev16-alpha8-20261115.md，不把邻仓文件当本工程产品依赖。

## 已执行

macOS/arm64、Node22.22.2、pnpm10.29.2、实际Chrome157.0.8103.52。在templ根目录安装同包并执行：

```sh
pnpm add -w file:vendor/nds-request-api-3.0.0-alpha.8.tgz
pnpm exec nds-api generate --source demo
pnpm exec nds-api generate --source ruoyi
pnpm typecheck
pnpm typecheck:api
pnpm build:naive
pnpm build:antd
pnpm test:generator
```

安装prepare成功；generate只读取已采用基线，6份基线逐文件SHA不变，没有pull远端或自动采用。变化仅为生成manifest元信息。CLI的HOST_VUE_CHECKER_PENDING和ruoyi客户端partial照实保留，不能由独立vue-tsc成功改为“CLI已完成Vue宿主影响分析”。

两UI分别保存生产产物，由显式request-demo-server服务，现有UI测试各8项通过；实际页面每UI各4次GET：

| 调用 | 实际结果 |
| --- | --- |
| 默认数据 | 保留code/data完整业务envelope及准确类型 |
| 完整响应 | body/data一致，HTTP200、x-protocol-fixture=templ-v3 |
| 错误 | HTTP422，API_HTTP_FAILED，声明的reason/fields由生成守卫展示 |
| 文件 | 29字节Blob，application/octet-stream和example.txt |

文件内容仍是既有alpha.6样例文字，不能用它判断SDK版本。主动422可能出现在浏览器资源错误中，不声称零控制台错误。未点击或验证真实RuoYi认证接口。

## 迟到响应修复

另用本工程安装的同alpha.8依赖重新生成隔离样例，经严格类型/生产构建，在Chrome完成十阶段快照。覆盖响应头前失效和响应体未读完时失效，两种模式都得到AUTH_RECOVERY_FAILED:stale；旧响应体进入宿主策略为0，最终成功交付为0，刷新/重放为0。原有alpha.7同夹具在第二种情形的策略调用为1；旧记录没有覆盖重写。

请求对象在服务端响应真正结束后原ID消失，宿主释放后实例/队列原ID消失；实例还能完成后续匿名生成调用。隔离样例使用本工程node_modules，不是给业务产品新增测试页面；实际templ页面由上一节另行验证。堆样例不能替代资源容量/整夜或整个进程内存结论。

## 工具修正与待验

生成器默认精确版本已同步alpha.8，未发布registry的版本仍须显式--ae-tarball。原overlay测试写死alpha.7，首轮5/6；断言改为生成指南与实际options.aeVersion一致后6/6，归档错名称、错版本、缺运行入口等负例保留。读取源码前猜测旧目录/测试名产生的只读错误补入MEM-0002，不计SDK故障。

最终治理硬检查、变更文件格式检查及git diff --check通过；保留4项既有源码拆分提示。6份基线与alpha.7/alpha.8归档摘要复核不变。双方自有服务和Chrome已收尾。DEV-15仍已实现待验收，DEV-16与完整E/AC/F未完成。alpha.8的HMR/manual/卸载、模板浏览器流/高级投影完整矩阵、Windows/其余目标浏览器/SSR客户端、真实后端有效token、服务端持久化幂等、长期/自然GC/后台和资源默认值完整校准继续未验证。无CI、npm发布或自动推送。
