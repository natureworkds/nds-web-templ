# Monorepo M2-05：六布局、独立 Shell 与可信资源导航联合回归

2026-12-28 中国时间 · Linux x64 / Node22.22.2 / pnpm10.29.2 / Chrome Headless Shell156.0.8078.4。基线 M2-04 c5b1e7f5deced2f1e7159c5c4c9aea9f9585ced7，远端原版 f5560e61。私有候选，未推送、发布或触发托管 CI。

## 一、测试覆盖与收敛

新增 `pnpm test:shell:navigation:matrix`。分别使用实际 Hybrid 与独立 Admin SPA 构建（通过 NDS_HYBRID_DIST、NDS_ADMIN_DIST 传入 dist），每个产品6种布局 × 2种官方预设 × light/dark（24），另6种隐藏顶栏（默认浅色），总60组。每组干净浏览器上下文，使用受控合成 HTTPS 域名和浏览器拦截响应，无真实企业外部服务请求。

- 实际保存布局、预设、明暗、多标签和面包屑，再通过对应的 side/top/split/rail 真实菜单进入已审核 iframe ID；校验活动叶、rail/根选中状态、canonical URL、沙箱和 no-referrer、Tab/面包屑，真实 iframe 加载，刷新再次发出请求且保存设置仍生效。
- 真实菜单外链打开新标签，无 opener/referrer/Authorization，宿主 URL、Tab、iframe 请求计数不变。实际右键关闭当前 Tab 导航回首页并从 DOM 移除 iframe 与 Tab。60/60 组全过，页面错误均0，详见 [实际矩阵](v3-monorepo-m2-joint-20261228/targeted-joint-matrix.txt)。原可信资源专项仍验证直接未知 ID、无效配置、CSP 阻止未授权重定向、禁止嵌入 fallback、同页外链等负例（见上阶段 M2-03 契约）。不宣称解决真实外部 SSO、XFO 自动检测或权限。
- 普通 Vue 消费者不靠工作区源码，真实 archive 安装与构建：Admin 两个独立 base / 与 /portal/，各六个布局、56px 顶栏、菜单和 Tabs、根路径跳转、真实 detail42→73、前进后退与刷新；[Admin 证据](v3-monorepo-m2-joint-20261228/verified-admin-pack.txt)。Screen、Blank、最小 Custom 分别两个 base，共6个独立构建实际验证同样的根跳转、参数、历史与刷新；保留大屏尺寸和弹层、Blank独立明暗、Custom拒绝及历史回退，rendered modules 959/958/957、全部 forbidden=0、页面错误0；[非Admin证据](v3-monorepo-m2-joint-20261228/targeted-non-admin-pack.txt)。Custom 无 Admin，普通消费者无需 Quasar 或 UnoCSS。

## 二、真实问题闭环

初次矩阵前27组通过，第28组 Hybrid mix-horizontal/Tencent Cloud/light 的 iframe 刷新与新页外链隔离成功，Tab 右键关闭却被顶栏悬停菜单挡住。首次独立重试通过，第二次再次实际失败。浏览器命中栈证明：顶栏的工作台菜单与 Tab context dropdown 均为官方 popup 默认 z-index:5500；工作台菜单矩形覆盖关闭动作，命中工作台叶而非关闭当前。详见 [原始失败与命中栈](v3-monorepo-m2-joint-20261228/mixed-hover-repro-1.txt)。

新增明确重叠反例：Tab 右键后实际 hover 相邻顶栏工作台，两个菜单同时可见；[原版实际再现](v3-monorepo-m2-joint-20261228/mixed-hover-explicit-before.txt)真实关闭点击继续超时。使用 TDesign 1.21.1 公共 Dropdown `popupProps.zIndex` 提升明确用户操作到5501，比官方通用 popup 层5500高1；只影响 Tab context menu，不覆盖私有选择器，不改变全部 Popup、路由、主题或菜单数据，不强制点击。实测 [浅色](v3-monorepo-m2-joint-20261228/popup-layer-real.txt)、[深色](v3-monorepo-m2-joint-20261228/popup-layer-dark.txt)都通过，两菜单同开时真实命中关闭动作，关闭后 iframe 与 Tab 释放。全60组再次通过。MEM-0070记录同一个问题的多个真实复现，不重复计数故障根因。原日志、截图和修复后证据均留存。

## 三、全量回归

- 冻结安装，lockfile 不变；类型/SDK、66/66 单测、10/10 治理和硬门禁，实际 Runtime、Shell 纯/可选 Vue、普通 Admin 与非Admin packs，Hybrid build、M1–4 E2E、受控外链/iframe 负例、插件 build、官方 964 roots/8 Screen 映射及28/54/20专项、资源与11组双Tab事务均通过。
- 89 rail、74 tabs、80 品牌几何、六布局动态插件/四级菜单/搜索/历史、20次跨壳往返、RAF竞争、Screen暗色弹层与CSV完整通过，最终 styleNodes=1，autoMediaListeners/charts/observers=0，pageErrors=[]。[20轮真实压力](v3-monorepo-m2-joint-20261228/verified-m5.txt)：17.17→17.40MiB，净增0.23；活跃插件、样式链接、动作残留均0。
- 独立 [Screen实际运行](v3-monorepo-m2-joint-20261228/verified-screen-domain.txt)与 [构建图](v3-monorepo-m2-joint-20261228/verified-screen-graph.txt)31 chunks/1859 modules，缺项/禁项、Admin JS/CSS、Studio均空；开启远程资源或frame配置仍Screen/Blank远程请求0，Admin字体不加载。实际独立 Admin/Screen产品矩阵通过、Hybrid恢复并完成真实四包NDS消费（/portal、菜单、保存刷新、Screen往返）。
- 重新生成带空格目录独立 Screen 工程首次安装、类型、生产构建，[真实图](v3-monorepo-m2-joint-20261228/verified-generated-graph.txt)31/1859、禁项0，[真实Chrome深链](v3-monorepo-m2-joint-20261228/verified-generated-browser.txt) configLoaded、Admin样式空、Store缺席、Studio0、零页面错误。原版 f5560e61 同源完整版本 [old/new/old/new实际回退](v3-monorepo-m2-joint-20261228/verified-rollback.txt)通过，存储键和记录不变，原版错误使用新版配置负例保持。

## 结论

产品提交 `2e3bcc3a67a9c2944f78984430b9dcb866cf698b`。[真实退出表](v3-monorepo-m2-joint-20261228/exits.tsv)43次退出0、3次同一上下文菜单实际失败/复现均已修复复验。**M2-05 通过，16/30项。** 下一步 M2-06 使用已有 Runtime 受控资源解析器提供可选 Logo / 菜单语义图标覆盖，默认本地、可离线、失败降级并保护所有布局；该任务结束后才能通过 G2。M3 真实发包契约/独立版本/互为插件、M4 真实权限、实际企业 CDN/SSO、原生 Mac/Windows 与后续发布验收仍未完成。
