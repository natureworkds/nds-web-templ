# Monorepo M3-03：独立版本与离线候选发布验收

2026-12-28 中国时间 · M3-02 基线 db141f061f86d184564ba38507487239ef25b001。Linux x64 / Node22.22.2 / pnpm10.29.2 / Chrome Headless Shell156.0.8078.4。所有包是未发布候选；非 Mac/Windows 原生验收、真实 registry、真实 IAM 或托管 CI。

## 一、真实包级版本计划

固定引入 @changesets/cli 3.2.0，兼容实际 Node/pnpm。官方 fixed 语义仅用于 Core、Runtime、Studio 三包；Shell、Platform、SDK、utils、hooks、Uno 独立版本，根应用私有，scripts/create 不参加公共包 release。commit=false、privatePackages.tag=false，候选 private packages 允许版本计划，不向 registry 发布。配置及工具见 [新手接入流程](../knowledge/v3-release-candidates.md)。

[六个实际独立 Git 夹具](v3-monorepo-m3-release-20261228/release-plan-expanded.txt) 通过：纯根业务无包发行；utils patch 仅2.2.1；Shell patch 不拉主题；Core patch 固定组三包同版本；SDK patch 独立、major 触发 Platform peer，实际版本命令在独立夹具暴露 ^4.0.0 改写；作者工具忽略、混合无效变更拒绝；真实生成 changelog，根版本、HEAD、tag、remote 不变。RC 的 patch 可能计划到正式版，只审查，不自动批准或升版本。初次 status --since HEAD 遗漏待审变更集、固定从属包日志断言不正确与 stderr 掩盖拒绝原因均实际留证和修正（MEM-0080–83）。正确流程读取全部未发行变更集，与 version 命令同范围。

锁仅添加 CLI importer 项与25 package/25 snapshot；保留先前未引用的3旧解析，全部既有 graph entry 字节不变。[真实正例](v3-monorepo-m3-release-20261228/lock-additions-positive.txt)与[未过滤负例](v3-monorepo-m3-release-20261228/lock-additions-negative.txt)。冻结安装、类型/SDK、66单测、10治理与硬门禁通过。

## 二、真实九包及不可变归档

实际 `pnpm release:prepare <工程外新目录> <验收证据>` 只有干净、无待审 change plan 的已提交源码才接受。输出九个真实 tgz、每包 CycloneDX1.6 SBOM、兼容清单与各 SHA-256。实际 runtime/optional/peer 依赖路径，不包括仅开发和无声明 hoist；缺optional与无许可声明据实记录，并保留上游 license/notice/SOURCE/lock。清单证据 SHA 对指定本地测试证据取指纹，不是第三方签名、扫描或法律审计。

前两批九 tgz 字节完全相同，初批许可清单人工审查发现前缀UPSTREAM-LICENSE遗漏，新增实际归档完整列表反例与查验、生成新归档不覆盖；[SHA对比](v3-monorepo-m3-release-20261228/repeated-pack-sha.json)。最终第三批（推荐色修复后）仅 Studio 包字节改变，余8个精确不变：[实际对照](v3-monorepo-m3-release-20261228/v3-archive-comparison.json)。三个批次均未发布，最终候选唯一指向产品提交 **1a1f897fa2596e6ecc2005892cd72df9ff889c9b**。

最终9个版本：utils/hooks/Uno 2.2.0，SDK 3.0.0，Platform/Shell/Theme trio 1.0.0-rc.1。见[实际完整候选兼容清单](v3-monorepo-m3-release-20261228/candidate-compatibility.json)，官方 generator1.3.0/TDesign1.21.1/Icons0.4.12/tvision-color1.6.0 与 AE3.0.0-rc.1 真实安装组合记录；[最终包核验](v3-monorepo-m3-release-20261228/final-v3-check.txt)及证据指纹一致。实际改变 archive、SBOM、删除 manifest 包、证据不匹配、已存在输出目录、dirty 源码、 旧许可列表和发布命令均非零拒绝，不改原文件。实际九包的同一批 archive 不重新打包，仓外新生成混合宿主首次和冻结离线安装、实际安装版本与 dist、原生 utils/hooks/Uno CSS、独立 TS/build、/portal 真实菜单、主题保存刷新和 Screen 往返全部实测，[浏览器无错误](v3-monorepo-m3-release-20261228/exact-v3-consumer.txt)。源与拷贝完整归档前后 SHA 不变。本期不是正式发布、不是跨两个生成 App 互装（下一阶段 M3-04）。

## 三、复验发现与处理

- 官方发行挂件预设与真实主题测试先后在腾讯云3px≠17px、默认32px≠36px失败。独立真实官方操作20组失败10组，shadow DOM诊断10组失败3组，实际 pointerdown落在输入框/弹层而非正在移动的滑块（动画）。仅在测试工具中等待可稳定接收指针的 handle.hover()，同一真实拖动及严等值不变；两官方预设各15，共[30组通过](v3-monorepo-m3-release-20261228/official-slider-stable-hover.txt)。MEM-0085，未改上游或NDS色值。
- 同一次完整Studio后续推荐色快速重开实际失败（蔷薇红），独立原候选10轮118成功/1轮失败，实际pointer trace显示离开中的旧弹层和目标消失，正常等待结束的180次对照通过。仅移除 destroy-on-close 候选204成功/6轮失败；仅show延时0前三轮失败后终止（130）留证。联合最小改动：推荐色静态内容在Studio生命周期内保留，show0/hide150，保留 hover 与选择时关闭，快速返回时可取消leave。[6轮72](v3-monorepo-m3-release-20261228/recommend-combined-smoke.txt)及[20轮240](v3-monorepo-m3-release-20261228/recommend-combined-rapid.txt)共312次真实快速选择通过，每轮离开隐藏、重开及关闭Studio后弹层DOM0、页面错误0，没有人为等待上一弹层关闭。完整官方/业务[Studio套件](v3-monorepo-m3-release-20261228/combined-studio.txt)也通过。MEM-0086，归档新批只有Theme Studio变化。
- 最终真实稳定性首次活动轨颜色中间值不一致，原门禁一旦短暂色值相等即放行；专项实际存在相等时background-color仍处于运行中的过渡。只增强测试要求活动区域无运行/待定动画且严格相等，原精确反例未独立重现，专项[5×89=445组](v3-monorepo-m3-release-20261228/rail-paint-settled-control.txt)全过。随后全量及独立控制观察到点击名称开关后乐观UI为true，当前账号真正storage记录仍false，若立即reload丢失未完成写入（2/3实测）；不是写锁损坏，严验当前账号实际提交且无错误才刷新，保持原刷新/导航/账号断言，独立[5次真实全控制](v3-monorepo-m3-release-20261228/rail-title-durable-control.txt)全过（3次先观察到记录false再等真实写入）。不声明浏览器强制终止在途写入也保证持久。MEM-0087/88，测试改进非产品色值或存储机制修改。最终完整[89rail/74tabs/80品牌/20跨壳/所有业务](v3-monorepo-m3-release-20261228/combined-stability-durable.txt)通过。最终测试补充提交54e225c2c82967ef9fe5f59a2dd9e31affc6001b，不改九档案源、未重打包。

## 四、最终全部回归

最终产品 root/SDK 类型、66单测10治理/硬门禁、Hybrid与插件生产构建、M1–4、真实三方插件五共享引用/57 host产物不变、官方964 Token/8映射、28/54面板与原资源、11事务、稳定性与[20轮M5](v3-monorepo-m3-release-20261228/combined-m5.txt)17.26→17.51 MiB（+0.25，插件/样式/动作残留0）。受影响Studio pack与普通Admin pack真实消费通过。Hybrid36和独立Admin36 [资源几何](v3-monorepo-m3-release-20261228/combined-hybrid-assets.txt)＋[Admin](v3-monorepo-m3-release-20261228/combined-admin-assets.txt)、[独立60导航](v3-monorepo-m3-release-20261228/combined-joint-nav.txt)全部通过。独立Screen [图31/1860](v3-monorepo-m3-release-20261228/combined-screen-graph.txt)禁项缺项0，[Screen/Blank配置远程请求0](v3-monorepo-m3-release-20261228/combined-screen-assets.txt)、真实[独立产品矩阵](v3-monorepo-m3-release-20261228/combined-products.txt)通过。仓外实际新生成Screen首次安装、冻结重装、类型/build，实际图31/1860与[/portal 深链](v3-monorepo-m3-release-20261228/combined-generated-browser.txt)无Admin/Studio、真实[原f5560回退](v3-monorepo-m3-release-20261228/combined-rollback.txt)通过。

[真实退出表](v3-monorepo-m3-release-20261228/exits.tsv) 80项0、22项1（其中8为预期负控，14为首次/复验真实失败）、1项130经实际反例后停止。保留所有原始日志和三个批次候选，无未完成门禁改写为通过。**M3-03 在以上明确兼容及未实际发布边界内通过，累计21/30项（70%）。** 进入M3-04，生成器用已验证固定包取代复制公共源码，并验证 A↔B 互装、C 同时加载，权限系统仍最后接入。
