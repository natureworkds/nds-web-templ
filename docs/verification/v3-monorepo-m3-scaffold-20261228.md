# Monorepo M3-04：固定包生成器与独立系统互为插件实测

2026-12-28 中国时间 · M3-03 基线 edd0a3bb1fb8dfaf7fad0ff528c02752c9b1bbd7；Linux x64、Node22.22.2、pnpm10.29.2、Chrome Headless Shell156.0.8078.4。独立生成工程与真实本地服务，不等同真实生产权限、私服发布或 Mac/Windows 原生验证。

## 一、生成器工程契约

`tools/create/index.mjs`（create-nds）与 `scaffold:app` 同一 V3 入口，旧 AE 双UI实现仅作历史保留。应用和插件都需选择实际已核验候选，详见 [V3生成器指南](../development/generator.md)。生成前检查目标真实空目录、稳定 ID、版本、base、产物摘要与实际 tar 内容；拒绝非空、篡改归档、保留/非法身份和不支持的旧参数。当前只启用未发布本地归档模式，不读取不明 registry、不复制公共包源码、不靠模板 workspace/link。

应用实际九个依赖及自己的 lock，SDK第三方仅需要一个真实 SDK tgz；每个档案和SBOM从原候选按SHA检查并复制；candidate.lock.json 记录来源清单、实例精确组合。现有 AE RC.1 保持本地 vendor，Vue/Pinia/Router/TDesign 等采用候选的实际官方固定组合。生成工程不包含公共 packages 源码或公共包自编译脚本。

config/nds-app.json 作为同一个业务标识，包含稳定 appId/pluginId/version/mountPrefix/namespace/routeShell/API service。静态宿主注册与 src/plugin-export.ts 共用同一个 generatedBusinessPlugin 源码；Vite容器、manifest和实际导出 identity 对齐，禁止环境变量仅篡改容器身份。独立SPA和远程插件分别构建，插件不再携带另一个Shell/Router/主题/AE。保留根NDS演示业务行为与SDK ABI；普通新App额外提供自身唯一业务示例，使用宿主语义Token与受管动作/请求端口。

## 二、真实修复与最终九包

初次真实生成A（旧M3-03包）首次安装、冻结、类型、SPA和remote build成功，但相对manifest从B类宿主场景实际取到宿主路径 /portal/dashboard/remoteEntry.js，而非远程地址，造成[真实完整性失败](v3-monorepo-m3-scaffold-20261228/relative-manifest-initial.txt)。统一在已许可 manifest URL 上解析 entry/styles/assetsBase，再逐项查白名单，拒绝自动redirect，保留完整性与导出身份。最终[实际相对路径正例](v3-monorepo-m3-scaffold-20261228/relative-manifest-fixed.txt)请求远程正确entry并加载。

同一活动图不仅检查新批次，还检查现有依赖和替换版本，不允许升级形成必需依赖环/破坏活动依赖版本，允许无关历史主动卸载的缺失依赖不阻断新插件。样式部分失败时回收本次全部link，安装前冲突失败时也回收本次styleEls，保留其他活动实例。MEM0089–91，纯函数/真实Host与模拟DOM单测均通过，后续浏览器真实负例同时确认。

最终产品 **2b1c2559d8a0d5fc3276958b7375e0dbe5694301**。仍为未发布九包，版本未变，实际重新生成新不可变v4集合；[组间SHA对比](v3-monorepo-m3-scaffold-20261228/archive-v4-comparison.json)8包完全相同，仅Platform Runtime改变。[完整兼容清单](v3-monorepo-m3-scaffold-20261228/candidate-compatibility.json)，[最终包核验](v3-monorepo-m3-scaffold-20261228/final-candidate-check.txt)。实际新生成未加探针的独立混合宿主[九包真实消费](v3-monorepo-m3-scaffold-20261228/exact-v4-consumer.txt)，归档原bytes、首次/冻结离线重装、原生utils/hooks/Uno CSS、类型、真实build /portal/导航、主题保存刷新和Screen往返，pageErrors0。独立普通Platform宿主、五基础包、生成独立SDK远程插件同样实际验收。

## 三、六个独立生成工程与同锁

真实仓外六个新空格目录，分别首次、冻结离线重装、严格工程类型与独立构建，不共享宿主node_modules、公共源码或根产物。实际候选归档校验与安装版本一致，六个 lockfile **SHA256相同：1b09dadefdefa5381b5bd85a66e73bd8ff6664ef0f7a5391099fb38b46fb6633**。每个打包相对entry和真实外部CSS，插件manifest integrity与remoteEntry实际bytes一致。

| 夹具 | 应用/插件ID | 形态 / 版本 | 实际产物 |
|---|---|---|---|
| A | water / water-business | Admin / 1.2.0 | 55 SPA文件，23 remote文件 |
| B | gis / gis-business | Hybrid / 2.1.0 | 55 SPA文件，23 remote文件 |
| C | composition / composition-business | Hybrid / 1.0.0 | 55 SPA文件，23 remote文件 |
| D | screen-check / screen-business | Screen / 1.0.0 | 37 SPA文件，23 remote文件 |
| upgrade | water / water-business | 失败升级 / 1.3.0 | 23 remote文件 |
| collision | collision / collision-business | 路由冲突 / 1.0.0 | 23 remote文件 |

[真实六工程构建](v3-monorepo-m3-scaffold-20261228/generated-matrix-prepare.txt)，分工程配置、manifest、文件SHA见[A](v3-monorepo-m3-scaffold-20261228/A-build-evidence.json)、[B](v3-monorepo-m3-scaffold-20261228/B-build-evidence.json)、[C](v3-monorepo-m3-scaffold-20261228/C-build-evidence.json)、[D](v3-monorepo-m3-scaffold-20261228/D-build-evidence.json)、[升级](v3-monorepo-m3-scaffold-20261228/upgrade-build-evidence.json)、[冲突](v3-monorepo-m3-scaffold-20261228/collision-build-evidence.json)。独立Screen安装后实际图29 chunks / 1861 modules，包括安装在node_modules中的真实包入口、无禁项/缺项、无Admin/Studio CSS或代码；[图证据](v3-monorepo-m3-scaffold-20261228/screen-installed-graph.txt)。上述A/B/C和两个负对照为真实集成验收夹具，生成后测试专用身份探针在同一业务源码中加入，再同时构建独立与remote产物；正常生成器不注入探针。D及上节独立九包正常生成不含此探针。

## 四、互装与实际安全/事务负例

[实际浏览器组合复验](v3-monorepo-m3-scaffold-20261228/reciprocal-browser-style-ownership-retry.txt)：
- A自行静态运行、远程加载B；B自行运行、远程加载A；C同时真实加载A和B，全部使用远端相对manifest path、实际外部CSS、独立菜单和业务路由、同语义宿主主题色；伙伴互相调度ping、真实Host逻辑AE /api/echo请求。三个本地模拟服务的Bearer各只到各自宿主的API；远程静态资源请求无认证头。没有真实账户或真实SSO证据。
- 每个实际宿主的SDK、Vue、Pinia、Router、TDesign五共享实际对象引用与当前Pinia实例严格相等，不是只比较版本。无另一Shell/路由或权限接管。A Admin访Screen拒绝/回后台，B Hybrid真实切换Screen/回后台，D Screen独立 /portal/screen-business/view 深链页面/无后台编辑器。
- C真实坏SDK、来源、自环依赖及redirect在entry前拒绝；错误identity拒绝；实际部分CSS加载（先真CSS后404）失败清空本次link。真实生成upgrade 1.3.0在install抛异常，旧A实例ID、动作和样式不变；实际不同插件collision路由冲突且已挂样式清除；活动图升级形成必需循环实测拒绝，独立卸载A时B仍可执行，卸载B时正确回首页。data标记与对应远程来源全部stylesheet links都清零；所有实际宿主/插件产物的文件SHA前后相等，不重新构建C。无页面错误。
- 首轮已通过的基础组合实测后增强全stylesheet检查，初次诊断辅助函数缺失实际 ReferenceError，保留[原始再测失败](v3-monorepo-m3-scaffold-20261228/reciprocal-browser-style-ownership.txt)和同一产物严格[复验](v3-monorepo-m3-scaffold-20261228/reciprocal-browser-style-ownership-retry.txt)（MEM0092），不是产品错误。

## 五、完整回归与边界

最终72单测、10治理、全仓类型/SDK/硬门禁、Hybrid/plugin生产构建/M1–4、普通Platform及基础包实际消费、真正独立第三方生成插件、官方964/8映射、28/54面板、11事务、72真实资源几何（Hybrid36/独立Admin36）与[联合60导航](v3-monorepo-m3-scaffold-20261228/joint-nav.txt)、[最终稳定性](v3-monorepo-m3-scaffold-20261228/stability-durable-style.txt)89rail/74tabs/80品牌/20跨壳、CSV及RAF，均真实通过。首轮top切mix后立即reload仍top，原[失败](v3-monorepo-m3-scaffold-20261228/stability.txt)保留；与先前乐观UI/异步WebLocks持久化窗口一致但本轮未观察原故障的写入状态，不确认具体根因。统一测试门禁真实当前账号唯一记录/页面状态严格相等且无错误，再执行原reload、导航等断言，保留产品实现、未承诺强制终止在途写入也持久。MEM0093，最终复验未出现旧值。20轮[M5](v3-monorepo-m3-scaffold-20261228/m5.txt)17.28→17.53MiB净增0.25，无残留。独立Admin/Hybrid/Screen真实构建/协议、[根Screen图31/1860](v3-monorepo-m3-scaffold-20261228/screen-graph.txt)禁项0、Screen/Blank remote负控0、实际D [/portal/screen/command](v3-monorepo-m3-scaffold-20261228/generated-screen-browser.txt)无Admin/Studio与旧f5560 [回退](v3-monorepo-m3-scaffold-20261228/rollback.txt)全通过。

产品2b1c255，证据补充985beeb8c35f7d8f85259cbb31e646275573c891、6cd88b3cfac0724491c6a0d456963c4052d2e767，不更改最终v4归档源。 [真实退出表](v3-monorepo-m3-scaffold-20261228/exits.tsv) 67次0、3次1，实际失败均保留。**M3-04通过，累计22/30项。** 下一阶段M3-05候选全矩阵与实际发布验证（仅在授权后执行registry，未发布不宣称真实私服验证）；真实权限仍最后，不能把模拟AE token视为真实认证。
