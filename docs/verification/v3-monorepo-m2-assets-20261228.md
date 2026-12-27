# Monorepo M2-06：Shell 与主题资源共享解析验收

2026-12-28 中国时间 · Linux x64 / Node22.22.2 / pnpm10.29.2 / Chrome Headless Shell156.0.8078.4；基线 M2-05 e87b8faf318ddcc549141cca35ad49b4ab080aab。私有候选，未推送、未发布、未触发托管 CI。

## 一、设计与实现

- 原 M1-05 Runtime 有统一策略、资源校验请求/缓存、Blob/FontFace 及账号作用域释放，Studio 和 Admin 品牌字体已接入。M2-06 复用同一 Runtime resolver；通用 `@nds/shell/admin` 不新增 Runtime 依赖，只在 `AdminChrome` 公开可选的 `useImageAsset: AdminImageAsset` 组合式接口，普通消费者不传就使用原本地资源。NDS 宿主将现有 `useThemeAssetUrl` 传入，在同一个 `provideThemeAssetScope` 中运行。Shell 不直接 fetch，不接受导航/插件任意远程 URL，只显示宿主适配器的已验证 Blob 或本地值。
- BrandMark 明/暗/紧凑语义 ID `logo.light/dark/compact`，原本地绘制及固定容器完全保留，`object-fit: contain`、品牌可访问名称、错误降级。Logo 强制实物 SHA-256；不同变体未配置继续原本地。AdminMenuIcon 根据可信菜单 icon 的安全语义名（如 `menu.dashboard`）获取可选远程剪影；合法自定义语义可由部署清单覆盖，任意 URL/非法语义直接本地 SVG 不解析远程；未知本地语义仍按 dashboard/extension/app 回退。已验证 Blob mask 继承 currentColor，保持菜单选中态、尺寸、布局与 aria-hidden。
- 默认 local、可选 remote 或 hybrid 均先渲染本地，失败可降级。仍使用原来的 exact origin/HTTPS、CORS、MIME/格式/实际解码、摘要和体积/超时、无凭据、重定向拒绝及缓存预算；不扩大用户主题 Profile、插件或菜单字段，不引入公共 CDN。按账号/Shell owner 释放资源，独立 Screen/Blank/Custom 不安装 Admin 资源 provider。配置和独立接入见 [v1.1 资源指南](../knowledge/v3-theme-assets.md)。

## 二、实际资源专项

[Hybrid](v3-monorepo-m2-assets-20261228/strict-hybrid-assets.txt) 与 [独立 Admin](v3-monorepo-m2-assets-20261228/strict-admin-assets.txt) 各36组、合计72组：6布局×2预设×light/dark，另各6隐藏顶栏及6紧凑场景。实际 Chrome 本地/远程对比同一菜单项/Logo 的 x/y/w/h、natural size、颜色 RGBA 四通道、mask paint、aria 与 Tooltip；严格盒位置尺寸误差小于0.55 CSS px，颜色通道完全相同。默认远程0，受控延迟响应前本地图标实际渲染、Logo 可解码。每账号作用域11个已声明所用资源每项实际请求一次，包括三变体Logo、dashboard/app、自定义插件图标及 Studio color；无 Authorization/cookie。菜单404、MIME错误、含主动元素SVG、摘要错误均原本地降级；独立Logo摘要错误、远程模式离线全部 fallback；插件真实安装/卸载：合法自定义语义使用已验证 Blob，任意 URL 元数据保留 SVG、禁止域名请求0。

实际切换账号：旧已加载 Blob 全撤销、新账号独立获取；另一个独立在途用例先保持旧账号两个响应、切换新账号后加载两个新资源，释放旧迟到响应，实际仅新账号创建2个Blob，老响应0。离开 Admin 到 Hybrid Screen 与 Blank 无新请求、Blob 创建/撤销完全对应；独立 Admin 不支持 Screen 入口，其 Blank 转移释放通过。启用包含 Logo、menu、studio、font 的配置时，独立 Screen/Blank [网络专项](v3-monorepo-m2-assets-20261228/verified-screen-assets.txt)全部远程请求0，frame0，Admin字体缺席。

早期新测试两次失败为相同实际颜色序列化：`rgb(255,255,255)` 与 `rgba(255,255,255,1)` 表示同值；[原始失败](v3-monorepo-m2-assets-20261228/initial-shell-assets.txt)、[原测试重复失败](v3-monorepo-m2-assets-20261228/normalized-shell-assets.txt) 与 [原因](v3-monorepo-m2-assets-20261228/color-serialization-diagnostic.txt)均保留。等待有限 CSS transition、严格按 RGBA 四个数值比较（rgb 隐含 alpha=1），不放松颜色/几何断言或修改产品来迎合测试。MEM-0071记录此校验问题，72组最终实际严格复验通过。上述为受控合成资源，非企业真实 CDN/CSP 部署。

## 三、联合门禁与完整回归

- [严格候选60/60联合导航](v3-monorepo-m2-assets-20261228/strict-joint-nav.txt)：Hybrid/Admin六布局明暗双预设及隐藏顶栏，实际 iframe/外链隔离、刷新、关闭及混合水平重叠反例通过。
- 精确冻结安装、lockfile 不变、类型/SDK、66/66 单测、10/10 治理与硬门禁；实际 [Core Node pack](v3-monorepo-m2-assets-20261228/verified-core-pack.txt)（36文件、NodeNext声明、非法/超量/陈旧配置拒绝）、Runtime、[Studio 三包普通Vue pack](v3-monorepo-m2-assets-20261228/verified-studio-pack.txt)、Shell纯/可选Vue/独立Admin和三种非Admin真实包消费（8个 base入口及历史），原 M1–4 E2E、插件 build、官方964 roots/8 Screen映射、28/54/20主题专项、资源、11组双Tab事务均通过。
- 完整89 rail、74 tabs、80品牌几何，6布局导航/历史/插件生命周期，20次跨壳、RAF、CSV、Screen弹层，最终 styleNodes1、监听/图表/observer0、pageErrors=[]。[M5 20轮](v3-monorepo-m2-assets-20261228/verified-m5.txt)17.21→17.45 MiB，净增0.24，无活跃插件、样式链接、动作残留。
- 独立 [Screen实际域](v3-monorepo-m2-assets-20261228/verified-screen-domain.txt)与[图](v3-monorepo-m2-assets-20261228/verified-screen-graph.txt)31 chunks/1859 modules，禁项、缺项及Admin代码/CSS/Studio空；独立 Admin/Screen矩阵、Hybrid恢复，真实四包NDS消费 /portal、菜单、保存刷新、Screen往返均通过。
- 使用仓外带空格的新生成 Screen 工程首次安装、类型、实际生产构建、[图31/1859](v3-monorepo-m2-assets-20261228/verified-generated-graph.txt)、[Chrome /portal 深链](v3-monorepo-m2-assets-20261228/verified-generated-browser.txt)，无Admin Store、样式、Studio，零页面错误。完整原版 f5560e61 [old/new/old/new同源回退](v3-monorepo-m2-assets-20261228/verified-rollback.txt)通过，存储记录/键不变、旧版错误使用新版配置仍拒绝。

## 结论

产品提交 `c26972e292d0e45b25110c9d87be4cebb207f854`；[实际退出表](v3-monorepo-m2-assets-20261228/exits.tsv)53次退出0、2次真实颜色校验非零（相同根因，精确归一化后全部通过），现场原始日志保留。**M2-06 通过，17/30项。** G2 单列综合审核；随后才可进入 M3 的五个现有包标准化、独立版本、实际生成/互为插件、私服发布验证阶段。真实 IAM/CDN/SSO、发布授权与原生Mac/Windows 不在本阶段结论内。
