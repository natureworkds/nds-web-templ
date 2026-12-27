# Monorepo M1-04 独立消费与 Screen 构建边界验收

2026-12-27 · Linux x64，Node 22.22.2 / pnpm 10.29.2 / Chrome for Testing Headless Shell 156.0.8078.4。基线 M1-03 已验收恢复点 44151188，原应用 f5560e61。独立候选工作树，未推送、未发布及触发托管 CI。

## 变更及真实依赖图

- 当前共享的 Router 和插件宿主契约保持统一。Screen-only 由 Quasar 配置选择明确的 ScreenApp/boot/router；正常 Screen/Blank 路由使用各自壳层及 Runtime，与后台六布局导航无关。已知 Admin 基础路由/插件动态 Admin 路由安全跳至 Screen，保留 query/hash；真正未知路径 Blank404，用普通导航返回 Screen。权限仍是后续 M4，不把产品 guard 当权限。
- 共享 shell-state 仅临时 shell、主题模式投影、scale/HUD、session counter。Hybrid 旧 layout 兼容 facade 和 Screen 使用同一跨壳计数；Screen-only 不创建 Admin Store。Auth 通过同步 session revision 由 Admin boot 负责主题 scope hydration；Screen boot 无 Admin 持久化依赖。插件宿主的动态 shell/mode 仍由宿主提供。Screen-only 使用独立 Runtime controller（Screen dark 与 Blank 基础 light）、基础 TDesign/Screen CSS，未读取 Admin profile。
- 新增可选 Vite generateBundle audit（NDS_PRODUCT_GRAPH_REPORT），记录真实输出 chunk 的 rendered modules 和依赖方向；不改变正常构建产品产物。首次 audit 类型检查报 Rolldown RenderedModule 无 originalLength，移除无效审计字段后类型检查和真实构建通过。原日志留存。
- 原版真实 Screen 图35 chunks、2517 emitted rendered modules；Core 4 modules、493311 renderedLength（生成器的代码长度，不等于传输字节），实际 Admin layout store/shell/路由页均在图中。零 Studio 资产不足以证明域隔离。新增真实基线负对照断言预期拒绝，保留错误。候选真实 Screen 图30 chunks、1851 rendered modules、Core模块0；禁止 Admin shell/store/编译器/Studio 列表空，Screen root/boot/router/runtime 正向模块全部在，Admin CSS/Studio assets 空。不是仅凭文件名或静态猜测。
- 真实独立 Screen Chrome 产品测试 pass：root /screen/command、暗色/独立根/空动态 CSS/无 Admin Store，比例/HUD、计数、实际暗色弹层、demo-map 插件当前 shell/theme 为 screen/dark；已知 Admin 深链重定向、query/hash 保留、未知 Blank404 独立 light、返回和 history back/forward，零 Studio 网络请求/polyfill 页面异常。

## 官方升级工具放入包
原实际发行版 oracle CSS/色阶、上游工具与读 widget helper、版本和源码锁及版本化例外台账集中 Core package（工具仅 dev）；根命令薄 wrapper 和真实集成测试保留。新增 devDependencies 12 个锁行，无生产算法/传递 pins 改动。迁移后 host oracle 明确读取真实 packages/theme-runtime/screen.css（原兼容 Less shim 已不含实际映射，不能用空列表假通过）；检查8个实际 TDesign 映射，missing=[], 964 四态 Token/额外规则、源、版本均零漂移；Core 独立开发工具未传 host adapter 时报告0项 adapter check，不作产品结论。

## 实际消费与回归（进展后附）
Core 真实 clean-room pack Node22/NodeNext，24 Token/36导出文件基线精确，Runtime actual pack 新 Screen-only API/SSR/类型/CSS通过；Studio 三实际 tgz 普通 Vite/Vue+TDesign 消费构建/类型/真实保存取消、settings 和 JSON 下载、/portal及无 page errors通过。根冻结安装、typecheck/SDK、46单位、10治理、硬门禁通过。
- Hybrid 生产构建、插件构建、11组真实主题事务、既有 M1–M4 E2E（包含跨 Shell 共享计数及动态插件上下文）全部退出0。完整 theme:studio 实际 exit0：官方964根 Token/额外规则/源版本零漂移，真实8项 Screen 映射无缺项，28/54、编辑/文件/官方行为、243 Screen Token，20轮且 pageErrors=[]。完整稳定性实际 exit0：89/74/80、六布局导航、旧记录/账号/RAF/Screen/CSV、20轮，最后 styleNodes=1、媒体监听/图表/观察器0、pageErrors=[]。M5-20+0.17 MiB，插件/样式/动作残余0、pageErrors=[]。
- 最终 Screen 与 Admin 各自真实独立生产构建、Screen final graph+domain、实际产品矩阵、Hybrid 恢复均退出0。最终 Screen 真实图仍为30 chunks/1851 rendered modules，禁项/缺项/CSS/Studio 全空，浏览器域 & 产品回归两者无异常。Vendor AE 与插件 ABI 契约未升级。
- **三类实际消费者**：除 Node/Core/Runtime 和普通 Vue Studio 外，仓库外真实 NDS Hybrid 工程用 tools/create 生成后一律用三份私有实际 tgz 代替本次临时项目中的 theme workspace 源码，保留 SDK。验证 node_modules 安装位置不是源路径，实际全新安装、TypeScript、Quasar 生产构建、Chrome /portal 保存腾讯云主题/刷新恢复、进入 Screen 根暗色且无 Admin 动态 CSS、返回 Admin 恢复主题，pageErrors=[]，退出0。此为本地候选 tarball 消费，不是私服发布或 M3 正式生成器策略。
- 仓库外另一全新目录生成 Screen 产品（源码 workspace 过渡方式），新安装/类型/构建 exit0，使用实际生成 dist 再次导出 Vite 图，30 chunks/1851 rendered modules、禁项/缺项/Studio/Admin CSS均空；真实 Chrome /portal/screen/command 深链刷新、configLoaded=true、adminStyleEmpty=true、adminStoreAbsent=true、studioAssetCount=0、pageErrors=[]。原生 Mac/Windows、托管 CI、100轮 release、正式 registry 及 M4 权限实测仍未到达。
- [命令退出码](v3-monorepo-m1-screen-20261227/exits.tsv)、[旧基线实际模块摘要](v3-monorepo-m1-screen-20261227/screen-before-summary.json)、[最终实际Screen图正例](v3-monorepo-m1-screen-20261227/release-screen-graph.txt)、[独立域浏览器](v3-monorepo-m1-screen-20261227/release-screen-domain.txt)、[独立产品矩阵](v3-monorepo-m1-screen-20261227/release-theme-products.txt)、[NDS实际Pack消费](v3-monorepo-m1-screen-20261227/release-packed-nds.txt)、[独立生成Screen图](v3-monorepo-m1-screen-20261227/release-generated-screen-graph.txt)、[生成Screen浏览器](v3-monorepo-m1-screen-20261227/release-generated-screen.txt)、[宿主官方8项适配](v3-monorepo-m1-screen-20261227/oracle-check.txt)、[Core独立Oracle](v3-monorepo-m1-screen-20261227/release-core-standalone-oracle.txt)。完整前后 Vite 依赖图、原始失败/预期负对照与全部实测日志保存在阶段验收包。

## 门禁结论

产品候选 `8ccd3e757b8b689378418e36e3facf75d91f430c`。M1-04 独立消费与 Screen 构建/域隔离专项、完整既有产品和功能回归通过，可以进入 M1-05 统一资源能力；**G1 仍需 M1-05验收**，不得提前进入 M2。真实外部链接/自定义 Shell/M3 发布策略与权限属于各自后继阶段，不承诺提前实现。无推送、发布、托管 CI。
