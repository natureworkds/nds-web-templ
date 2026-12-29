# 当前实施状态

## 2026-12-29 · 生成器专项最终本地验收

三平台原生验证、完整统一 `test:scaffold:release` 18/18 退出0，原44/44、额外9、冷/热15及九独立工程；双插件100轮2.15MiB低于4MiB。V2.2最终手册、16张图、1634条固定测试源码索引及完整实践材料已经重建并实际验证。参阅 [最终报告](../verification/v3-scaffold-final-20261229.md)。专项27项以最终归档校验及交付记录为准；最终测试源码0a56b23b，原迁移分支及阶段远端2cefb1ac不变，未推送最终增量、未正式发布、真实IAM M4-04/G4暂缓。

## 2026-12-29 · S5-03 macOS 原生验收通过（24/27）

macOS 27.3 arm64 原生 Chrome159/Safari27.3 三产品、互装、纯插件、12 AE、窄屏真实操作与产物字节验证通过；97单测、10治理、9发布策略通过。S6 最终综合门禁/手册/交付继续，真实 IAM 暂缓。见 [Mac 原生验收报告](../verification/v3-scaffold-s5-macos-20261229.md)。

## 2026-12-29 · Safari 原生验收准备（仍 23/27）

补充原生 Safari WebDriver 测试入口与三产品预览、开发探针，Linux Chromium 准备复验及驱动单测通过；仅验证测试逻辑，不替代原生 Safari。待 Mac 连接后执行真实 Chrome/Safari、纯插件/互装及最终门禁。见 [Safari 补验准备与实证](../verification/v3-scaffold-safari-preparation-20261229.md)。

## 2026-12-29 · 生成器专项 S5 阶段交付（23/27）

Linux/Windows 原生与本地统一门禁通过，原有44/44、9个独立生成工程、六布局与互装复验通过。macOS 原生 Chrome/Safari 未验，S6-01/02/03 依赖其最终验收，保留阶段交付性质。按负责人授权，将完整源码和 [V2.2 手册、图册与实践材料](../development/v3-handbook-v2.2/README.md) 纳入独立分支 `fix/v3-scaffold-hardening`，不合并或覆盖原迁移分支，不启动托管 CI 或发布 registry。真实 IAM M4-04/G4 暂缓。见 [阶段报告](../verification/v3-scaffold-stage-delivery-20261229.md)。

## 2026-12-29 · 生成器专项 S3（15/27）

完整候选保留 v9 十包原字节，新独立 app/plugin 锁与生成输入指纹、catalog 绑定。冷缓存首次 frozen 实际下载752/131，热缓存 offline、类型、真实 SPA/remote构建、安装直接44/11及归档文件329/7、锁字节不变；七类篡改拒绝，96单测/7发布/10治理通过。详见 [S3 报告](../verification/v3-scaffold-s3-20261229.md)。S4综合回归待执行；无远端推送、发布、托管CI或真实IAM。


## 2026-12-29 · 生成器专项 S2（11/27）

实际生成 Admin 根、Hybrid /portal、纯插件独立调试；冻结离线安装、类型、构建、真实预览 JS MIME/深链/刷新和 CSS/SFC HMR/事件/mock 动作均通过，无页面错误。暂存生成、受控源文件、目标不覆盖及危险输入负例通过；96单测/10治理/类型通过。详见 [S2 报告](../verification/v3-scaffold-s2-20261229.md)。进入 S3 固定锁模板封装，尚未形成新候选或实际推送、发布；真实 IAM 继续暂停。


## 2026-12-29 · 生成器专项 S0/S1（7/27）

独立整改分支基于迁移提交 85252e29，10 个 v9 包和 SBOM 原摘要、根 lock 不变。S0 基线、S1 SFC/CSS 类型和统一产物清单完成：真实纯插件与生成应用构建、相对/绝对远程、普通 Vue 宿主、真实样式/资源/动作、部分样式失败回滚和卸载、95 单测/10 治理/主仓类型与构建通过。详见 [S0/S1 专项报告](../verification/v3-scaffold-s0-s1-20261229.md)。余下 S2–S6 尚待验证；真实 IAM M4-04/G4 仍暂停，未推送、发布或启用托管 CI。


## 2026-12-28 · Monorepo 本地成果交接；真实 IAM 暂缓

项目负责人明确决定暂不推进真实权限系统联调，并授权将当前迁移历次提交推送远端。M4-03 本地候选及证据已完成；仍为 **28/30（93.3%）**：M4-04 暂缓且未验收，G4 未开始且未验收。现有 demo/受控 mock 仅证明本地授权合同、操作与数据拒绝链及插件会话隔离，不代表真实企业 IAM 或生产数据权限可用。保留 [联调准备清单](../development/v3-iam-integration-checklist.md) 作为后续恢复入口；未经另行明确要求，不启动真实联调、实际 registry 发布或生产变更。源码历史推送目标为当前迁移分支 `migration/monorepo-v3`，不自动合并原 `feat/v3-rebuild` 分支。

## 2026-12-28 · Monorepo M4-03 统一操作、服务、插件AI及账号资源生命周期

最终产品源 e8434c1，候选 v9 封装源 d3953c7；44/44 最终门禁通过，95单测/7发布/10治理。十包与 v8 全部归档字节相同，六独立生成同lock，真实受管 A↔B、根/B 各8业务API（4×403）与19授权快照；根100轮+1.18MiB、C双100轮+2.05MiB，原官方主题/89rail/74tabs/80品牌/20跨壳/60导航和回退均通过。三处实证修复：独立Screen默认、远程撤权过期epoch回退、旧基线切换账号资源竞态。根与生成B慢资源请求1/创建Blob0。 [M4-03报告](../verification/v3-monorepo-m4-access-operations-20261228.md)。28/30项（93.3%）；未推送/发布，M4-04/G4等待真实IAM环境。

## 2026-12-28 · Monorepo M4-02 授权路由、菜单与会话生命周期

最终源2964a73；十包实际v6候选，六独立生成工程同lock、A↔B/C双插件100轮+2.11MiB、根100轮+1.13MiB、真实受控IAM六布局/隐藏详情/非Admin/iframe外链/撤权/Tabs/同账号跨租户均通过。87单测7发布10治理、原产品60导航/官方主题与固定标签回归、原版回退通过。v5非法图标导致演示会话失效经实际复现后修复，v6根和生成资源矩阵通过。 [M4-02报告](../verification/v3-monorepo-m4-access-navigation-20261228.md)。27/30项，进入M4-03操作与数据权限；真实IAM、私服与生产CDN未验。

## 2026-12-28 · Monorepo M4-01 独立 Access 授权契约

实现源a06be08；独立零运行时依赖 Access 包、稳定资源ID、深冻结快照、统一 epoch 失败关闭、两模拟Adapter。实际候选独立安装、冻结、严格类型与Node22/24各9项授权合同；81单测、7发布策略、10治理、宿主构建/Chrome M1通过。G3九包未变且原候选校验通过。[M4-01报告](../verification/v3-monorepo-m4-access-contract-20261228.md)。26/30项，进入M4-02；未接入真实IAM。

## 2026-12-28 · Monorepo G3 框架本地交付综合验收

综合审核27422ad；实际九包源2b1c255。前24项完成报告/提交、全部候选摘要与源码锁、九包DAG和实际六工程相同lock、互装/长期/资源/独立Screen/实际回退证据交叉确认。发布流程和[新手/三方接入手册](../development/v3-framework-consumer-guide.md)已固化。[G3报告](../verification/v3-monorepo-g3-20261228.md)。25/30项，进入M4-01授权契约。真私服、生产CDN及原生跨平台尚未验证，真实权限未接入。

## 2026-12-28 · Monorepo M3-06 独立远程资源与降级

证据提交64b08c0，产品与九包v4源仍2b1c255。相同固定归档普通Vue/Vite、实际生成A/B/D在/portal两来源、真实资源版本缓存/账号迟到取消/字体释放、9种网络/内容错误本地回退、72真实几何及Screen/Blank请求0；根路径资源与事务、72单测10治理全过。[M3-06报告](../verification/v3-monorepo-m3-resources-20261228.md)。24/30项，进入G3。mock CDN仅本地证据，不宣称真实生产CDN或私服发布。

## 2026-12-28 · Monorepo M3-05 实际候选全矩阵与长周期验证

同一未发布v4九包（源2b1c255），证据提交95d36de。Node22/24双Zod与普通Vue/Vite/NDS、六类独立Shell/主题出口、三产品与第三方插件真实归档消费通过；根20/100轮净增0.18/0.63 MiB，C同一真实双插件100轮净增1.33 MiB、动作/样式/实例无残留，均小于4 MiB。72单测10治理、原版回退通过。[M3-05本地报告](../verification/v3-monorepo-m3-rc-20261228.md)。23/30项，进入M3-06。真实私服未授权、Windows离线且Mac未连接，不宣称registry或原生跨平台通过。

## 2026-12-28 · Monorepo M3-04 固定包生成与独立系统互装

产品候选 2b1c255，证据985beeb/6cd88b3。V3生成器从同一真实九包候选生成，无公共包source/工作区链接；六独立工程首次/冻结/类型/构建、锁SHA相同。A供水/B GIS双向互装、C同时装配、D Screen 真实深链，实际五共享/宿主AE/主题/动作/错误升级/样式与冲突拒绝、宿主产物不变通过。相对manifest从其自身地址解析、活动图防环和样式失败清理已验证，72单测10治理及72/60、官方全量、独立产品和原版回退通过。[M3-04报告](../verification/v3-monorepo-m3-scaffold-20261228.md)。22/30项，进入M3-05；未推送/发包、权限最后。

## 2026-12-28 · Monorepo M3-03 独立版本与候选发包

产品候选 1a1f897，证据修订54e225c。实际Changesets3.2.0固定主题三包/其余独立版本，六真实Git隔离计划/版本夹具通过；九包tgz/SBOM、摘要及实际同批独立NDS安装冻结/浏览器/原生消费通过。推荐弹层真实快速重开312次、官方滑块30次、轨道动画和实际持久化门禁复验，完整官方、72/60、独立产品图、生成与原版回退均通过。见 [M3-03实测](../verification/v3-monorepo-m3-release-20261228.md)。21/30项（70%），进入M3-04。九包仅内部候选，不实际发包、推送或真实权限接入。

## 2026-12-28 · Monorepo M3-02 可复用宿主运行时

产品提交 7f04ddf7。通用插件事务、动作/确认/上下文实际提取为 Platform Runtime，根宿主保留 AE/启动顺序与五共享。普通 Vue 与 NDS 两个真实宿主、6包独立实际安装、动态远程插件5+实际Pinia指针一致及回滚/卸载通过，66单测10治理、72/60资源导航、全部主题与Screen、独立生成冻结/原版回退通过。TDesign/Icons上游352严格声明诊断保留，Platform无UI严格Zod3/4通过。见 [M3-02实测](../verification/v3-monorepo-m3-platform-20261228.md)。20/30项，进入M3-03；未推送/发布/真实权限接入。

## 2026-12-28 · Monorepo M3-01 五基础包标准化

产品提交 873aa73。utils/hooks/uno-preset/scripts/plugin-sdk 实际ESM和声明、无hoist五archive消费、SDK双Zod/双Node、私有作者CLI关闭旧全仓release、生成第三方插件真实装卸、5包NDS、66单测10治理、72/60/完整主题、Screen及新生成冻结回退通过。锁仅五importer变动；Uno 上游严格声明限制和一次未复现导航原日志保留。见 [M3-01实测](../verification/v3-monorepo-m3-foundation-20261228.md)。19/30项，进入M3-02，未发布、未推送。

## 2026-12-28 · Monorepo G2 主题与Shell独立综合验收

最终产品 c26972e，M2-01至M2-06独立包/视觉/主题/路由/资源/插件等全部门禁通过。四包实际出口及Shell边界复核、9实际宿主截图，详见 [G2综合报告](../verification/v3-monorepo-g2-20261228.md)。18/30项（60%），G2通过，进入M3-01。权限仍demo，未推送发布。

## 2026-12-28 · Monorepo M2-06 Shell资源共享解析

产品提交 c26972e。可选窄资源接口复用Runtime，默认本地，受控Logo与menu语义Blob及currentColor mask，非法URL本地兜底。Hybrid/Admin 72资源几何与60导航、离线/摘要/格式/账号在途释放、插件真实语义与非法URL0请求、66单测10治理、全四包实际独立消费及89/74/80/20、Screen图31/1859、生成/回退均通过。见 [M2-06实测](../verification/v3-monorepo-m2-assets-20261228.md)。17/30项，G2综合审核；未推送发布。

## 2026-12-28 · Monorepo M2-05 六布局与独立Shell联合矩阵

产品提交 2e3bcc3。Hybrid及Admin 60/60组真实可信iframe/外链导航；实际普通Admin/Screen/Blank/Custom各root与portal、历史及刷新；混合水平右键遮挡经公开Popup层级修正，同一反例真实复验。66单测10治理、89/74/80/20、官方/资源/11事务、M5+0.23、Screen图31/1859、实际生成与原版回退通过，见 [M2-05实测](../verification/v3-monorepo-m2-joint-20261228.md)。16/30项，进入M2-06；G2未达、未推送发布。

## 2026-12-27 · Monorepo M2-04 独立Screen/Blank/Custom壳与主题域

产品提交 7d53cdd。实际独立 Screen/Blank 包入口、单一主题owner；Custom可信本地实现，不扩SDK，未知壳拒绝。独立三包普通消费者/portal、Hybrid theme域往返、66单测10治理、89/74/80/20、官方/资源/11事务、M5+0.23、Screen图31/1859禁项0、四包NDS消费、独立生成与原版回退全部通过。两个弹层交互反例、独立Screen重名失败留证后修复复验，见 [M2-04实测](../verification/v3-monorepo-m2-non-admin-20261227.md)。15/30项，进入M2-05，G2未达；未推送发布。

## 2026-12-27 · Monorepo M2-03 通用Admin Shell与可信资源导航

产品提交 01bd209。实际 @nds/shell/admin+CSS 独立UI，无Quasar/Uno/宿主Store/路由/Studio，普通Vue真实六布局/portal，宿主传窄view、品牌/用户、设置动作及Studio slot。配置可信resourceId/linkId，内部iframe route、Tab刷新关闭、CSP阻止未知重定向、新窗口无opener/referrer、无效资源拒绝实际Chrome通过。64单测10治理、官方964/11事务/资源/89/74/80/20稳定性、M5+0.14、Screen图30/1853禁项0且配置frame0请求、四包NDS/生成及旧版本真实回退均通过。原折叠宽度/旧文档链接/首次生成Vite tsconfig失败保留；Shell本地tsconfig修复后18个产物字节完全一致。见 [M2-03实测](../verification/v3-monorepo-m2-admin-20261227.md)。进入M2-04，权限最后，G2未达。未推送、未发布。

## 2026-12-27 · Monorepo M2-02 独立布局控制器

产品提交 9501f41。纯 LayoutSettings 与可选Vue controller 复用同一个 host settings adapter/StyleConfig；窄屏、rail、tabs/首页和抽屉为运行期状态；14旧设置归一化等价，59单测10治理、11事务、实际无Vue及Vue controller tarball、四包NDS消费、官方964/全部稳定性/M5+0.18MiB、真实Screen图/生成/portal与原版双向回退均通过。锁初次解析非计划漂移已还原，只保留新增Shell Vue importer3行，同精确锁33项门禁通过。见 [M2-02实测](../verification/v3-monorepo-m2-controller-20261227.md)。进入M2-03，G2未达，仍未推送或发布。

## 2026-12-27 · Monorepo M2-01 六布局与导航契约

产品提交 5a9619a。私有 @nds/shell 纯 layout/navigation，264切片/4树与实际G1 100%等价，NavTarget 严格区分 route/iframe/external；当前宿主只执行内部路由，外链与iframe实际执行归M2-03/05，权限最终M4。独立Shell真实tgz与三负类型、四包NDS实际消费/portal菜单点击/42/返回、54单测10治理、全部既有官方/资源与11事务、完整稳定性、M5+0.23MiB、Screen实际图禁项0、生成工程通过。首次三包夹具失败原日志保留并扩展四包；见 [M2-01实测](../verification/v3-monorepo-m2-nav-20261227.md)。G2尚未达到，进入M2-02。未推送未发布。

## 2026-12-27 · Monorepo M1-05/G1 主题独立验收

产品提交 64fdd7e。资源本地默认零远程，受控远程图标/字体加载、8类图片故障+字体完整性失败回退、账号取消与 Screen/Blank 零请求；50单测/10治理、官方964、三真实pack及NDS消费、11事务、89/74/80/20稳定性、M5+0.17MiB、真实Screen图及仓库外生成/portal通过。原始 f5560e61 独立生产构建、同源 old→new→old→new 实际回退保留设置，旧版需同时回退config。原失败均保留。详见 [G1验收](../verification/v3-monorepo-m1-assets-20261227.md)。主题独立阶段完成，进入 M2-01；未推送、未发布。

## 2026-12-27 · Monorepo M1-04 独立消费/产品边界门禁

产品提交 8ccd3e75。实际 Screen 构建图 Core 编译/运行时禁项及 Admin shell/store/路由、Studio、结构 CSS 归零（基线真实图负对照拒绝）；独立 Screen/Blank、深链/前后历史/弹层/插件上下文实测通过。官方工具与 oracle/例外迁入 Core；真实 Screen8项适配检查；Node、普通Vue及实际 NDS Hybrid 三包 tgz 消费和生成 Screen 图硬门禁、46单测10治理、11事务/全量既有/官方964/28/54/稳定性/M5-20净增0.17MiB全部通过。详见 [M1-04实测](../verification/v3-monorepo-m1-screen-20261227.md)。G1待M1-05资源，未推送未发布。

## 2026-12-27 · Monorepo M1-03 Studio 门禁

私有 `@nds/theme-studio@1.0.0-rc.1` 独立双入口与 CSS/声明已完成，产品提交 346a72bd；Runtime 统一窄编辑端口，宿主接收设置事件，脱后台 Store。真实三包/Vite普通Vue消费、官方964/28/54、11主题事务、46单测10治理、完整稳定性89/74/80/20轮、M5-20净增0.23MiB、独立产品与生成Screen通过。首次空目录安装发现上层Quasar tsconfig 依赖，包内配置修复后25份 dist 文件摘要一致，全新目录重测通过。见 [M1-03实测](../verification/v3-monorepo-m1-studio-20261227.md)。G1尚未达，进入M1-04真实依赖图/完整消费；未推送未发布。

## 2026-12-27 · Monorepo M1-02 Runtime 门禁

私有 `@nds/theme-runtime@1.0.0-rc.1` 已独立候选打包，产品提交 948e89e5；真实双标签事务11/11、新旧scope、失败与dispose；Runtime/Core 实际包消费、46单测/10治理、官方964、六布局89/74/80及20轮、M5-20净增0.16MiB、独立Admin/Screen与仓库外生成大屏均通过。两次稳定性夹具失败原始记录保留，保持精确断言第三轮完整实测通过。详见 [M1-02实测](../verification/v3-monorepo-m1-runtime-20261227.md) 与 [主题事务知识](../knowledge/v3-theme-runtime.md)。无Web Locks只承诺单标签，G1尚未达到，进入M1-03 Studio；未推送未发布。

## 2026-12-27 · Monorepo M1-01 Core 门禁

纯 `@nds/theme-core@1.0.0-rc.1` 已独立候选打包，产品提交 14556035；Node22/24干净消费、24 Token/36文件基线摘要等价、42单测、10治理、完整官方964根Token/主题UI、六布局89/74/80与20轮、M5-20、仓库外生成/portal大屏实际通过，原动画竞态失败保留并定向复验24/24。详见 [M1-01实测](../verification/v3-monorepo-m1-core-20261227.md)。V1.4 增补 Shell 独立域。仅 M1-01完成，继续 M1-02 Runtime/双Tab，G1未达到，不推送不发布。

## 2026-12-27 · Monorepo 渐进式迁移（P0）

按已确认的 [V1.4 实施方案](v3-monorepo-migration-plan.md) 与 [30 项任务/门禁台账](v3-monorepo-migration-ledger.csv) 逐步迁移，先主题、再 Shell、再独立发包验证、最后权限接入。新增本地优先、远程可选及失败降级资源契约。基线 f5560e61，独立候选工作树；G0 已通过：Linux 冻结安装、41 单测、10 治理、生产/插件构建、既有 M1–M4、官方/主题完整、六布局与产品矩阵、M5 20 轮，详见 [P0 实测](../verification/v3-monorepo-p0-20261227.md)。真实基线双标签覆盖反例登记 M1-02；先进入 M1-01 Core。未推送或发布。

## 2026-12-26 · 主题文件与编辑事务

按[分阶段整改](./v3-theme-file-workflow-20261226.md)统一底部主题文件和恢复默认，右侧仅编辑、撤销、保存。第一阶段15项主题单测通过；第二阶段54组文件入口、实际下载/导入、账号隔离与28组官方推荐对照通过。最终生产构建、类型、41/41单测、10/10治理及硬门禁、完整主题工作室均通过；稳定性首轮89/74通过、旧路径观测异常保留，随后同一产物按真实浏览器路径串行复验剩余原流程，全部六布局与20轮、页面异常0。独立 Admin/Screen 构建和浏览器产品矩阵通过，Screen 不含主题编辑及文件入口资产；最终已验收，待按用户授权快进推送。

## 2026-12-26 · 官方推荐主题面板

基于已推送7c70f326，实际测得裸 h4 34px、卡片102×106/108px及腾讯云9.6px标签。官方1.3.0为工具条一体式展开。按[官方对照与整改](./v3-theme-preset-dock-20261226.md)抽取独立推荐区，恢复14/22px标题、90×96px卡片、78×62px色块、选中角标和稳定编辑器排版；保留 NDS 草稿预览及保存/取消。28组官方实测对照、拖动与键盘、刷新存储通过，生产构建、类型、37单测、10治理测试与硬门禁通过；完整主题工作室四态964根Token零漂移，20轮及大屏隔离通过。稳定性首轮89导航轨和74标签滚动通过，侧栏折叠瞬态宽度超时保留；同一最终产物串行独立复验未完成的原稳定性所有检查退出0（官方尺寸、80品牌几何、六布局、20轮与大屏隔离），最终零页面异常，未推送。

## 2026-12-26 · 六布局导航轨、品牌与菜单尺寸复核

基于已推送的 7eb8c63d，先检查六种布局、两官方预设、明暗及隐藏顶栏48组实际浏览器基线。双列与混合水平共享一级导航轨缺失图标、菜单纵向几何不一致、品牌归属问题。按[整改与官方依据](./v3-dual-navigation-20261226.md)统一一级图标、完整辅助名称、可选显示名称、主题行高/间距、单品牌、模块标题、深色选中态及内置/插件图标语义；另外四种布局保留各自官方导航结构。最终同一 Linux 生产产物分段完成全部稳定性检查：89 组导航轨/官方侧栏联动、74 组标签滚动、80 组品牌/图标、两官方预设独立 CSS 几何、六布局导航及插件装卸、20 轮主题往返与大屏隔离均通过，零页面异常。构建、类型、37/37 单测、10/10治理及治理硬门禁通过；未执行 Windows/macOS、远端CI及推送。


## 2026-12-26 · 固定多标签栏

基于已推送的 `d5c5c4f`。启用「使用多标签页」后，原版长页面滚动 320px，标签栏从顶栏下方的 56px 移到视口外 -264px。参照 [官方 Starter LayoutContent](https://github.com/Tencent/tdesign-vue-next-starter/blob/22589d1b8726586e09f911ea8fa778cbc54b7aba/src/layouts/components/LayoutContent.vue) 的 sticky 定位；官方内容区自身滚动，而 NDS 保留窗口滚动与独立的固定顶栏选项，因此偏移采用 `--nds-header-height`（固定顶栏），否则吸附到视口顶部。标签栏宽度随内容列变化，层级低于顶栏；没有修改路由、拖拽、关闭标签、全局滚动或大屏。

在 Linux x64 / Node 22.22.2 / pnpm 10.29.2 / Chrome for Testing Headless Shell 156.0.8078.4 中，从仓库根目录运行 `pnpm build`、`pnpm test:theme:stability`。[新增回归](../../tests/e2e/admin-tabs-scroll.mjs)先通过实际设置开关启用多标签，再打开第二页并切回长仪表盘。基线失败（-264 ≠ 56），修复后 74 组滚动检查通过：六布局 × 两预设 × 明暗 × 固定/滚动/隐藏顶栏共 72 组，另验证窄屏和滚动时调整主题高度；检查页面底部、侧栏状态、标签宽度、可点击性和禁用无残留。完整主题稳定性回归通过（80 组品牌与导航图标、六布局导航、20 轮主题往返、大屏助手主题隔离、零页面异常），类型检查、36 项单元测试、10 项治理测试及治理硬门禁均通过。Windows/macOS 本机、托管 CI 未执行。


## 2026-12-25 · 官方依赖同步与跨产品主题整改

基于远端 815be02，按[官方主题升级与产品域契约](../knowledge/v3-theme-upstream-upgrade.md)实施。官方包 1.3.0、组件库 1.21.1、色板 1.6.0 精确锁定；发行包真实挂件提取四态 964 根 Token 与已冻结基线零漂移，额外组件规则零漂移。默认保留输入、字号和显式行高解耦、旧配置迁移、大屏独立语义映射均已实现。本轮主题候选已完成官方实际操作序列、六布局和三产品复验，最终 d5c5c4f 已于 2026-12-26 快进推送；自动触发的 Quality 运行已取消，配置保留。

## 2026-12-25 · 修复侧栏自动展开和缩进

在 1121 × 908 的 Chrome 中复现。原先切换页面会把所有顶层分组重新加入展开列表，腾讯云主题还把各层左内边距统一覆盖成 20px。

- 参照 [Starter SideNav](https://github.com/Tencent/tdesign-vue-next-starter/blob/main/src/layouts/components/SideNav.vue)，进入页面时仅补齐当前分支。关闭「自动收起其他菜单」时保留手动展开的分支，开启后只展开当前路径。打开四级页面，手动展开并收起「业务插件」，再点击「概览仪表盘」，业务插件应保持收起。
- 在仓库根目录执行 `pnpm build` 和 `pnpm test:theme:stability`。[对照测试](../../tests/e2e/admin-shell-parity.mjs)同时加载 TDesign Vue Next 1.21.1 与官方预设 CSS，实测默认主题一至四级左内边距为 16、44、60、76px，腾讯云为 20、44、60、76px，明暗模式一致。该数值不含图标和外部留白。分割布局从侧栏第一层重新计算。将腾讯云 `--td-size-7` 改为 24px 后，二至四级仍为 44、60、76px。

## 2026-12-25 · 六布局多级菜单回归

在 macOS、Node 22.22.2、本机 Chrome 上，对比远端基线 `54c43634`。在仓库根目录先运行 `pnpm build`，再运行 `pnpm test:theme:stability`。日志应包含六条 Navigation passed 和腾讯云浅色、深色两条 four-level menu passed。

- [导航测试](../../tests/admin-navigation.mjs)在六种布局下逐级点击三级和四级页面，检查地址、刷新恢复和菜单选中状态。[外壳测试](../../tests/e2e/admin-shell-parity.mjs)用官方导出样式作为对照，验证腾讯云明暗模式下四级直链的顶栏、侧栏和双栏填色。另在本地开发服务验证了隐藏顶栏、混合布局关闭分割及折叠侧栏的多级导航。
- [3.0 持续集成](../../.github/workflows/quality.yml)的类型、34 项单元测试、10 项治理测试、治理检查、主应用和插件构建、M1 至 M4、主题工作室、主题稳定性及 M5 20 轮压力测试通过。另通过 M5 100 轮、独立中后台与大屏矩阵、生成大屏 /portal 深链验证。生成工程复用本地依赖，未验证全新安装。首次并行构建时类型检查出现 4 条隐式 any，构建后独立复跑通过。
- 范围外的存量问题仍可在基线复现。全仓 `pnpm lint` 的 170 条 Oxlint 诊断按文件、规则与消息比对无新增。额外运行 `node --import tsx --test tests/*.test.mjs tests/ui-primitives.test.ts`，基线和当前均为 15 通过、2 失败，分别为旧目录覆盖测试的 src/ui-libs 未登记和旧水印模块缺失。未恢复旧版 UI 依赖。

### 工作台多级菜单测试入口

- 工作台 → 多级菜单 → [三级页面](../../src/pages/workspace/menu-demo.vue)（`/workspace/menu/level-3`），或继续展开「三级菜单」进入四级页面（`/workspace/menu/level-4`）。
- 本地 Chrome 在 1121 × 908 下验证六种布局的两级入口、刷新和选中状态。腾讯云浅色侧栏开启手风琴时，四级页面填色为 #006EFF，三个展开的祖先标题均透明。回归入口见 [verifyNestedMenu](../../tests/admin-navigation.mjs)。

## 2026-12-25 · 腾讯云菜单父子选中状态

在 [Starter 0.14.0 官方演示](https://tdesign.tencent.com/starter/vue-next/dashboard/base)选择腾讯云预设，切换布局后读取浏览器计算样式。按[官方菜单结构](https://github.com/Tencent/tdesign-vue-next-starter/blob/22589d1b8726586e09f911ea8fa778cbc54b7aba/src/layouts/components/MenuContent.vue)区分分组与子项。上一轮只检查侧栏子项，未检查父项的填充。

| 官方模式 | 实测结果 | 本工程对应处理 |
| --- | --- | --- |
| 左侧、混合不分割 | 展开时父项透明，显示分组底色。浅色下为 #F3F4F7，子项为 #006EFF。深色侧栏同样只有子项填蓝 | side、未分割的 mix 和 mix-vertical，以及隐藏顶栏后的完整侧栏 |
| 收起当前分组或折叠侧栏 | 仍可见的一级入口填蓝 | 保留父级路由激活状态 |
| 顶部弹层 | 一级入口和弹层当前子项都填蓝 | top 及 mix-horizontal 顶栏 |
| 混合分割 | 顶部一级与侧栏子项都填蓝 | 分割的 mix 和 mix-vertical。双列窄轨是本工程扩展，也保留独立的分组高亮 |

[主题样式编译](../../packages/theme-core/src/admin-css.ts)仅在后台运行时对两条通用选中规则排除未折叠侧栏里的展开项。保留原始预设、官方导出和路由状态。全局深色仍沿用本工程的强制深色侧栏策略。仓库根目录依次运行 `pnpm build` 和 `pnpm test:theme:stability`，由[父子状态断言](../../tests/e2e/admin-shell-parity.mjs)核对父项背景、子项激活、切换分组、折叠、分割和隐藏顶栏。

## 2026-12-25 · 腾讯云一级菜单填充与自定义外壳

以 54c43634 为基线，保留混合布局搜索框对齐。macOS Chrome 下，[新增回归](../../tests/e2e/admin-shell-parity.mjs)独立加载安装版本的 TDesign 样式和[官方导出](../../packages/theme-core/oracle/README.md)，覆盖两套主题、两种明暗模式、六种布局。默认主题的顶栏、顶部选中项和侧栏折叠宽度分别为 56、32、64px，腾讯云为 48、48、56px。顶部选中区域上下均无空隙。自定义高度 52px 时已验证固定、半滚出、完全滚出和隐藏顶栏的侧栏边界。双列窄轨属于 NDS 扩展，按相邻菜单的选中行对齐。

复测时首次读取对照页动画中的旧高度，仅关闭对照页过渡，再跑 `pnpm test:theme:stability` 通过。主题工作室另有一次缩放后的工具条边界断言失败，保留原边界断言并等待浏览器更新布局，复跑通过。M1–M4、M5 的 20 轮和 100 轮、独立产品和生成大屏子路径检查通过。上述对照范围限于菜单和外壳，不代表整页像素比对。

## 2026-12-25 · 插件回滚、动作重试与脚手架联合复测

基线为 feat/v3-rebuild 的 a3fbf889 加本轮运行时和脚手架改动。macOS、Node 22.22.2、pnpm 10.29.2、Chrome 159.0.8154.113。下方 12 月 20 日的记录和仓库根目录的三份方案、审核文档保留当时的结论。

- 在独立副本按锁文件安装依赖，执行 [README](../../README.md) 中的类型检查、单测、治理检查、双构建及 M1–M5。单测 33/33，治理测试 10/10，M1–M4 通过。M5 的 20 轮和 100 轮堆净增分别为 0.22 和 0.55 MiB，均低于 4 MiB 门槛。
- 主题工作室和稳定性测试通过，覆盖 80 组图标与品牌几何、六布局导航及 20 轮主题往返。按[产品隔离说明](./v3-admin-theme-studio-20261224.md)分别验证 admin、screen 及仓库外生成的 /portal 大屏应用，全部通过。首次搬移构建产物时临时日志和目录同名，分开存放后通过。
- 从仓库根目录运行 `pnpm scaffold:plugin --dir /tmp/audit-gis --id audit-gis`，目标需为空目录。在生成目录执行 `pnpm install`、`pnpm typecheck`、`NDS_PLUGIN_BASE=http://127.0.0.1:19541/ pnpm build`。本轮使用仓库外临时目录，核对了 manifest.json 与 remoteEntry.js 的完整性摘要。另用临时浏览器脚本连接生产构建的宿主，成功加载 audit-gis@1.0.0，调用 audit-gis.ping 返回 health-check，进入 /audit-gis/view，卸载后回到仪表盘，菜单及动作清除，宿主产物校验值不变。
- 以上为本机回归。Windows、托管 CI 和真实后端联调未在本轮验证。

## 2026-12-25 · 顶部菜单分组图标

[官方对照与整改](./v3-top-menu-icons-20261225.md)：根据官方公开菜单 icon 插槽统一顶栏和侧栏图标；不改变 NDS 动态插件路由、布局语义及大屏主题边界。

## 2026-12-25 · 主题工作室用户反馈累计整改

[恢复与复验](./v3-theme-feedback-recovery-20261225.md)：CI 调色弹层、底部操作区主题联动、六布局品牌标识及导航图标，基于已推送 ecc48de 恢复重新验收；964 项官方 Token、80 组几何、六布局和 20 轮稳定性均通过，远端 CI 待单独核对。

## 2026-12-24 · 官方主题生成器完整对照整改

按用户确认的官方 50 项复核清单推进 v2；当前候选保留三产品边界。详细内容及验收状态见[整改与验证](./v3-theme-official-parity-20261224.md)。

## 2026-12-24 · 中后台主题工作室首版实施

[实施与验收说明](./v3-admin-theme-studio-20261224.md)：版本化 profile、五大参数面板、明暗 CSS 和 JSON 导出、原子本地存储及大屏隔离；本轮验证见对应记录。

## 2026-12-24 · 中后台与大屏主题体系

用户已认可中后台使用完整主题配置、大屏保持独立固定主题。先归档 v1.1 与[调研和隔离证据](../knowledge/v3-theme-generator-study-20261224.md)，再按该方案实施；本次归档不代表主题工作室已集成。

## 2026-12-24 · 用户复核反馈修正

修正全局深色对侧栏/双列窄轨的视觉联动，保留浅色模式独立侧栏主题；移除顶栏重复折叠按钮，仅保留侧栏底部操作。见[对齐复核 v1.1](./v3-tdesign-starter-parity-20261224.md)。

## 2026-12-24 · 中后台 Starter 参数及视觉对齐候选

对照官方 0.14.0 源码及实际 feat/v3-rebuild 基线，修正默认参数、在线品牌色阶、侧栏独立主题、配置抽屉、菜单/标签与仪表盘。Linux x64 固定工具链上双构建、21/21 单测、M1–M4、主题专项六布局/20 次往返、M5 20/100 轮及独立 /portal 应用验证通过。变更范围、运行与验收边界见[本轮对齐复核](./v3-tdesign-starter-parity-20261224.md)；未经相应平台实测不标记为全平台签收。

## 2026-12-23 · NDS 3.0 六布局导航整改

本期在 macOS 独立副本通过六种布局菜单、动态详情、隐藏顶栏、插件装卸及主题稳定性回归。运行步骤与平台边界见[导航复验报告](./v3-tdesign-starter-restoration-navigation-review.md)。Windows 和托管 CI 需按交付提交独立验证。

## 3.0 升级 · 复核反例（88788b01）与脚手架独立构建整改完成（2026-12-20）

对照复核报告 `nds-web-templ-3.0整改复核-88788b01.md` 完成独立研判并修复 3 项代码侧高优缺陷：
1. **插件升级后段回滚完整化**：`ActionDispatcher.registerAction`、`BlockRegistry.registerBlock`、`ContextHub.registerProvider` 均改为返回逐项撤销闭包（精准恢复被覆盖的旧实例条目或删除新增条目），`ContextHub` 补齐跨插件冲突校验；`PluginHost` 逐条压入 `commitRollback` 并同步恢复/清理 `actionOwners`/`blockOwners`（含成功升级后已移除旧动作的所有权清理）。
2. **同步异常重试一致性**：`ActionDispatcher.invokeValidated` 在幂等调用时先挂入 `inFlightMap` 再通过微任务启动 `handler`，根治同步抛错导致 `finally` 早于 `inFlightMap.set` 执行的永久在途残留问题，同步抛错与异步拒绝重试语义一致。
3. **脚手架仓库外独立构建闭环**：修复 `tools/create/plugin-scaffold.mjs`（锁 `packageManager: pnpm@10.29.2`、补齐 `devDependencies`、内置 vendored `vendor/plugin-sdk`、配置 `playground/index.html` 入口与 `NDS_PLUGIN_BASE`）与 `tools/create/app-scaffold.mjs`（完整拷贝 `build/`、`src/`、`packages/plugin-sdk`、`patches/@quasar__app-vite@3.10.2.patch`、`vendor/nds-request-api-3.0.0-rc.1.tgz` 与 `pnpm-workspace.yaml` 并补全真实依赖）。

**本轮已验证（macOS arm64 · Node 22.22.2 · pnpm 10.29.2 · Chrome）**：
- 根仓：`typecheck:sdk`、`typecheck`、`test:unit`（18/18，含 2 条新增复核回归用例）、`check:governance`、`build`、`build:plugin`、`test:m1:e2e`–`test:m4:e2e`、`test:m5:stress:ci`（20 轮净增 `+0.18 MiB`，零 `pageErrors`）全部通过。
- 仓库外空目录（`/tmp/nds-scaffold-verify`）：`scaffold:plugin` 与 `scaffold:app` 均完成独立 `pnpm install`（零借用仓内 `node_modules`）、`pnpm typecheck`、`pnpm build`（应用含 `pnpm build:plugin`），并在 Chrome 预览外部应用宿主时成功远程热装载外部插件、执行 `ext-gis.ping`、渲染 `/ext-gis/view` 并干净卸载（零 `pageErrors`）。

**尚未验证 / 发布前置门禁（维持独立边界，未宣称通过）**：
- `src/ai/engine.ts` 接入真实 AE SSE 传输、真实 SSO 身份/刷新与后端业务重放校验（通过前维持生产 AI 写入限制）；
- Windows 11 原生空目录脚手架复跑与 Edge 通道回归、3.0 HTTP/SSE/WS 联合 RL30 压测、托管 GitHub Actions CI 实跑。

## 3.0 升级 · Windows 11 原生验证交接回填（2026-12-20）

已在本机 Windows 11（`26H2` Build `26300.10251`、Node `v22.22.2`、pnpm `10.29.2`、Chrome `159.0.8154.108`）对 `feat/v3-rebuild`（`db4834208418528f10944df25b6d9cfe3a595317`）完成原生验证：根仓 12 项门禁一次全绿，包括 `pnpm install --frozen-lockfile`、`typecheck:sdk`、`typecheck`、`test:unit`（16/16）、`check:governance`（清理从旧分支切换残留的 `packages/color/node_modules` 与 `packages/materials/node_modules` 后通过）、`@quasar/app-vite@3.10.2`（含 `patches/`）+ `vite@8.3.4` + `@module-federation/vite@1.26.1` 下 `pnpm build` 与 `pnpm build:plugin` 一次通过、`test:m1:e2e`–`test:m4:e2e` 全绿且零 `pageErrors`、`test:m5:stress:release`（10 轮预热 + 100 轮装卸，`warmupHeapMiB=6.8`、`finalHeapMiB=7.51`、`deltaMiB=0.71 <= 4 MiB`、零残余 `<link>`/动作句柄）。另抽测空目录脚手架 `scaffold:plugin` 与 `scaffold:app`：生成阶段均通过，但独立空目录安装/构建暴露脚手架自身缺口（未锁 `packageManager`、`scaffold:plugin` 缺 `devDependencies` 且 `@nds/plugin-sdk@^3.0.0` 未发布 404、`scaffold:app` 仅拷贝 14 文件导致 `quasar.config.ts` 报缺 `./build/config/proxy` 且未继承 `patches/`）。不修改既有 macOS 记录；脚手架独立构建修复、Edge 通道、3.0 RL30 与托管 CI 仍待补验。详见 [Windows 11 原生验证报告](../verification/v3-windows-validation-20261220.md)。

## 3.0 升级 · 三方走查评审整改复核完成（2026-12-20）

已按三方架构师审核报告（5 项 P0 + 2 项发布阻断 + M0/M3 补充项）完成三波整改并同提交复测通过：修复 `PluginHost` 提交阶段路由半写回滚与旧实例 `deactivate` 隔离、落地真实 SemVer 版本校验与 fail-closed 远程前置准入、修复 `ActionDispatcher` 并发同 `callId` 双次执行、`src/plugin-export.ts` 统一导出同一个 `demoMapPlugin` 跑通三模式、插件请求接通 `nds-request-api-ae` 受管客户端、接入 `authStore` 与模拟模型服务端白名单脱敏断言、更新 `quality.yml` 与 `app-scaffold.mjs`、补测 M0 真不相交冲突 `~3.4.0` 及 M3 `router.getRoutes()` 动态派生菜单。macOS 全量 16/16 单测与 M0–M5 E2E（含 100 轮压测 `+0.50 MiB`）全绿；Windows 原生、3.0 RL30 联合压测与远端 CI 实跑仍为发布前置待验项。详见 [整改复核报告](../verification/v3-review-remediation-20261220.md)。

## 3.0 升级 · M5 规范固化、脚手架与 100 轮压测基线完成（2026-12-20）

已在分支 `feat/v3-rebuild` 完成 M0–M5 全阶段实施与 macOS 端全量 11 项门禁验收：交付 3.0 插件/应用脚手架（`tools/create/plugin-scaffold.mjs`、`app-scaffold.mjs`），在 100 轮动态装卸压测中定位并根治了 `remote-loader.ts` 随机 query 导致的 ESM Module Map 线性泄漏（100 轮堆内存净增从 `12.23 MiB` 降至 `0.46 MiB`，零残余 `<link>` 与动作句柄），更新 3.0 `README.md`。Windows 原生跨平台构建/浏览器回归、托管 CI 与公开发布门禁尚未验证，已列入交接清单。详见 [M5 发布基线报告](../verification/v3-m5-release-baseline-20261220.md)。

## 3.0 升级 · M4 AI 运行时安全链联合验收完成（2026-12-20）

已在分支 `feat/v3-rebuild` 完成高危动作人工确认票据绑定 `(user, action, paramsHash, instanceId, callId, ttl)` 与二次权限/`instanceId` 校验、`callId` 幂等重放去重、`AiBlockRenderer` 白名单卡片越权拦截与卸载后“组件已停用/不可用”占位隔离，以及 `CopilotDrawer` 端到端闭环（保持首屏零加载 `@tdesign-vue-next/chat`）。10 项门禁（`typecheck:sdk`、`typecheck`、`test:unit` 11/11、`build`、`build:plugin`、`test:m1:e2e`–`test:m4:e2e`、`check:governance`）全绿通过；剩余 M5（3.0 脚手架、100 轮装卸内存压测与跨平台发布基线）待展开。详见 [M4 实测报告](../verification/v3-m4-ai-runtime-security-20261220.md)。

## 3.0 升级 · M3 多 Shell 与 6 种布局实测完成（2026-12-20）

已在分支 `feat/v3-rebuild` 一次性交付 `AdminShell` 全部 6 种导航布局（`LAYOUT_REGISTRY` + `useMenuSlicer`，零 `:deep(.t-*)` 覆写）、`ScreenShell` 双模式（`scale` / `fluid-hud`）与暗色弹层挂载容器，以及 `PluginHost` 活跃页面卸载安全重定向与离开守卫中止防护（R18）。9 项门禁（`typecheck:sdk`、`typecheck`、`test:unit` 10/10、`build`、`build:plugin`、`test:m1:e2e`、`test:m2:e2e`、`test:m3:e2e` 含 1080p/4K 弹层矩阵、`check:governance`）全绿通过；M4–M5 待后续展开。详见 [M3 实测报告](../verification/v3-m3-multi-shell-and-layouts-20261220.md)。

## 3.0 升级 · M2 App-as-a-Plugin 与事务装卸实测完成（2026-12-20）

已在分支 `feat/v3-rebuild` 完成 `PluginHost` Shadow Staging 事务升级（依赖拓扑排序与防环、跨插件冲突预检、升级失败 LIFO 回滚保旧实例）、双构建命令 `pnpm build:plugin`（`src/plugin-export.ts`）以及无壳示例域 `demo-map` / `demo-dispatch` 三种运行方式实测。8 项门禁（`typecheck:sdk`、`typecheck`、`test:unit` 7/7、`build`、`build:plugin`、`test:m1:e2e`、`test:m2:e2e`、`check:governance`）全绿通过；M3–M5 待后续展开。详见 [M2 实测报告](../verification/v3-m2-app-as-a-plugin-20261220.md)。

## 3.0 升级 · M1 契约固化与可运行宿主实测完成（2026-12-19）

已在分支 `feat/v3-rebuild` 完成纯净 3.0.0 宿主升级与 `@nds/plugin-sdk` 契约冻结：`pnpm typecheck:sdk`（`--strict` 正反例）、`pnpm typecheck`、`pnpm test:unit`（4/4）、`pnpm build`、`pnpm test:m1:e2e`（首页渲染、深链接刷新、配置错误阻断与 AI 首屏零加载）及 `pnpm check:governance` 全绿通过。已移除 2.x 双 UI/SCSS/隐式路由遗留并同步目录治理政策；M2–M5（App-as-a-Plugin、6 布局/大屏、AI 高危确认、生成器与跨平台压测）待后续阶段展开。详见 [M1 实测报告](../verification/v3-m1-sdk-and-host-20261219.md)。

## 3.0 升级 · M0 生产级热插拔原型实测完成（2026-12-19）

已在隔离分支 `feat/v3-m0-prototype` 的 `tests/m0-prototype/` 完成 M0 生产级热插拔原型搭建与全量自动化验证（V1–V7 全绿，零页面错误）。实测锁定 `@quasar/app-vite@3.10.2` + `vite@8.3.4` + `@module-federation/vite@1.26.1` + `@module-federation/runtime@2.9.7` + `tdesign-vue-next@1.21.1` + `@tdesign-vue-next/chat@0.7.0`（纯 Less、零 SCSS），确认采用 Vite Module Federation（无需回退 Remote ESM），并锁定版本限定容器命名规范 `<pluginId>__v<version>` 及 `@tdesign-vue-next/chat` 宿主独占懒加载边界。2.2.0 根目录业务与锁文件未改动；Windows、100 轮装卸压测及 M1–M5 尚未展开。详见 [M0 实测报告](../verification/v3-m0-hotplug-prototype-20261219.md) 与 [ADR-0003](../decisions/ADR-0003-v3-m0-remote-plugin-runtime.md)。

## DEV-16 · 管理员只读查询待返回（2026-12-07）

已推送AE e92385b与templ cb7e147a，两仓远端跟踪SHA一致。本轮ps未发现旧486/492，也未找到当前Safari/Networking；转交全局/WebKit/Network只读查询，管理员输出待返回。不能将当前或新进程配置回填给历史492，RL30未达标，Windows最后。 [当前交接](../verification/request-api-alpha13-admin-log-query-20261207.md) 本仓仅文档变化，无新浏览器验收。

## DEV-16 · 自然404与原生缺口（2026-12-06）

a759b73/2332b71f已推送；同alpha.13主样本22UI为17过5败（612HTTP/425WS），捕获19条标记自然404，7条精确归属失败JS/CSS文档；原生直接关联仍缺失。另2UI重叠样本及4个端口冲突子项保留排除；加入夹具互斥，RL30未达标，Windows最后。 [本轮摘要](../verification/request-api-alpha13-safari-natural404-20261206.md) 本仓仅文档变化。

## DEV-16 · 直接关联与历史边界（2026-12-06）

aee861e/a09769d0已推送；同alpha.13十UI全过（360HTTP/250WS），本轮未复现自然404。六个受控响应以唯一MIME直接绑定原生Page/Frame/Task；历史响应缺标记，不能回填上层对象，旧JS/CSS失败链保留。RL30仍未达标，Windows最后。 [本轮摘要](../verification/request-api-alpha13-safari-response-bridge-20261206.md) 本仓仅文档变化。

## DEV-16 · 父页上下文与CSS归属（2026-12-06）

6afa3f7/fc696e2f已推送；同alpha.13十UI九过一败（324HTTP/225WS）。修正旧CSS未覆盖边界，新JS/CSS404精确归属后续失败Ant根iframe；历史Task2514及6750/6751获父页URL上下文佐证，上层Page/Frame仍未验，RL30未达标，Windows最后。 [本轮摘要](../verification/request-api-alpha13-safari-ownership-20261206.md) 宿主仅文档变化。

## DEV-16 · 时间间隔与传输候选（2026-12-06）

d055d6c/73e96855已推送；同alpha.13间隔0/15/40秒双UI六次全过（216HTTP/150WS），40秒组另有两个未归属静态404。最小对照两次立即复用404、15秒两次及40秒一次重新200；历史Task2514/C3658获URL散列正反校准佐证，上层对象仍未验，RL30未达标，Windows最后。 [本轮摘要](../verification/request-api-alpha13-safari-expiry-20261206.md) 本仓仅同步记录。

## DEV-16 · 推测加载校准（2026-12-06）

5fd10b5/4bc997a9已推送；同alpha.13本轮17UI全过（612HTTP/425WS），原404未复现。无SDK最小对照三次复现跨阶段404复用，原生采样及慢缓存日志指向推测加载；历史检查器404仍未归属，RL30保持未达标，Windows最后。 [本轮摘要](../verification/request-api-alpha13-safari-initiator-20261206.md) 宿主代码/依赖/基线/归档不变。

## DEV-16 · 失败文档归属与稳定重复（2026-12-06）

8fd5976/9205ed76已推送；同alpha.13三次失败响应精确关联到后续Naive根iframe，另1个检查器404未匹配。稳定托管未注入HTML的双顺序12UI全过；整轮26UI为23过3败（828HTTP/575WS）。原失败保留、RL30仍未达标，Windows最后。 [本轮摘要](../verification/request-api-alpha13-safari-document-20261206.md) 宿主源码、依赖、基线和归档不变；DEV-16/17/18开发中，保留网络代理/内部机制未验证范围。

## DEV-16 · 请求链与稳定托管（2026-12-06）

b2437a4/542b8a00已推送；同alpha.13完成20UI反向对照（15过5败、540HTTP/375WS），稳定64个assets的6UI全过，切回原树再失败。已知旧文档/预加载404链校准完成，真实反例具体页面归属仍未验；RL30保持未达标，Windows最后。 [本轮摘要](../verification/request-api-alpha13-safari-stage-20261206.md) 宿主源码、依赖、基线、SDK及同包产物未变；DEV-16/17/18开发中。

## DEV-16 · 模块图与最小复现（2026-12-06）

同alpha.13普通进程10UI为8过2败（288HTTP/200WS）；模块图无静态环，捕获Ant托管期Naive入口404，七依赖可导入。五组无SDK最小复现显示入口/依赖404恢复边界不同，根因未闭合；RL30未达标，Windows最后。13d7f4b/9cec55dc已在连接恢复后补推送。 [本轮摘要](../verification/request-api-alpha13-safari-graph-20261206.md) 宿主源码、依赖、生成基线与tarball不变；DEV-16/17/18开发中。

## DEV-16 · Safari启动模式复验（2026-12-05）

6102ace/babe37bc已推送；同alpha.13确认普通Safari因非自动化启动模式拒绝会话。经授权退出后由驱动启动，共享/每UI新建/保留旧标签反序12UI全过（432HTTP/300WS、6会话各DELETE一次）。退出前固定origin7次Naive模块导入失败保留，原生控制9过7败（324HTTP/225WS）；RL30仍未达标，Windows最后。 [本轮证据](../verification/request-api-alpha13-safari-modules-20261205.md) 宿主源码、依赖和基线不变，普通进程原反例及Windows未验不覆盖。

## DEV-16 · Terminal会话实测（2026-12-05）

同alpha.13实际连接用户Terminal驱动：8次创建均HTTP500，45秒观测窗口确认驱动自身约30秒创建超时，真实会话行为未验证。原生控制固定origin为1通过/1失败，独立origin两UI通过，合计108HTTP/75WS；失败首次有Naive正确入口DOM和静态200证据。RL30仍未达标，Windows最后。 [验收摘要](../verification/request-api-alpha13-safari-terminal-20261205.md) 宿主源码、依赖和基线不变；DEV-16/17/18仍开发中。

## DEV-16 · Safari驱动诊断（2026-12-05）

f4c5945/ef7fc12c已推送；同alpha.13原生打开双UI两轮4次通过（144HTTP/100WS）。共享/新建驱动仍在POST /session超时；已定位AppIsReady之后的阻塞阶段，GUI bootstrap仅线索，严格会话对照未验证。旧反例及RL30未达标保留，Windows最后。 [宿主证据](../verification/request-api-alpha13-safari-driver-20261205.md) 宿主业务、依赖和生成基线不变；DEV-16/17/18保持开发中。

## DEV-16 · 固定origin会话（2026-12-05）

5f40b99/18463d1b已推送；同alpha.13固定origin重复41次UI，40通过/1失败（反转后Naive入口未挂载），1440HTTP/1000WS；WebDriver开关/认证已确认，重启前后POST会话均超时，严格会话对照未验证。旧失败保留，RL30仍未达标，Windows最后。 [固定origin会话复验](../verification/request-api-alpha13-safari-sessions-20261205.md)

## DEV-16 · Safari Ant 隔离复验（2026-12-04）

e6181d7/01c0e1f9已推送；同alpha.13的Safari隔离11组/21次UI均通过（756HTTP/525WS），12次独立origin；修正夹具缺资源仍200的问题。原Safari根因未确认、反例保留，RL30整项仍未达标，Windows未验。 [Safari隔离复验](../verification/request-api-alpha13-safari-isolation-20261204.md) 本轮只改AE验收夹具和文档；宿主业务/依赖/基线未改，DEV-16/17/18保持开发中。

## DEV-16 · alpha.13 本机联合压力（2026-12-04）

同alpha.13本机4版双UI资源压力通过（288HTTP/200WS）；Safari Ant原观测启动失败保留，RL30标未达标，诊断轮不覆盖。Windows及完整平台未验证，留到最后。 [alpha.13本机RL30](../verification/request-api-alpha13-rl30-20261204.md) 源码/包未改；24组独立矩阵与本机宿主压力分列。长期堆/入口预算仍需alpha.13重测，旧候选不继承，原失败保留。

## DEV-15/17 · alpha.13 同包宿主（2026-12-04）

当前候选为 `3.0.0-alpha.13`。同包双UI安装、两源生成、各自类型检查、生产构建和Chrome调用通过；六份基线和九份生成TS不变。[alpha.13同包验证](../verification/request-api-alpha13-20261204.md)。alpha.12及以下记录保留各自历史范围，Windows原生与新候选完整平台/资源仍未验证。 实际根目录冻结安装/两源generate/类型通过；生产和Chrome在受控源码副本验证后提升四个集成文件及vendor同包，六基线九TS不变。SSR同包Chrome/Safari开发生产24HTTP/4WS；CLI Vue pending/ruoyi partial独立保留。DEV-15/17继续开发中，Windows最后。

## DEV-16 · alpha.12 长期与入口（2026-11-27）

同包借用安装依赖的独立探针中，两组长期四窗口达标；静态/source预算通过，lazy首屏节省差81B、full首载超3049B而延期。[复验说明](../verification/request-api-alpha12-performance-20261127.md)。本轮不改templ业务代码，完整平台/自然GC/真实鉴权仍未验，Windows最后。

## DEV-16 · alpha.12 RL30（2026-11-27）

五版双UI联合压力10组360HTTP/250WS通过，32MiB、共享64B/16B与显式卸载归零成立。[本机证据](../verification/request-api-alpha12-rl30-20261127.md)。完整平台仍待验；有效token未验证，Safari iframe原反例保留，Windows最后。

## DEV-17 · alpha.12 同包宿主（2026-11-26）

当前安装升级到冻结alpha.12。双UI真实生成、独立类型检查、生产构建及Chrome各8项UI/各4请求通过；六基线与九TS摘要不变。AE独立SSR宿主五版双模式60HTTP/10WS通过。[本轮验收](../verification/request-api-alpha12-20261126.md)。DEV-17开发中，Safari iframe原反例、CLI检查限制和有效token未验证保留，Windows最后；alpha.11资源结果不自动升级。

## DEV-15 · 本机生产反向代理（2026-11-25）

同一 alpha.11 的 Naive UI 和 Ant Design Vue 生产页面通过本机 Apache 反向代理访问真实 RuoYi。两套各 3 次上游请求，缺凭据检查各 0 次发网；原始 HTTP 200 / 业务 401 与宿主 AUTH_REJECTED 提示均已核对。 [本机生产代理复验](../verification/dev15-alpha11-production-proxy-20261125.md)。有效 token 未验证，Windows 留到最后。

## DEV-15 · 真实后端（2026-11-25）

alpha.11 真实文档与已采用规范一致；隔离旧基线检出差异，显式采用后同步。templ 双 UI 经开发代理验证公开响应、缺凭据、原始业务 401 与宿主异常提示。有效 token 未验证，Windows 最后验收。 [同包真实联调](../verification/dev15-alpha11-ruoyi-live-20261125.md)。

## DEV-16 · Chrome 最低版本与 Windows 交接（2026-11-25）

macOS Chrome 119.0.6045.105 和 157.0.8103.80 已在重新构建的 templ 双 UI 上通过同包压力。Windows 排在最终验收，RL30 整项仍为未验证。 [Windows 最终验收交接](https://github.com/natureworkds/nds-request-api-ae/blob/feat/nds-api-rebuild/docs/verification/dev16-alpha11-windows-handoff.md)。

## RL30 Firefox 124.0 / 161.0（2026-11-25）

Firefox 124.0 与稳定版 161.0 在 SSE 首字节立即发出时通过 alpha.11 的 templ 双 UI 压力、共享缓冲与卸载验证。仅响应头对照四组均超时。 [宿主验收记录](../verification/request-api-alpha11-20261124.md)。

## RL30 原生 Safari（2026-11-24）

Safari 27.2 已用同一 alpha.11 通过 RL30 的 templ 双 UI 联合压力。两套页面各完成 36 次 HTTP、25 次 WS 握手，共享计量和带 16 B 缓冲的卸载断言均通过。 [宿主验证记录](../verification/request-api-alpha11-20261124.md)。

## RL30 双 UI 本机压力（2026-11-24）

alpha.11 的 templ 双 UI 在本机 Chrome 各通过 RL30 联合压力样例，32 MiB 实例接收上限、共享存储计量和带 16 B 缓冲卸载归零均已实测。 [宿主验证记录](../verification/request-api-alpha11-20261124.md)。

## alpha.11 双 UI 接入（2026-11-24）

冻结安装、双 source 生成、类型、双 UI 生产构建通过。各页面 8 项 UI 测试、4 次协议调用通过。真实鉴权及完整平台仍待验证。[同包验证](../verification/request-api-alpha11-20261124.md)

## 同alpha.10候选接入：2026-11-18

- [本轮记录](../verification/request-api-alpha10-20261118.md)：同alpha.10 templ双UI类型/生产/各8项及各4HTTP、6生成器通过，6基线/9API不变；独立JS/TS生命周期16GET/各21文件保护，templ依赖迟到响应10快照/7类型负例通过；完整平台/资源未验。
- vendor/依赖锁/生成器默认版本统一10，全部69客户端JS匹配原tarball；只generate不pull/采用，CLI Vue unavailable/client partial不被独立类型通过覆盖。
- 独立JS/TS宿主卸载不移除templ；迟到认证是templ安装依赖的隔离生产探针，不是产品登录全流程或自然GC/长时结论。RuoYi8080ECONNREFUSED，真实鉴权未验；完整DEV/F不提前完成，无CI/推送/npm发布。

## 同alpha.9候选接入：2026-11-16

- [实际记录](../verification/request-api-alpha9-20261116.md)：同alpha.9新JS/TS安装、自动HMR/manual/销毁与卸载通过16GET/各21文件保护；templ双UI类型/生产/各8UI及各4请求、6生成器通过，6基线不变。完整资源/平台及同包SSR/多应用待验。
- 同一SHA `0f5471891c0ac7cb6e639f99d05a4366911bc6854b3e3bdad5b823479f9c905b`；旧归档保留，SDK关键模块与归档相同，src/api实际字节未变，仅manifest元信息更新。AE独立JS/TS生命周期卸载不移除templ依赖。
- RuoYi8080本轮ECONNREFUSED，未拉取/采用最新规范，不声明鉴权成功；CLI Vue影响不可用/client partial保持原义。服务和Chrome收尾，完整E/AC/F不提前完成，无CI/发布/推送。

## 同alpha.8候选接入：2026-11-15

- [本轮记录](../verification/request-api-alpha8-20261115.md)：vendor/依赖/锁升级同归档，SHA256=64d10ecb4776d363a10308613d741537810850e276d4b5a92689400e597e1499；alpha.7未重打，SDK关键模块与归档一致。
- 安装prepare、两source只读generate、宿主/API类型、双UI生产和原有UI各8项通过；页面各4次GET验证原体/full/422/Blob。6份基线逐文件SHA不变，CLI的Vue影响不可用与ruoyi partial保持原义。
- 使用templ实际安装依赖的隔离Chrome样例完成10阶段迟到响应快照，两组旧体进入策略0、最终成功交付0；实际templ页面另行验证，不向产品添加实验页面。
- 生成器默认精确版本同步alpha.8；旧overlay测试写死alpha.7，改为实际输入版本后6项通过，身份/缺入口负例保留。自有服务与Chrome已停止，无CI/发布/推送。
- DEV-15仍已实现待验收，DEV-16/E/AC/F未全部完成。新候选HMR/manual/卸载、模板浏览器流/高级投影完整矩阵、Windows/其余浏览器/SSR、真实token及长期/资源校准继续未验证。

## 同alpha.7候选接入：2026-11-09

- [本轮记录](../verification/request-api-alpha7-20261109.md)：依赖/vendor/锁升级同bcb193e8归档，包内generate处理demo/ruoyi，6份基线逐字节不变；宿主/API正反类型、双UI生产构建和原有UI各8项通过，两个生产页面共8次HTTP验证原体/full/422/Blob。
- 422控制台资源错误属于主动错误样例并已被SDK捕获展示；generate的Vue宿主检查不可用与ruoyi客户端partial保持原报告。8080本轮连接失败，不重新计真实服务或鉴权成功。
- DEV-15保持已实现待验收，完整E/AC/F未完成。接续AE资源/入口对照及可执行平台/协议补验；Windows、最低/稳定浏览器、SSR客户端/多应用、流/投影和真实认证等未验。测试服务收尾，无CI/发布/推送。

## 与AE任务核对同步：2026-11-08

- 本宿主仍使用alpha.6归档，业务/依赖/锁文件不变；已有双UI和RuoYi验证见下方2026-11-07记录，本轮未重新执行宿主类型、构建或浏览器验收。
- AE源码alpha.7本轮恢复严格类型与playground生产构建，487项源码回归通过；这些结果不代表本宿主已经安装或验证alpha.7。配套AE核对记录为docs/verification/rebuild-progress-audit-20261108.md（在AE仓库内读取）。
- 后续等待WS/ticket、批量/幂等及投影形成新候选，再记录同tarball/SHA并完成本宿主双UI复验；完整平台/SSR客户端和真实登录态继续未验证。DEV-15保持已实现待验收，不提前完成整轮交付。

## RuoYi恢复后的真实接口补验：2026-11-07

- 8080已恢复；[真实补验](../verification/ruoyi-live-20261107.md)使用原alpha.6归档，实际URL源/Orval生成两项API，双UI类型正反例/生产构建与原有UI各8项通过。Naive开发代理也已实测。
- 公开验证码正常；无凭据发网前拒绝；显式诊断可保留HTTP200/code401；宿主source业务策略将其转成AUTH_REJECTED。生产6次、开发6次含探针复验，不代表有效token或受保护访问成功。真实服务缺security声明且错误状态/data:null与成功schema有差异，明确保留。
- 当前不再以8080不可达作阻塞；跨平台、最低/稳定浏览器、SSR客户端、真实登录/刷新、完整生成器及后续SDK功能仍未验证。旧夹具记录和失败HTTP000保留历史事实；无CI/发布/推送。

## DEV-15请求AE重构接入：2026-11-07

- 从干净dev@56442df创建feat/nds-api-rebuild，使用AE@759c79c对应alpha.6同一tarball，归档和SHA随本仓保存。删除旧request-init与页面逐接口client，使用运行期配置/AE自动boot及src/api静态入口。
- 双UI宿主与生成API类型检查、生产构建及实际浏览器调用见[本轮证据](../verification/request-api-v3-20261107.md)。独立OpenAPI/本地协议样例验证参数、原体/完整HTTP、422错误与Blob，不冒充真实RuoYi。
- DEV-15本机接入已实现待验收，后续跟随DEV-12/14候选迭代。启动前8080不可达的限制已由上节解除；Windows/Linux/其他架构、最低/稳定浏览器矩阵、SSR客户端宿主、真实认证及完整生成器矩阵未验证。无CI接入、发布或自动推送。

## Node 22.22.2 / pnpm 10.29.2 复验：2026-10-21

- 使用 NVS 并列安装 Node 22.22.2，Corepack 提供仓库固定 pnpm 10.29.2；默认 Node 25 未修改。
- 类型检查、lint（0 错误、7 条 warning）、治理测试 9/9、治理硬门禁、原语测试 2/2、生成器测试 5/5、Naive/Ant 浏览器测试各 8/8、Naive/Ant 构建和 `test:generator:ci` 均通过。生成工程验证包含安装、类型、治理、构建、双 UI 浏览器与生产测量。
- 首轮 Naive 浏览器测试发现首页重新挂载时重复创建同一 generated client，AE 正确拒绝重复 operationId。已将客户端创建移至 request-init boot 并由首页注入复用；修复后两个 UI 浏览器套件均通过。UI 测试使用 9532/9533，保留原有 9527 开发服务。
- 2026-10-21 收到 Windows 迁移包后，原 tarball SHA256 `eb2aca03…0b817d` 与历史记录一致；对它执行生成器集成时，生成宿主类型检查失败，因为原包没有当前代码需要的 `generated` 导出和 `AuthProvider` 类型。使用当前 AE dev 候选 SHA256 `15dc8cca…9d8efc1` 重跑后，Naive 根路径与 Ant 子路径均完成安装、类型/治理、构建、浏览器 8/8 和生产测量。失败与通过记录见 [macOS 验收记录](../verification/macos-20261020.md)。两个同版本 tarball 的 API 内容不同，必须按 SHA 区分。
- 全仓 `pnpm fmt:check` 通过；为达到格式检查要求，对生成的 `src/pages/home/api.ts` 运行格式化。

## request-api-ae / RuoYi OpenAPI 联调：2026-10-20

- 已在 `dev` 工作树接入 AE 生成 client 验证面板，仅开发模式显示；业务调用使用生成的 `getCode()` 与 `getInfo_6()`，不手写 URL 或 method。
- `nds-api.config.json` 指向本机 RuoYi `/v3/api-docs`，AE CLI 拉取/校验/快照/diff/generate 后产出 `src/pages/home/api.ts`；`.nds-api/` 快照目录已忽略。真实规格只作本机快照，不入 Git。
- 开发模式下增加 `ruoyi-local` origin；宿主 provider 每次请求从 localStorage 读取 `ruoyi-token` 并注入 `Authorization`。验证码显式匿名调用成功；用户信息无 token 和临时无效 token 均返回业务 401，AE 将错误传给 UI。没有有效 token，不宣称认证成功。
- 本轮浏览器验证了 CORS、生成调用和 401 错误展示；templ production build/typecheck 与目录/治理检查通过。AE runtime 22/22、OpenAPI CLI 2/2；部署时需使用真实数据源、origin 和宿主认证实现。

## macOS 接续初验：2026-10-20

- `dev` 分支已在 Mac 完成本地格式/类型/lint/治理检查、Naive 与 Ant 浏览器验收、原语/生成器单测及双 UI 构建；分支提交 `fcd3f7fae52d4b7e1531b2cf1e3fac0ef6471af7`。宿主运行于 `http://127.0.0.1:9527/`，详细证据见 [macOS 初验](../verification/macos-20261020.md)。
- 原 tarball 未找到，为继续启动而更新本地依赖与锁文件使用新生成的 AE 候选。新旧 SHA 不同；生成器集成因本机 Node 版本不符合严格守卫未通过，T-01 仍待补齐。

## 提交署名更正：2026-10-20

- 用户要求本次实施以 natureworkds 名义提交，并明确邮箱 natureworkds@gmail.com。两仓各 12 个旧实施提交已更正作者/提交者，本仓保留全部上游提交及作者；说明、时间、源码树不变。当前两仓本地 Git 身份已设置，Mac 克隆后需再设置，要求已写入 AGENTS.md。
- 本次变更涉及已推送历史，按备份和旧远端 SHA 校验后用 --force-with-lease 同步；旧验证记录 SHA 通过 [署名映射](../verification/author-attribution-20261020.md) 查找。后文首次上传检查点均属更正前历史，本轮不重跑产品验收。

## GitHub 首次上传完成：2026-10-20

- 两个明确目标的 main/dev 已非强制推送成功；重新 ls-remote 比对完整 SHA，一致。宿主首次核对点：main=e1aaedaacde809fa89d8846307deadb84b70ecb1，dev=c57b0a8c6d43df64e9b6f9588411f310b057c321；本记录随后形成新提交，最新 dev 以 Git 远端为准。两分支已跟踪 origin 对应分支，工作仍在 dev。
- 这是 Git 迁移完成记录，不表示托管 CI、Mac 验收、用户验收、npm 首发或 OIDC 通过。Mac 使用 git clone --branch dev https://github.com/natureworkds/nds-web-templ.git，并取得另一仓库及私下迁移 zip 后按 mac-handoff 执行。下方未建仓/未推送文字属于历史快照。

## GitHub 连接恢复：2026-10-20

- 用户确认网络恢复后，Git/HTTPS 直连仍重置或超时；只读检查发现 Windows 系统已启用 127.0.0.1:7890 代理。对 Git 单次指定 http.proxy 后，两个已授权远端的 ls-remote 均退出 0 且无 refs，确认当时为空仓库；前述网络阻塞解除。未改个人或 Git 全局代理设置。
- 本轮按既有授权向明确目标上传 main/dev，不自动发布 npm、改变仓库可见性或推送继承的其他 refs。最新成果在 dev；Mac 克隆后切换 dev，并按 mac-handoff 清单另带原候选包。上传结果以实际 push 及远端完整 SHA 核对为准，登录成功不代替写入确认。

## GitHub 推送授权与网络阻塞：2026-10-20

- 用户已明确提供 https://github.com/natureworkds/nds-web-templ.git 与 https://github.com/natureworkds/nds-request-api-ae，并完成 Git Credential Manager 设备授权。已授权向这两个目标推送本地 main/dev；同范围无需重复索取授权，不包含 npm 发布或改变仓库可见性。
- 授权后远端只读查询出现 Connection was reset、Failed to connect to github.com:443；HTTP/1.1 有时限重试仍失败。设备登录进程退出码 0，但不能据此宣称远端有写权限、为空或已推送成功。本轮未执行 push，远端内容/默认分支/CI 状态未确认；网络根因未知，见 MEM-0017。
- 接续：网络恢复后用本机 Credential Manager 单次命令助手重验 ls-remote，比较远端历史，再非强制推送 main/dev 并核对两端完整 SHA。当前默认助手为 helper-selector，可能阻塞于选择界面；可按已验证的单次参数使用 credential.helper 空值再设 manager，不修改全局配置。Mac 仍需另带迁移 zip。

## 分批本地提交：2026-10-20

- 用户明确要求两个仓库分批本地提交，提供明确远端地址后再推送。本轮按目录治理/补丁接入、上游核验、跨平台与工具验证、范围及 Mac 交接四批整理；提交标识以 git log 为准，保留 dev 分支，不改 main 或远端配置。
- 提交前全仓格式、治理硬门禁通过；治理/提交范围/目录共 9 项、生成器含 overlay 共 5 项测试通过，修改的 JS 文件 ESLint 通过。宿主保留 4 条既有行数提示。没有重跑浏览器、协议、Linux 或 Mac 产品验收。
- 本地提交后仍须上传 dev 才能从 GitHub 克隆；外部迁移 zip 不在 Git 中，需按交接清单另带。此前“未提交成果”描述是提交前快照。
- 四批主要提交后补记一次路径复核事件：误把宿主独有校验脚本用于 AE，已改用 AE 实有入口验证四个新增提交；宿主 MEM-0002 独立次数增为 7，细节/防复发见记忆。追加独立记忆提交，不改写既有批次。

## Mac 迁移交接：2026-10-20

- 用户将创建 GitHub 仓库并在 Mac 继续。已将待实施/待验证内容持久化到 [Mac 交接清单](./mac-handoff.md)，含 H/T 编号、前提、命令、完成标准和证据要求。当前有未提交成果，必须复核提交并上传才会随克隆迁移；main 不自动包含 dev 成果。
- 当前宿主依赖仓库外的原请求 tgz，单独克隆无法安装；私下迁移副本/校验和及恢复路径见清单。Mac 尚未验证，历史 Windows/Linux 结果保留独立日期；实际远端/托管 CI/发行待仓库与权限条件落实。

## 范围与状态复核：2026-10-20

- 本轮两份范围说明及导航完成格式化，两仓库治理硬门禁通过；宿主仅保留 4 条既有源码行数拆分提示。以上为文档/治理检查，不代表产品测试重跑。

- 已按原范围决定与 10-18 补验整理 [V1 / V2 范围与实施状态](../development/v1-v2-scope-and-status.md)，独立保留本仓库的交付范围、证据、剩余项与 V2 路线。V1 核心实现和主要本地验收已完成，完整治理情景/用户验收/真实托管 CI/公开发行仍待完成；V2 未实施。Pont 未纳入当前 V1，后续是否加入需单独确定。
- 本轮仅核对文件与既有验收记录；不把文档复核视为产品重验，不创建远端、推送或发布。旧快照中的 Linux/工具待验状态，以后续补验及本节引用的汇总为准。

## 最新补验：2026-10-18

- 官方 npm 最新 app-vite 3.10.3 已核对发布包完整性、源码差异及六组路径风格用例；扩展 Windows 路径问题仍存在，见 [上游核验](../verification/app-vite-upstream-20261018.md)。撤补丁升级的前提未满足，本次保留 3.10.2 与补丁，未改依赖/锁文件或宣称新版兼容通过。

- 已补 [patches 详细说明](../../patches/README.md)：根因、依赖源码修改点、workspace/锁文件安装注入链、生成器继承和维护步骤；本次只读确认当前依赖与既有生成入口含修复，没有重新安装或构建。

- 目录说明按用户更正收敛为本仓库独立文档，已补明确的业务编码要求；移除本轮仓库外总览与外部工作区目录描述，不要求读者取得其他仓库。

- 已补 [工程目录与业务扩展约定](../development/directory-guide.md)，登记 pages/features 职责与根/src/packages 目录政策，接入规则入口、治理检查及生成器；治理 9/9、生成器 5/5 通过，生成工程新增 src/services 实测被拒。检查范围与沙箱重试见 [目录验收](../verification/directory-policy-20261018.md)，不扩大为产品或托管 CI 通过。

- 已使用 Archify 3.1.0 完成 [新手架构图解](../architecture/README.md)：整体职责、浏览器启动、插件接入、HTTP 调用四图及源码导航；四图源码溯源/严格产物/Chrome 检查通过。图解验收与产品、托管 CI、公开发布门禁分别记录，详见图解 evidence。

- 现有 WSL2/Docker Desktop 已实际可用；Linux 固定工具链、双 UI、生成器、同一候选包完整生命周期及性能检查通过，见 [补验记录](../verification/environment-20261018.md)。
- Windows 双 UI 浏览器各 8 项、19 项运行时等回归通过。生成器长短路径断言已修复；默认 Windows 临时目录与 Linux 均 4/4，生产路径校验逻辑不变。
- 用户已明确批准约定范围的外部模型只读验证，无需重复确认。Codex 根/子目录两个独立会话均完成规则与详细记忆读取；OpenCode 根/子目录及新增政策情景复核完成。Cursor 本地工程已打开，但自动化输入未能确认作用于编辑器，未提交提示；三工具整体验收仍未闭合。见 [原生工具记录](../verification/native-tools-20261018.md)。
- Cursor 最新人工补验：用户提供的宿主根目录只读回答与文件一致，根目录阶段复核通过；子目录新会话与 MEM-0003 检索仍待第二次结果。原自动化输入限制不因此视为已修复。
- 第二次 Cursor 子目录结果已提供并复核通过；三工具根/子目录基础只读规则与记忆检索已完成（Cursor 为人工结果复核），前述子目录待验已解除。完整治理/修改情景和桌面自动化修复仍未验收，不将本结论扩大为 G4 或发布全部通过。
- 真实托管 CI、用户界面/权属、账户及公开发行仍待完成，不创建远端、不 push、不发布。以下为 10-16 历史快照，Linux/工具状态以本节为准。

- Windows本地候选：宿主/双UI、完整请求运行时、真实tarball全生命周期、生成器和CI配置已完成；证据见../verification/progress.md及acceptance-windows.json。
- 最终Naive根路径/Ant子路径各8项浏览器通过；19运行时、6治理/仓库、4生成器和2原语回归有实际记录。
- 下一阶段：Linux/托管CI、三工具原生加载、用户界面/权属、账户准备；历史 A 清理已完成并保留作者脉络。当前不创建远端、不push、不发布。
- 不声称G3/G4/G5或V1发布全部完成；内部tarball切registry的验收待首版公开后。
- 六源只读；natureworkds两目标、main/dev、A先AE后宿主已确认；准备事项集中于工作区清单。

## 2026-10-16：A 方案历史清理

目标历史已按用户授权完成清理和逐提交核对；原始六仓库只读，不创建远端、不推送、不发布。AR-08 已加入入口/规范/模板，所有新写或修改文档须新手友好。范围、签名限制、复核与后续步骤见 [历史清理记录](../verification/history-cleanup.md)。Linux/托管 CI 等原有门禁仍待完成。
