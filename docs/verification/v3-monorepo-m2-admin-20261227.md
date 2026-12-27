# Monorepo M2-03：通用 Admin Shell 与可信导航验收

2026-12-27 · Linux x64 / Node 22.22.2 / pnpm 10.29.2 / Chrome Headless Shell 156.0.8078.4。基线 M2-02 恢复点 81d82b9190df627316e425bfcc4801cbf47da5e7，远端原版 f5560e61。私有候选，未推送、未发布注册表、未触发 CI。

## 一、架构及改动边界

- `@nds/shell/admin` 和 `admin.css` 是实际编译的通用 Admin Shell、顶栏、侧栏、Tabs、品牌标记、菜单图标/递归及设置抽屉。纯 Layout/Nav/Controller 保持独立入口，Vue/TDesign/Icons/VueUse 作为可选 peer；纯入口实测无需 Vue。Admin Shell 实际 JS/CSS 不依赖 Quasar 或 UnoCSS，使用语义 Less 与 CSS Variables，结构变量从原宿主迁入，保留原测试标记和 TDesign 公开槽位/事件。包内没有 host Store、Router、PluginHost、Auth、Studio 或 root src 的引用。实际独立编译时审计拒绝 TDesign 私有 :deep；源依赖边界单测，根审计扩展。
- NDS 保留最薄适配层：组装路由/插件导航、当前路由、过滤有效 Tabs/面包屑，应用提供用户数据/可选命令、首页、品牌资源和主题草稿/显示状态、唯一设置事实源。Studio 只通过可选 slot 传入，Shell 不导入 Studio。宿主继续 Store + Runtime 事务，不复制布局、主题或权限状态。
- 部署 `navigationResources` 可选、默认空，菜单只能引用已审核注册 ID，而不是直接 URL。内部路由仍由 Router 执行；iframe 使用稳定 `/_nds/embedded/:resourceId`，有唯一菜单高亮/Tab/面包屑并在退出/关闭标签时卸载，未知 ID 拒绝且无 iframe/Tab。外链通过同一 adapter 按注册表 new-tab/same-tab，初始 URL exact HTTPS 或同源 HTTP 允许列表，不添加 token，新窗口 noopener/noreferrer，外链不伪造内部路由/Tab。资源 schema 严格、错误策略整份关闭而不阻塞原功能；保留已有 SDK ShellType，插件明确不得注册 /_nds 保留 namespace 和 alias。
- iframe 默认 sandbox 无额外权限，可选启用 scripts/forms，不允许 same-origin、顶层导航、popup/download 等；部署允许 frame-src 添加文档生命周期内 CSP，服务器原 CSP 仍应配置；可选已登记 fallback 外链，始终显示无法嵌入说明，CSP违规显式提示，但不以 generic load 声称能够检测所有 XFO。浏览器 cookie/SSO 按站点自身策略，本阶段不实现真实授权或凭据桥接。外链只验证初始信任 URL，不宣称能约束目标网站之后的导航。详见 [新手接入与安全说明](../knowledge/v3-shell-admin.md)。

## 二、真实专项与失败闭环（均为受控测试资源，无真实外域调用）

- 真实 Shell tgz 安装到独立原生 Node 无 Vue、可选 Vue controller/类型、以及无 Quasar/UnoCSS 的普通 Vue/TDesign/Router 工程。Chrome /portal 实际六布局、56px 顶栏、菜单路由、Tabs、无额外外域请求、零页面错误。生成 CSS/JS 产品明确入口及声明，不要求消费源码。
- 真实 Chrome 156 导航专项：注册GIS示例 iframe 实际进入、搜索、深链刷新、标签选中与关闭卸载 iframe；GIS 两次请求（含刷新），重定向反例1，XFO拒绝示例1，未授权目标0；fallback 及直接 menu new-tab 2次、同tab 1次，popup 无 opener/referrer、host URL/Tab 不被外链改写；无效 ID 与错误配置关闭，无显式 Authorization；pageErrors=[]。Chrome 实际响应由 Playwright synthetic HTTPS 路由控制，不是生产企业 SSO/CDN。
- 首次 UI 稳定性测试 89 导航几何+74 tabs 已通过，官方折叠侧栏期望 64px 实际65px。独立实际 M2-02 Admin dist 与新 Hybrid Chrome 同条件测得旧 aside64、内 menu64、border0/style none；新 aside65、内menu64、border1/style solid。语义 CSS 将原无实际 border 的 utility 改成显式 solid。修正为原零结构 border，严格原断言（64px）不变，实际 old/candidate 侧栏/内menu/box sizing/border 全等价；记录 MEM-0065，保留失败/诊断和重验原始日志。
- 首次完整根治理报告历史文档 5 个断链，挪动的组件已无原路径；更新当前知识索引和历史审查链接，标明历史锚点原基线含义。无产品改动，MEM-0066；同一候选硬门禁复验通过。精确 lockfile 仅增加 Shell dev importer 现有依赖项，没有既有解析漂移，首次冻结安装实际通过。

## 三、完整回归

最终类型/SDK、64/64 单测、10/10 治理测试及硬门禁通过。Hybrid、插件生产构建，原 M1–4 E2E，官方964 roots/8 Screen映射与版本/源/额外规则零未批准差异，28/54/20与Screen243；资源专项与11组双Tab主题/布局事务全部过。最终完整主题稳定性89/74/80、六布局/搜索/四级递归/动态插件/深链、20往返、RAF/CSV/Screen，styleNodes=1，监听/图表/observer=0，pageErrors=[]。不以初始失败替代最终真实回归。

- M5 20轮净增0.14 MiB（17.24 →17.38），无活动插件、style link、action 残留，零 pageErrors。独立 Screen 实际生成图30 chunks/1853 rendered modules（增加通用部署导航配置解析），禁项包括 Admin UI、Host navigation/embedded page、主题编译器及 Studio，实际 forbidden/missing/Studio/Admin CSS 均空。启用远程资源及可信 frame 策略仍 Screen/Blank 零远程资源/iframe 请求、Admin字体/Store/FramePolicy 不存在，直接 Admin嵌入路由安全 redirect到Screen，未知路径 Blank 与历史、Popup/插件通过。Admin 独立构建及产品矩阵通过，Hybrid 恢复成功。
- 真实四包独立 NDS consumer 使用安装 dist，不靠 workspace源码。类型/生产构建、/portal 参数菜单详情42返回、主题保存/刷新及 Screen 往返通过，无页面错误。
- 首次在真正仓库外的新生成 Screen 工程安装中，Shell 新 Vite 源库仅有 tsconfig.admin.json，向上发现尚未 Quasar prepare 的宿主 tsconfig，实际报缺 .quasar/tsconfig.json。与 M1-03 同根因；增加 package 本地 tsconfig.json，声明工程 extends 本地。实际根 Shell build 过，**18/18个 dist 文件 SHA256 前后逐项一致**（[前](v3-monorepo-m2-admin-20261227/shell-dist-before-tsconfig.sha256)、[后](v3-monorepo-m2-admin-20261227/shell-dist-after-tsconfig.sha256)），因此此前真实产品回归仍对应同一产品字节。根类型/治理复查通过；从另一个带空格空目录实际全新生成、首次安装、类型、生产构建、Screen graph30/1853和实际 Chrome /portal/screen/command 深链，configLoaded、Admin样式/Store缺席、Studio0、pageErrors=[]，原失败与 MEM-0057 第二事件均保留。
- G1 原 f5560e61 独立生产 dist 同源回退实际 old→new→old→new，通过配置/主题/布局记录和 key 完整保留，旧版加新 config 严格拒绝负例保持，完整旧 release 含 config 原子回退，不清用户设置。

## 结论

产品提交 `01bd2092869fc74856f4fab39ba7300236ee2a6f`。实际 [退出表](v3-monorepo-m2-admin-20261227/exits.tsv)：49次退出0、3次初始非零（折叠侧栏、旧文档链接、首次生成包本地 tsconfig），每项实际修复并复测成功，原始日志/图保存在阶段证据。**M2-03 通过，14/30 项。** 下一步 M2-04 真正独立 Screen/Blank 与最小 Custom Shell 扩展；M2-05/G2 完整联合产品与安全导航、M2-06 Logo/menu 远程策略、M3 独立版本发布与互为插件、M4 真实身份/权限、原生 Mac/Windows 、100轮/托管 CI 仍为后续门禁，当前不得视为真实后端权限或真实企业外部系统验收。未推送远端或发布。
