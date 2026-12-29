# 项目知识

2026-12-29 · [生成器 S3 专项](../verification/v3-scaffold-s3-20261229.md)：同源依赖、两份冻结锁、原包不可变封装、冷/热安装与篡改拒绝。


2026-12-29 · [生成器 S2 专项](../verification/v3-scaffold-s2-20261229.md)：统一 prod base、真实开发 mock 和 HMR、暂存生成与路径/源码边界。


2026-12-29 · [生成器 S0/S1 专项](../verification/v3-scaffold-s0-s1-20261229.md)：真实 SFC、共享产物清单、相对/绝对远程样式与部分失败清理。


2026-12-28 · [独立 Access 授权契约](v3-access-contract.md)：稳定 ID、不可变快照、可替换 Adapter、统一 epoch 与 fail-closed，真实 IAM 尚未接入。

2026-12-28 · [M4-02框架接入与开发实践](../development/v3-framework-consumer-guide.md)：十包候选、独立产品、主题/壳、可信权限路由、三方互装、资源和发布限制。

2026-12-28 · [V3 固定包生成器与互装契约](../development/generator.md)：真实候选归档、同一业务双产物、稳定身份、相对远程manifest与宿主域隔离。

2026-12-28 · [独立包版本与离线候选](v3-release-candidates.md)：固定主题三包，真实 Changesets 计划、不可变归档/SBOM 与摘要，实际 registry 发布独立审批。

2026-12-27 · [Screen、Blank 与最小 Custom Shell](v3-shell-non-admin.md)：独立 CSS/JS、可信本地实现、共享宿主路由与隔离主题域。

2026-12-27 · [通用 Admin Shell 与可信导航](v3-shell-admin.md)：纯视图端口、独立包、受控 iframe/外链注册及安全边界。

2026-12-27 · [布局控制器与共享设置](v3-shell-layout-controller.md)：单持久化事实源、窄 Vue adapter、响应式临时覆盖、标签和生命周期。

2026-12-27 · [六布局与纯导航契约](v3-shell-navigation.md)：统一能力表、NavTarget 判别联合和纯菜单投影，外部资源执行仍由宿主负责。

2026-12-27 · [主题资源本地优先与受控远程](v3-theme-assets.md)：部署资源清单、语义 ID、完整性、限额、作用域释放及本地回退。

2026-12-27 · [独立产品入口与主题域依赖图](v3-product-theme-boundary.md)：Screen 真正独立入口、共享宿主状态投影、真实输出依赖图和深链/Blank 回退验收。

2026-12-27 · [可选 Theme Studio 包](v3-theme-studio-package.md)：窄编辑端口、预编译双入口与样式、真实三包普通 Vue 消费。

2026-12-27 · [主题 Runtime 与设置事务](v3-theme-runtime.md)：同文档样式 owner、账号 scope、Web Locks 合并写入、预览不隐式持久化、旧记录与稳定应用 ID。

2026-12-27 · [Monorepo 渐进式迁移与资源契约](../tasks/v3-monorepo-migration-plan.md)：保留同仓独立版本，主题、Shell、包消费、权限四阶段，资源本地优先/受控远程/失败降级。

2026-12-26 · [主题文件与草稿事务](../tasks/v3-theme-file-workflow-20261226.md)：文件入口统一管理三类导出和JSON导入；当前预览与已保存配置区分，替换未保存草稿需确认；按账号/Shell/版本保护迟到文件，并限制浮动工具条不被参数面板遮挡。

2026-12-26 · [推荐主题面板官方契约](../tasks/v3-theme-preset-dock-20261226.md)：官方主题工具条自身向上展开，使用独立明暗排版；六布局、两预设及极端自定义主题下检查实际几何、字号、颜色和选中标记，保留 NDS 草稿生命周期与把手。

2026-12-26 · [双轨导航布局契约](../tasks/v3-dual-navigation-20261226.md)：双列与混合水平共享一级模块图标、主题行高/间距、独立深色选中态；完整品牌只出现一次，侧栏模块标题在顶栏不可见时补位。按六布局、两预设、明暗、隐藏顶栏、自定义尺寸与窄屏测量实际几何。

2026-12-26 · [多标签栏滚动契约](../../tests/e2e/admin-tabs-scroll.mjs)。标签栏采用 Starter 的 sticky 定位，固定顶栏时沿用主题计算高度，顶栏滚走或隐藏时吸附到视口顶部；保持内容列宽度与顶栏层级。切换布局或修改主题尺寸后，使用真实长页面滚动验证，而不只检查标签组件是否存在。

2026-12-25 · [官方主题升级与跨产品契约](v3-theme-upstream-upgrade.md)：锁定发行包、组件库和算法组合，实际挂件候选提取及独立浏览器行为门禁；Screen 语义域、Shell 导航和用户历史配置不被官方全局挂件接管。

2026-12-25 · [侧栏展开与层级缩进](../tasks/current.md)。导航同步只补充目标的祖先，不重新打开全部根分组。主题作用域的选择器优先级应允许组件自身的嵌套缩进生效。升级 TDesign 或新增预设时重新比较各层实际左内边距与手动收起后的跳转行为。

[工作台多级菜单](../../src/router/modules/base.ts)通过路由元数据 `menuGroups` 从外到内声明中间分组。同一分组复用相同的 key。顶栏和侧栏共用 [递归菜单](../../packages/shell/src/admin/AdminMenuItems.vue)，搜索与展开路径使用 [menuEntries](../../packages/shell/src/navigation.ts) 保留祖先链。

2026-12-25 · [菜单父子选中规则](../tasks/current.md)。同一棵展开的侧栏树中，父项的路由激活标记与填色不是同一概念。检查父子项最终背景，另测折叠和分割布局，避免主题作用域提高通用规则优先级。

2026-12-25 · [六布局主题尺寸对照](../../tests/e2e/admin-shell-parity.mjs)。顶栏、品牌区和固定侧栏偏移需共享主题高度，默认主题取 xxxl，腾讯云取 xxl。TDesign 菜单只传展开宽度时会内联折叠宽度 64px，需要显式传入第二个宽度。更新组件库或预设后，在仓库根目录运行 `pnpm build` 与 `pnpm test:theme:stability`，对照两个 Shell parity 结果。

- [顶栏与侧栏菜单图标](../tasks/v3-top-menu-icons-20261225.md)：官方两类菜单项均走公开 icon 插槽；菜单几何验收应显式开启混合布局的 splitMenu，区分下拉箭头和真实分组图标。

- [主题工作室反馈与验收](../tasks/v3-theme-feedback-recovery-20261225.md)：区分弹层可见性与可交互性、草稿主题与稳定编辑器、品牌容器与图形固有比例；云端临时工作区恢复必须重新验证。

- [官方主题生成器完整复核与实施计划](v3-theme-generator-official-audit-20261224.md)：官方 1.3.0 四状态根 Token、50 项功能、229 条额外规则和 NDS 域隔离方案。

- [Admin 主题工作室与大屏隔离](../tasks/v3-admin-theme-studio-20261224.md)：版本化配置、官方根 Token、主题单写入器和三产品形态。

- [中后台与大屏主题体系调研](v3-theme-generator-study-20261224.md)：官方生成器的实际嵌入污染、作用域隔离试验及五类主题工作室方案。

2026-12-24 · [深色侧栏与折叠入口复核](../tasks/v3-tdesign-starter-parity-20261224.md)：区分存储的 sideMode 与实际 resolvedSideMode；全局深色优先，浅色恢复原侧栏偏好。折叠入口仅留侧栏底部，验证六布局真实背景色和按钮计数。

2026-12-24 · [Starter 参数及视觉对齐](../tasks/v3-tdesign-starter-parity-20261224.md)：用户输入的品牌 HEX 与 tvision-color 校正后的主色不同；暗色使用反转后第六阶并生成半透明第一阶。图表类别色与品牌色需避免同色，配置偏好与运行期窄屏收起分别管理；复验单 style、账号隔离及六布局。

2026-12-23 · [NDS 3.0 导航回归](../../tests/admin-navigation.mjs)以路由名识别参数页，菜单默认路径只负责点击。隐藏顶栏时依赖顶部菜单的布局临时使用侧栏，不改写个人偏好。布局注册表或菜单分组变更后，在仓库根目录依次运行 `pnpm build` 和 `pnpm test:theme:stability`，核对六条 Navigation passed。

2026-12-20：3.0 复核反例（88788b01）与脚手架独立构建整改：`registerAction`/`registerBlock`/`registerProvider` 返回逐项撤销闭包以保证升级后段回滚不破坏旧实例注册项与所有权表；`ActionDispatcher` 幂等调用先写入 `inFlightMap` 再异步启动 `handler`，避免同步抛错造成在途表永久残留；`scaffold:plugin` 与 `scaffold:app` 补齐 `packageManager`、完整依赖/源码/补丁/本地 SDK 并在仓库外空目录通过独立安装、构建、预览与宿主热装载实测。生产 AI 真实后端边界、Windows 脚手架复跑、Edge/RL30 与托管 CI 仍为发布前置待验项。

2026-12-20：[3.0 Windows 11 原生验证](../verification/v3-windows-validation-20261220.md)：在 Windows 11（Node `22.22.2`、pnpm `10.29.2`、Chrome `159.0.8154.108`）验证 `feat/v3-rebuild@db483420`，根仓 12 项门禁（含 `pnpm build`、`pnpm build:plugin`、16/16 单测、M1–M4 E2E 与 M5 100 轮压测 `+0.71 MiB`）一次全绿；空目录脚手架 `scaffold:plugin` / `scaffold:app` 生成通过但独立安装与构建暴露未锁 `packageManager`、缺少 `devDependencies`/源文件拷贝及 `@nds/plugin-sdk` 未发布 404 缺口，待后续修复复验。

2026-12-20：[3.0 三方审核整改复核](../verification/v3-review-remediation-20261220.md)：`PluginHost` 提交阶段须整段可撤销并隔离 `prev.deactivate()` 异常；远程准入须 fail-closed 且在拉取脚本前完成 SemVer/`sdkRange`/能力校验；幂等去重须维护在途 `inFlightMap` 防止并发双次执行；AE 受管匿名域请求须显式传 `auth: 'none'`。Windows 原生、3.0 RL30 与远端 CI 待补验。

2026-12-20：[3.0 M5 发布基线与 100 轮压测实测](../verification/v3-m5-release-baseline-20261220.md)：在 100 轮远程热插拔装卸压测中发现随机 `?v=${instanceId}` 查询串会导致浏览器 ESM Module Map 永久驻留泄漏（100 轮净增 12.23 MiB），改为稳定版本化 `manifest.entry` 后净增降至 0.46 MiB（降幅 96.2%）。3.0 脚手架与 macOS 11 项门禁全绿；Windows 原生待发版前补验。

2026-12-20：[3.0 M4 AI 运行时安全链实测](../verification/v3-m4-ai-runtime-security-20261220.md)：`ActionDispatcher` 接入一次性确认票据（绑定 `user`/`action`/`paramsHash`/`instanceId`/`callId`/`ttl`）与确认前二次权限/`instanceId` 校验及 `callId` 幂等去重；`App.vue` 改用 `aiDrawerMounted` 实现首次打开懒加载后保留历史会话，使插件卸载后的历史卡片可稳定降级为“组件已停用/不可用”占位。M5 待后续推进。

2026-12-20：[3.0 M3 多 Shell 与 6 种布局实测](../verification/v3-m3-multi-shell-and-layouts-20261220.md)：`AdminShell` 基于 `LAYOUT_REGISTRY` + `useMenuSlicer` 交付 6 布局并由 `ui-audit.ts` 强制零 `:deep(.t-*)`；`ScreenShell` 弹层通过函数式 `attach` 挂载至 `[data-shell='screen']` 暗色域，实测 1080p/4K × `scale`/`fluid-hud` 均不逃逸；`unloadPlugin` 活跃路由先导航兜底，离开守卫取消时中止卸载。M4–M5 待后续推进。

2026-12-20：[3.0 M2 App-as-a-Plugin 与事务装卸实测](../verification/v3-m2-app-as-a-plugin-20261220.md)：`PluginHost` 升级为 Shadow Staging 事务模式（升级中途失败执行 LIFO 回滚且旧实例零中断），接入 Kahn 拓扑排序防环与可选依赖降级；打通 `pnpm build` / `pnpm build:plugin` 双构建与同一业务入口三种运行方式。M3–M5 待后续推进。

2026-12-19：[3.0 M1 契约与宿主实测](../verification/v3-m1-sdk-and-host-20261219.md)：根仓升级为纯净 3.0.0（TDesign + Less + 显式路由），冻结 `packages/plugin-sdk` 并交付 `ActionDispatcher`/`ContextHub`/`BlockRegistry`/`PluginHost`；路由历史模式统一读取 `import.meta.env.VITE_ROUTER_HISTORY_MODE` 以确保生产深链接刷新生效。M2–M5 待后续推进。

2026-12-19：[3.0 M0 热插拔原型实测](../verification/v3-m0-hotplug-prototype-20261219.md)与[ADR-0003](../decisions/ADR-0003-v3-m0-remote-plugin-runtime.md)：实测确认 `@module-federation/vite@1.26.1` 兼容 `@quasar/app-vite@3.10.2`（Vite `8.3.4`），锁定版本限定容器名 `<pluginId>__v<version>` 解决热更缓存复用；`@tdesign-vue-next/chat` 不可放进 MF `shared`（否则破坏首屏懒加载）；slot 清理须按 `instanceId` 双键校验。Windows 与 M1–M5 待后续阶段验证。

已推送AE e92385b与templ cb7e147a，两仓远端跟踪SHA一致。本轮ps未发现旧486/492，也未找到当前Safari/Networking；转交全局/WebKit/Network只读查询，管理员输出待返回。不能将当前或新进程配置回填给历史492，RL30未达标，Windows最后。 [管理员查询交接](../verification/request-api-alpha13-admin-log-query-20261207.md)

同alpha.13普通进程10UI为8过2败（288HTTP/200WS）；模块图无静态环，捕获Ant托管期Naive入口404，七依赖可导入。五组无SDK最小复现显示入口/依赖404恢复边界不同，根因未闭合；RL30未达标，Windows最后。13d7f4b/9cec55dc已在连接恢复后补推送。 [本轮摘要](../verification/request-api-alpha13-safari-graph-20261206.md)

6102ace/babe37bc已推送；同alpha.13确认普通Safari因非自动化启动模式拒绝会话。经授权退出后由驱动启动，共享/每UI新建/保留旧标签反序12UI全过（432HTTP/300WS、6会话各DELETE一次）。退出前固定origin7次Naive模块导入失败保留，原生控制9过7败（324HTTP/225WS）；RL30仍未达标，Windows最后。 [宿主摘要](../verification/request-api-alpha13-safari-modules-20261205.md)

同alpha.13实际连接用户Terminal驱动：8次创建均HTTP500，45秒观测窗口确认驱动自身约30秒创建超时，真实会话行为未验证。原生控制固定origin为1通过/1失败，独立origin两UI通过，合计108HTTP/75WS；失败首次有Naive正确入口DOM和静态200证据。RL30仍未达标，Windows最后。 [宿主摘要](../verification/request-api-alpha13-safari-terminal-20261205.md)

f4c5945/ef7fc12c已推送；同alpha.13原生打开双UI两轮4次通过（144HTTP/100WS）。共享/新建驱动仍在POST /session超时；已定位AppIsReady之后的阻塞阶段，GUI bootstrap仅线索，严格会话对照未验证。旧反例及RL30未达标保留，Windows最后。 [宿主验收摘要](../verification/request-api-alpha13-safari-driver-20261205.md)

5f40b99/18463d1b已推送；同alpha.13固定origin重复41次UI，40通过/1失败（反转后Naive入口未挂载），1440HTTP/1000WS；WebDriver开关/认证已确认，重启前后POST会话均超时，严格会话对照未验证。旧失败保留，RL30仍未达标，Windows最后。 [固定origin会话复验](../verification/request-api-alpha13-safari-sessions-20261205.md)

e6181d7/01c0e1f9已推送；同alpha.13的Safari隔离11组/21次UI均通过（756HTTP/525WS），12次独立origin；修正夹具缺资源仍200的问题。原Safari根因未确认、反例保留，RL30整项仍未达标，Windows未验。 [Safari隔离复验](../verification/request-api-alpha13-safari-isolation-20261204.md)

同alpha.13本机4版双UI资源压力通过（288HTTP/200WS）；Safari Ant原观测启动失败保留，RL30标未达标，诊断轮不覆盖。Windows及完整平台未验证，留到最后。 [alpha.13本机RL30](../verification/request-api-alpha13-rl30-20261204.md)

2026-11-27：alpha.12独立探针长期窗口达标，静态/source性能预算通过；lazy体积未达继续延期。[范围与数据](../verification/request-api-alpha12-performance-20261127.md)。完整平台、自然GC/RSS和有效token仍未验。

2026-11-27：同一alpha.12在五版浏览器双UI联合压力通过，共360HTTP/250WS。32MiB、共享计量与显式组件卸载归零已核对；完整平台仍待验。[本机RL30](../verification/request-api-alpha12-rl30-20261127.md)。

当前候选为 `3.0.0-alpha.13`。同包双UI安装、两源生成、各自类型检查、生产构建和Chrome调用通过；六份基线和九份生成TS不变。[alpha.13同包验证](../verification/request-api-alpha13-20261204.md)。alpha.12及以下记录保留各自历史范围，Windows原生与新候选完整平台/资源仍未验证。

2026-11-18：[alpha.10宿主接续](../verification/request-api-alpha10-20261118.md)：同alpha.10 templ双UI类型/生产/各8项及各4HTTP、6生成器通过，6基线/9API不变；独立JS/TS生命周期16GET/各21文件保护，templ依赖迟到响应10快照/7类型负例通过；完整平台/资源未验。

2026-11-16：[alpha.9同包复验](../verification/request-api-alpha9-20261116.md)：同归档冻结安装、两source只读生成、类型/双UI生产、原有UI各8项及请求各4条通过，6基线不变；完整平台/资源仍未验。

2026-11-15：[alpha.8同包复验](../verification/request-api-alpha8-20261115.md)：接入同alpha.8归档并保持alpha.7冻结；双UI类型/生产/UI各8项/页面各4次请求及templ依赖Chrome迟到响应通过，6份基线不变，完整平台/资源仍待验。

- [alpha.7双UI](../verification/request-api-alpha7-20261109.md)：实际安装版本和tarball SHA证明候选身份，文件样例中的alpha.6正文只是稳定协议载荷。generate保留基线，Vue影响检查不可用/客户端partial不被独立vue-tsc通过覆盖；422资源错误与宿主捕获的结构化异常分别记录。

- 导出工程的指南由生成参数独立输出，不能按模板当前正文截取后复制本机验收、固定SHA或未随工程复制的验证链接。纯说明模块与真实overlay治理一起验证，未来模板文档改版不应再次改变导出工程的身份声明。

- [RuoYi真实补验](../verification/ruoyi-live-20261107.md)：文档无security不能等于匿名；HTTP200不等于业务成功，类型忠实于规范但不修复后端nullable/状态不一致。

- [新AE宿主接入](../development/request-api-v3.md)：alpha.9固定tarball，source与部署地址独立，AE拥有自动boot，示例接口不冒充真实后端；版本/契约变化时重验。

## 修订记录

| 版本 | 日期 | 修订内容 |
| --- | --- | --- |
| v1.29 | 2026-12-25 | 增加官方版本升级门禁、生产挂件行为和 NDS 域隔离。 |
| v1.28 | 2026-12-24 | 增加官方主题生成器50项复核及NDS产品域适配记录。 |
| v1.27 | 2026-12-07 | 指定提交已推送；旧PID当前未见，交接管理员只读查询，输出待返回，不增加运行验收或回填历史。 |
| v1.26 | 2026-12-07 | 补延时与单PID对照、准入及丢消息证据；纠正辅助Networking标签，根因和自然404身份未验，不改验收结论。 |
| v1.25 | 2026-12-07 | 分层校准实时日志；12控制归档关联、19自然404延后复查仍缺直接身份；稳定同包双UI通过，保留失败与排除证据。 |
| v1.24 | 2026-12-06 | 捕获19条MIME自然404及7条文档归属；记录原生缺口、实时流失效和端口冲突，新增协作租约；排除项不删。 |
| v1.23 | 2026-12-06 | 验证六个响应直接关联原生Page/Frame/Task；十UI未复现，预置显式404标记，历史归属不回填。 |
| v1.22 | 2026-12-06 | 更正历史CSS未覆盖；新JS/CSS404关联失败Ant根iframe，补父页URL佐证和上层未验；10UI九过一败留证。 |
| v1.21 | 2026-12-06 | 补齐0/15/40秒时间对照和历史传输候选佐证；六UI通过但两个静态404保留，上层对象及精确过期未验证。 |
| v1.20 | 2026-12-06 | 同包17UI未复现，补推测加载校准摘要，保留历史归属缺口及RL30未达标。 |
| v1.19 | 2026-12-06 | 精确关联三个失败文档，完成12次未注入稳定托管重复，保留首次发网对象及检查器404未验证边界。 |
| v1.18 | 2026-12-06 | 补齐跨阶段请求上下文、预加载发起链及64文件稳定托管反向对照，保留原失败和具体页面归属边界。 |
| v1.17 | 2026-12-06 | 同步模块图、双UI与无SDK最小复现，保留不同404恢复边界和推送待办。 |
| v1.16 | 2026-12-05 | 同步Safari驱动启动后三种模式通过与普通进程模块失败，保留旧证据。 |
| v1.15 | 2026-12-05 | 同步Terminal实际HTTP500、原生固定origin新失败和独立origin通过，旧证据保留。 |
| v1.14 | 2026-12-05 | 同步alpha.13原生双UI控制、驱动预检和Terminal对照未验，保留历史失败。 |
| v1.13 | 2026-12-05 | 5f40b99/18463d1b已推送；同alpha.13固定origin重复41次UI，40通过/1失败（反转后Naive入口未挂载），1440HTTP/1000WS；WebDriver开关/认证已确认，重启前后POST会话均超时，严格会话对照未验证。旧失败保留，RL30仍未达标，Windows最后。 |
| v1.12 | 2026-12-04 | e6181d7/01c0e1f9已推送；同alpha.13的Safari隔离11组/21次UI均通过（756HTTP/525WS），12次独立origin；修正夹具缺资源仍200的问题。原Safari根因未确认、反例保留，RL30整项仍未达标，Windows未验。 |
| v1.11 | 2026-12-04 | 同alpha.13本机4版双UI资源压力通过（288HTTP/200WS）；Safari Ant原观测启动失败保留，RL30标未达标，诊断轮不覆盖。Windows及完整平台未验证，留到最后。 |
| v1.10 | 2026-12-04 | 升级冻结alpha.13；同包安装/两源生成/双UI类型生产浏览器通过，关联SSR；原失败、CLI partial和Windows未验保留。 |
| v1.9 | 2026-11-27 | 关联同包长期与生产入口结果，lazy体积失败保留，宿主业务源码不变。 |
| v1.8 | 2026-11-27 | 同包五版双UI RL30本机达标，完整平台/原iframe反例/有效token边界保留。 |
| v1.7 | 2026-11-26 | 当前候选升级到冻结alpha.12；双UI安装/生成/类型/生产/浏览器通过，关联SSR证据并保留CLI及平台限制。 |
| v1.6 | 2026-11-24 | 更新 alpha.11 安装、宿主接入和验证入口。 |
| v1.5 | 2026-11-18 | 同alpha.10 templ双UI类型/生产/各8项及各4HTTP、6生成器通过，6基线/9API不变；独立JS/TS生命周期16GET/各21文件保护，templ依赖迟到响应10快照/7类型负例通过；完整平台/资源未验。 |
| v1.4 | 2026-11-16 | 同alpha.9完成冻结安装/基线生成/双UI类型生产及浏览器，6基线不变；历史归档冻结，完整平台和资源仍未验。 |
| v1.3 | 2026-11-15 | 接入同alpha.8归档并保持alpha.7冻结；双UI类型/生产/UI各8项/页面各4次请求及templ依赖Chrome迟到响应通过，6份基线不变，完整平台/资源仍待验。 |
| v1.2 | 2026-11-09 | alpha.7同包与只读基线/双UI生产验证；报告partial与独立vue-tsc分层，主动422保留控制台记录，文件载荷文字不作SDK版本证据。 |
| v1.1 | 2026-11-07 | 记录HTTP200/code401原体与宿主策略分离、无认证声明需显式fallback，以及真实网络/性能缓冲计量边界。 |
| v1.0 | 2026-11-07 | 从本次实质修改起补记；记录新AE双配置/静态调用、精确归档和本地协议验证边界。 |

- [macOS 接续初验（2026-10-20）](../verification/macos-20261020.md)：记录宿主双 UI 浏览器/构建结果、新 AE 候选 SHA 与未完成的固定工具链/原包验收。

- [提交署名与旧、新 SHA 映射](../verification/author-attribution-20261020.md)：用户指定 natureworkds 身份、原内容不变及 Mac 本地配置要求；历史改写后按映射引用旧验收记录。

- [Mac 接续实施与验收](../tasks/mac-handoff.md)：换机前成果提交、仓库外 tarball 校验/恢复、Mac 待验项和 V1/V2 接续台账；候选供给/依赖/工作流变化时更新。

- [V1 / V2 范围与实施状态](../development/v1-v2-scope-and-status.md)：2026-10-20 汇总已确定范围、主要本地验收、未闭合交付项和 V2 路线；范围/依赖/证据或发布状态变化时更新，不把 Pont 候选和未来工具链升级算作已批准任务。

- [app-vite 上游修复核验](../verification/app-vite-upstream-20261018.md)：截至本次官方最新 3.10.3 尚未修复扩展 Windows 路径，发布源码与受控复现已核对；新版本发布后重验，不能据此撤补丁。

- [Quasar 路径补丁与安装链](../../patches/README.md)：修复对象、Windows 原因、自动应用、生成器继承与升级撤除；固定版本或 pnpm 改变后重验。

- [工程目录与业务扩展约定](../development/directory-guide.md)：完整目录职责、业务域扩展点和机器检查边界；目录、依赖方向或生成器变化时复查。

- [新手架构与调用图解](../architecture/README.md)：宿主与请求扩展的职责、启动与初始化边界；含源码基线、交互图和维护方法，入口/协议变化时重验。

- [Quasar CLI 迁移实测](quasar-migration.md)：固定版本的入口、类型、路由与 Options API 前提；升级后重验。

- [生成器与验收经验](generator-and-validation.md)

- [历史清理与来源辨别](../verification/history-cleanup.md)：保留提交脉络、核对新旧标识、阻止未清理历史回流；备份不能公开。

2026-12-28 · [通用平台运行时与宿主装配](v3-platform-runtime.md)：普通Vue/NDS两类宿主、同一插件事务及五共享单例。
