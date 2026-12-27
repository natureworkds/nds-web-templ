# Monorepo M2-04：独立 Screen、Blank 与最小 Custom 壳验收

2026-12-27 · Linux x64 / Node 22.22.2 / pnpm 10.29.2 / Chrome Headless Shell 156.0.8078.4。基线 M2-03 恢复点 5cd810d79b09bf1129904f6f36976e986741caef，远端原版 f5560e61。私有候选，未推送、未发布、未触发托管 CI。

## 一、架构及改动

- `@nds/shell/screen` 与 screen.css、`@nds/shell/blank` 与 blank.css 是实际独立编译入口，不加载 Admin UI、Router、Pinia、Quasar、Uno 或 Studio；大屏拥有尺寸计算、1920×1080 scale/fluid HUD、ResizeObserver 和清理、局部弹层及可选宿主命令回调。Blank 是最轻容器。Shell 结构与主题 owner 分别管理，公共模块仅允许轻量 Vue helper。
- 宿主依然拥有 Router、插件路由注册、产品能力守卫与单一全局 Theme owner。独立 Runtime Blank 支持宿主只读明暗偏好，默认 light/#0052D9，既不读取也不编译 Admin Profile。Screen 固定暗色/#38BDF8，业务局部 Token；最小 Custom 为 trusted local portal，只有局部 Token，没有 Admin 菜单或第四种 SDK 能力。原 SDK ShellType 不变。未知、能力不匹配、远程任意实现 ID 或当前产品不支持的实现转明确中立 Blank 拒绝页；内置已知跨产品路由保持兼容重定向。
- 实际主题域前后对比见 [原问题](v3-monorepo-m2-non-admin-20261227/hybrid-blank-before.txt) 与 [最终 Hybrid](v3-monorepo-m2-non-admin-20261227/verified-hybrid-domains.txt)：旧版 Admin dark/#E34D59 下 404 Blank 仍 dark/红色、CSS22668；新 Admin auto dark/红色22668/媒体监听1 → Screen dark/蓝色 CSS0/监听0 → Blank light/默认蓝 CSS0/监听0 → Custom 仅局部 Token → Admin 精确恢复原 CSS22668 和保存的 auto/red，单一 style owner，旧草稿取消，动态插件卸载回退，零页面错误。未删除用户记录。
- [实际独立 tgz](v3-monorepo-m2-non-admin-20261227/verified-non-admin-pack.txt)：Shell/Runtime/Core 三个真实 archive，独立普通 Vue/Vite/Router 的 Screen、Blank、Custom 各自构建并安装 dist，实际 /portal 深链刷新；模块数959/958/957，禁止依赖0；大屏 resize/弹层、Blank 明暗切换、Custom未知ID拒绝。独立 Admin 普通 Vue 六布局继续通过。接入方法见 [Shell 独立开发指南](../knowledge/v3-shell-non-admin.md)。

## 二、三个真实失败与闭环

1. 初次稳定性回归 89/74 后，Screen AI Drawer Escape 后的返回 Admin 按钮被 mask 拦截。旧实际 dist 关闭态 pointer-events:none，新通用 child pointer-events:auto 覆盖原状态。移除强制规则后的第二轮实际下拉仍无法点击：父容器 pointer-events:none 继承给选项，命中右侧 HUD。改为零面积局部 portal root、overflow visible，不改变 TDesign 打开/关闭状态，不修改原断言、不强制点击。两次初始失败和诊断保留（MEM-0068）。[真实下拉及 Escape 后点击](v3-monorepo-m2-non-admin-20261227/popup-portal-real.txt)、[1080P/4K 两模式 Select/Dialog](v3-monorepo-m2-non-admin-20261227/popup-portal-m3.txt) 与完整稳定性重验全过。
2. 完整 Hybrid 回归和 Screen 构建图通过后，独立 Screen 根路径启动实际失败，DOM 未挂载。[原始超时](v3-monorepo-m2-non-admin-20261227/verified-screen-domain.txt) 与 [浏览器 pageerror](v3-monorepo-m2-non-admin-20261227/screen-root-diagnostic.txt) 证明 Custom ID 重复注册。Screen-only 兼容 redirect 数组和明确拒绝路由都登记同一 Custom ID；仅从 redirect 数组去掉 Custom，保留 Host 注册冲突检查及显式拒绝。MEM-0069。最终独立 Screen 根路径启动、已知内置 Admin/iframe 兼容、未知 Blank/不支持 Custom、深链 query/hash、历史前后、局部弹层/主题及插件全部通过。[真实复验](v3-monorepo-m2-non-admin-20261227/screenfix-screen-domain.txt)。此修正只涉及 Quasar 的 Screen 独立 Router 入口，与 Hybrid/Admin 路由文件分开；Hybrid 前后 51 个构建输出的带哈希 assets 文件名列表逐项一致（并非完整文件 SHA 对比），并重跑实际 Hybrid 域、独立产品矩阵与实际 pack。
3. 产品提交首次 hook 使用错误的 ambient Node24/pnpm11，未产生提交；使用已固定的 Node22.22.2/pnpm10.29.2 重新执行正常 hook，提交成功，无跳过门禁、无产品改动。此执行环境错误单列，不与上述三次产品验收失败混计。

## 三、完整最终验证

- 冻结 lockfile 安装、类型检查/SDK、66/66 单测、10/10 治理及硬门禁。pnpm-lock.yaml 无差异；根 Hybrid、插件生产 build，原 M1–4 E2E、官方 964 roots/8 Screen 映射、源/规则/版本零未批准差异，28/54/20 主题专项、资源、11组双Tab事务均通过。
- 完整稳定性 89 rail、74 tabs、80 品牌几何、六布局导航与四级菜单/history/动态插件、20次往返、RAF、CSV、Screen Drawer；最终 styleNodes=1，媒体监听/图表/observer=0，pageErrors=[]。M5 20轮 17.18→17.41 MiB，净增0.23，无活跃插件/样式链接/动作残留，[实测](v3-monorepo-m2-non-admin-20261227/verified-m5.txt)。
- 独立 Screen [实际构建图](v3-monorepo-m2-non-admin-20261227/screenfix-screen-graph.txt)31 chunks/1859 rendered modules，无缺少入口、无 Admin UI/Code/CSS、无 Studio、无 Admin 编译数据。启用配置远程资源及 frame 策略仍 Screen/Blank 远程资源0、frame0、Admin 字体缺席，[实际网络证据](v3-monorepo-m2-non-admin-20261227/screenfix-screen-assets.txt)。独立 Admin 及 Screen 产品矩阵通过，Hybrid 恢复后实际四包 NDS consumer 安装 dist、类型/build、/portal 菜单、保存刷新与 Screen 往返通过。
- 真实新生成项目（带空格空目录）首次安装、类型、生产 build、[实际生成图](v3-monorepo-m2-non-admin-20261227/screenfix-generated-graph.txt)31/1859 禁项空；[Chrome /portal/screen/command](v3-monorepo-m2-non-admin-20261227/screenfix-generated-browser.txt) configLoaded、Admin 样式空/Store缺席、Studio0、pageErrors=[]。[原 f5560e61 独立生产 dist 实际 old→new→old→new 回退](v3-monorepo-m2-non-admin-20261227/screenfix-rollback.txt)通过，记录/键不变、旧版配新 config 的拒绝负例保持。

## 结论

产品提交 `7d53cdd1d8c3b5bece1341d49a1b822b9e4c85b7`。实际 [验证退出表](v3-monorepo-m2-non-admin-20261227/exits.tsv) 80次退出0，3次原始产品验收非零（两个弹层交互反例及独立 Screen 重名），均完成实际修复和复验。完整原始日志另存阶段证据。**M2-04 通过，15/30 项。** M2-05 将进一步验证六布局/两预设/明暗的 iframe/外链、独立普通消费者 root 与 /portal 历史转移及联合回归；M2-06 统一品牌/menu 资源 resolver 后才进入 G2。真实权限、SSO/企业外链、远程CDN实际部署、npm 发布、原生 Mac/Windows 与长周期发布验收不在本阶段结论内。
