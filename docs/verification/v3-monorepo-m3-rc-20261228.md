# Monorepo M3-05：固定候选包全矩阵与长周期本地验收

2026-12-28 中国时间 · M3-04基线 dc6535cfcf4af40bb3430d87f25917e9b238b417。产品与九包归档源仍为 2b1c2559d8a0d5fc3276958b7375e0dbe5694301，未重新打包公共归档、未改版本。此阶段本地实际消费与压力门禁通过，不宣称真实私服或原生跨平台验收。

## 一、同一实际归档完整消费

候选文件的完整[兼容清单](v3-monorepo-m3-rc-20261228/candidate-compatibility.json)，所有9个原v4 archive 和SBOM的SHA256，source/lock/evidence指纹；[初次核验](v3-monorepo-m3-rc-20261228/exact-manifest.txt)与[最终核验](v3-monorepo-m3-rc-20261228/exact-manifest-after.txt)均通过。同一实际 tgz 复制前后逐个 SHA 完全一致；公共包不重新pack，私有作者scripts另行实际pack，仅作本地CLI验收。

- [基础包 Node22/24真实消费](v3-monorepo-m3-rc-20261228/exact-foundation-node24.txt)：utils原生与真实浏览器storage，hooks独立Vue，Uno真实CSS，SDK双Zod3.24.4/4.6.7, Node22.22.2与24.24.0、声明正反例、singleton及SDK mock实际通过。已知固定unconfig7.5.0发布声明未定义Args保留诊断，不声称上游strict修复。
- [独立普通Vue/Vite Platform](v3-monorepo-m3-rc-20261228/exact-platform-node24.txt)：真实两包，不依赖Quasar/Shell/AE，实际第三方远程SDK与宿主五共享对象/当前Pinia相同、模拟高危确认和撤权、重放拒绝、失败回滚/卸载/清理、/portal真实构建和浏览器通过；无UI版本在双Node与双Zod组合原生和strict自身类型通过，实际TDesign/Icons上游352严格声明诊断照实保留，UI消费采用工程已有skipLibCheck策略。
- [Core](v3-monorepo-m3-rc-20261228/exact-core.txt)、[Runtime](v3-monorepo-m3-rc-20261228/exact-runtime.txt)、[Studio](v3-monorepo-m3-rc-20261228/exact-studio.txt)、[Shell](v3-monorepo-m3-rc-20261228/exact-shell.txt)、普通[Admin](v3-monorepo-m3-rc-20261228/exact-admin.txt)、[非Admin](v3-monorepo-m3-rc-20261228/exact-non-admin.txt)：均为同一真实archive，仓外消费、实际CSS/资源和主题/路由入口，无根workspace隐式消费。
- [实际九包生成NDS](v3-monorepo-m3-rc-20261228/exact-nds.txt)新空目录固定候选、首次与冻结离线重装、原生基础包、类型/build、真实/portal及主题保存与Screen往返通过。M3-04已实测同一产品6独立工程、3种产品与第三方插件，实际双向互装及完整产品矩阵；本次下节在未重建A/B/C/D的实际归档构建再验证同一场景。72单测、10治理、类型/SDK与硬门禁通过。
- 原远端 f5560e61 [实际浏览器回退](v3-monorepo-m3-rc-20261228/rollback.txt)通过。此处不改旧产品数据、主题配置或应用ID。

## 二、真实持续装卸

Linux Chromium实际进程使用 CDP Performance JSHeapUsedSize / HeapProfiler.collectGarbage；10轮预热后按实测耗用计算净增，现有Release门槛≤4 MiB，无额外加宽阈值。

| 实际对象 | 计量轮次（预热另计） | 预热堆 | 最终堆 | 净增长 |
|---|---:|---:|---:|---:|
| [根 NDS CI 装卸](v3-monorepo-m3-rc-20261228/root-stress-20.txt) | 20 | 17.31 MiB | 17.49 MiB | 0.18 MiB |
| [根 NDS Release 装卸](v3-monorepo-m3-rc-20261228/root-stress-100.txt) | 100 | 17.30 MiB | 17.93 MiB | 0.63 MiB |
| [独立C双插件实际并存](v3-monorepo-m3-rc-20261228/composition-stress-100.txt) | 100 | 18.35 MiB | 19.68 MiB | 1.33 MiB |

上述真实场景全部通过。C每轮加载真实A与B相对远程manifest及CSS，双向实际调用peerPing，分别独立卸载；每轮断言A/B实际实例、动作、对应来源所有stylesheet links和测试探针均清理，既有C业务保持。100轮共200次已测插件装卸循环（预热另计），实际样本20/40/60/80/100轮保留，所有页面错误0、文件SHA前后不变，不重新构建组合系统。同一场景同时复验A↔B、C共装、D深链、真实模拟AE域、不兼容SDK、相对资源、环/冲突及失败升级回滚。数值证明本次测试满足阈值，不保证无限轮次零增长。

## 三、平台及真实发布边界

[当前实际环境](v3-monorepo-m3-rc-20261228/linux-environment.txt)：Linux x86_64，Node22.22.2/24.24.0，pnpm10.29.2，Chrome Headless Shell156.0.8078.4。当前用户Windows设备离线、未连接可用Mac；本轮没有Edge/Safari或原生Windows/macOS实测。以前分支/版本的历史记录保留，但不冒充当前归档的跨平台证据。

真实企业registry未给目标scope、地址及发布授权。本次未上传、未推广dist-tag、未创建真实registry下载记录，未触发托管CI或推送Git。计划允许先完成本地候选；未来具体批准后上传相同不可变归档，下载bytes并逐包与SHA/锁核对，主题组三包全部可用后再推广兼容组，部分发布不标为完成。当前发布入口依然fail-closed。此边界不阻断下一阶段 mock CDN/远程资源/降级验证，亦不等同G3/生产权限已经完成。

测试证据提交95d36de9ea83ea80dfcbd96091d7fecf7583244b。[真实退出表](v3-monorepo-m3-rc-20261228/exits.tsv)24项0，未产生新非零失败，已有上游严格声明预期诊断及前阶段真实失败保留。**M3-05本地候选门禁通过，累计23/30项（76.7%），真实私服与原生跨平台尚待授权/环境。** 进入M3-06独立消费者远程资源降级矩阵。
