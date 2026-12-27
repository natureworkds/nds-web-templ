# Monorepo M2-01：六布局能力与纯导航契约验收

2026-12-27 · Linux x64 / Node 22.22.2 / pnpm 10.29.2 / Chrome Headless Shell 156.0.8078.4。G1 基线 3fea9197df67ce1593fbae316e6f890e2bfd3499。独立候选，无远端推送、注册表发布或托管 CI。

## 改动边界

- 私有 `@nds/shell@1.0.0-rc.1` 首批仅 `./layout`、`./navigation`，纯 NodeNext ESM/声明，运行时和 peer 依赖皆空，不导入 DOM、Vue、Router、Pinia、主题、宿主或业务。六布局唯一能力表从原模块移动，原宿主 import 过渡至包；旧两个入口仅是薄兼容导出。
- `NavItem` 严格区分 group children 和 leaf target；`NavTarget` 区分内部 route、可信 iframe resourceId、external linkId 与 open 策略。结构检查不意味着实际 ID 注册或授权。纯切片和条目递归共用一套算法，一级默认进入目标仍由第一个可导航叶子派生；深链按 routeName、精确路径和最长前缀匹配，保留无匹配时原视觉 fallback。保留完整 label、图标、shortLabel/空子菜单及现有 split 语义。
- 宿主实际从 Router 和 PluginHost 装配 NavItem，不把具体 :id 参数示例、路由器或后端塞入包；Header 搜索、菜单/rail 点击仅解析有效内部 route。当前阶段不执行外部网址或创建 iframe，下一阶段在宿主 adapter 实现受控 registry，M4 再接实际权限。SDK ShellType ABI 未改。
- 根构建与脚手架继承 Shell 源作为私有阶段候选，目录治理同步，M3 过渡为版本化发布。详细 [导航契约指南](../knowledge/v3-shell-navigation.md)。

## 行为冻结与测试

在 G1 原代码尚未修改前，实际 Node/tsx 计算原有 6 布局 × 两种 hide × 两种 split × 11 路由上下文（含空菜单、空分组、命名参数路由、深链、最长前缀、无匹配），共 264 次切片和 4 棵完整条目树；以 canonical JSON SHA-256 固化 `tests/fixtures/layout-slicer-baseline.json`，SHA 76bff221981bcfeeeca01446c8d8812c72aa5579fd00e3b5cf559ed1a043d571。新测试仅将 route target 表示映回原 path，不丢失其它字段，全部 264/264 + 4/4 摘要一致，能力表相等；新增 iframe/external 目标和错误 URL/类型/ID/空菜单项等正反例，9/9 专项通过。

- 根冻结安装、类型/SDK、54/54 单测、10/10 治理及硬门禁通过，均无跳过/失败。Shell 实际 tarball 安装至空 Node 工程，Node 原生 ESM、ES2022 不含 DOM 类型，正向消费与三项预期 TypeScript 错误均通过。包实际 manifest 只有两子入口，无运行时/peer 依赖。
- Hybrid、插件构建和 M1–M4 既有真实 E2E 全过；完整官方主题 964 根 Token、8 Screen 映射零未批准差异、28/54 工具条、20往返与 Screen243；资源专项默认 0 请求、可选远程安全回退、账号取消；11 组设置事务通过。
- 完整真实稳定性 89 导航轨、74 Tab 固定、80 品牌几何、六布局实际导航/搜索/多级菜单/参数路由/插件、20 往返、RAF/CSV/Screen，单 style owner 和监听/图表/observer 归零，零页面错误。M5 20轮 16.87 →17.10 MiB（+0.23 MiB），插件/action/style 残留为零。
- 独立 Screen 实际编译图 30 chunks/1852 rendered modules，新增 Shell Admin layout/navigation 模块禁项；完整 forbidden/missing/Studio/Admin CSS=[]，实际 Screen/Blank 远程策略启用仍零请求，Admin font/Store 缺席。独立 Admin 生产和产品矩阵、恢复 Hybrid 构建通过。
- 三主题包独立 NDS consumer 首次失败，真实 TS2307：造包夹具删除了 workspace:build 循环，而新增 Shell 尚未被打入 fixture，源码无 dist；保留原日志。扩展夹具为四实际包（Theme Core/Runtime/Studio + Shell），移除四份 workspace 源，确认安装 dist，真实类型/构建、/portal 菜单点击详情/42 和返回、主题保存刷新、Screen 往返，零 pageErrors，重试退出0。未修改产品代码掩盖该失败，MEM-0063。
- 仓库外带空格全新目录生成 360 文件，真实首次安装、类型、独立 Screen 生产构建通过；实际图仍为 30/1852、零禁项/缺项/Studio/Admin CSS；Chrome /portal/screen/command 深链正常、configLoaded=true、Admin 样式/Store 与 Studio 缺席、零页面错误。

## 结论

产品 commit `5a9619a9acf57a48c55ae5e9ca9872c20809cbf8`。实际 [命令退出表](v3-monorepo-m2-nav-20261227/exits.tsv)：34 次退出 0、1 次初始消费夹具失败；实际 QA 已复验通过，原日志及完整图随阶段证据包保全。**M2-01 验收通过**（12/30），可以进入 M2-02 Layout Controller。尚未完成 G2：Admin/Screen/Blank UI 独立、Custom 扩展、iframe/external 实际执行及授权、Shell Logo/menu 资源、M3 真实发布互为插件、M4 权限、原生 Windows/macOS、100轮及 CI 为后续门禁；不把当前纯类型测试描述成外链或权限已验收。
