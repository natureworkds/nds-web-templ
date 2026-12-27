# Monorepo M1-02 Theme Runtime 与主题/布局事务验收

2026-12-27 · Linux x64，Node 22.22.2 / pnpm 10.29.2 / Chrome for Testing Headless Shell 156.0.8078.4。基线为 M1-01 已验收恢复点 80a53fb；应用原版 f5560e61。独立工作树，未推送、未发布、未触发托管 CI。

## 改动边界

- 独立私有候选 `@nds/theme-runtime@1.0.0-rc.1`，显式 NodeNext JS/d.ts、Vue peer、Admin/Screen/Vue/持久化入口及 Screen CSS。共享每文档样式 owner、最新 RAF、dispose；系统明暗媒体查询生命周期和草稿状态位于 Runtime；纯算法仍由 Core 提供。Shell/Router/Pinia/业务和权限未进入 Runtime。
- 原单条扁平设置记录（schema v2）、原 key 构造与旧记录回退保持兼容，不拆键、不在读取时写入。新生成工程提供明确 VITE_APP_ID；既有项目修改显示标题前应先固定旧有效 app ID，避免另起 key。宿主 layoutStore 通过单一响应式 StyleConfig 与 settings-session 协调主题/布局合并写入，兼容原调用接口。
- 浏览器支持 Web Locks 时，以同一 app/base/user key 的独占 lock 串行读取最新记录、合并具体字段并写入；草稿起始 fingerprint 与最新已保存主题冲突时拒绝覆盖并保留草稿，保存等待实际事务；切号/取消/卸载导致旧 scope/epoch 无效。存储读/写异常不被当作空记录；原记录和草稿保持。无 Web Locks 时只保证当前标签内串行，明示限制；不宣称 localStorage CAS 或不支持锁时跨标签强一致。
- Screen 样式 byte-for-byte 从现有 Less 纯 CSS 内容迁至 Runtime 的 screen.css，原入口为薄兼容层；Admin/Screen controller API 分入口。宿主仍处于阶段性集成，完整 Screen-only 不含 Admin 编译数据和 Studio 的模块图/独立包三方消费还需 M1-04，不应将这一阶段误述为全部 G1。

## 环境恢复与实际检查

首次定向脚本报告：两种交叉写与并发写进入冲突测试，定位到全局 locators 命中 Studio 与隐藏 SettingDrawer 两处状态反馈导致 strict violation；改为同样文本断言限定在 Studio footer（未改产品断言）。修正并增强存储读取异常后，10 组实测通过。其后最终候选简化 style ref 及迁移 Screen CSS，运行完整门禁时云端临时工作树消失。源代码通过已保全 M1-01 Git bundle + M1-02 精确 SHA256 patch 完整恢复；旧最终日志不可用，下面结论来自恢复的同一候选重新完整实测，不使用未知结果。恢复过程中冻结安装重新成功。

- Node22 类型检查、SDK 类型、46/46 单测、10/10 治理测试及硬门禁（无失败、无跳过）。Core 实际 pack 独立消费 24 Token Map/36 导出文件基线摘要一致。
- Hybrid 生产构建、插件构建，既有 M1–M4 真实 E2E 通过。
- 真实 Chrome 10 组事务：两顺序（主题→布局、布局→主题）、并发（不同字段）、UI 草稿冲突、锁等待中切号、锁等待中关闭、注入实际 setItem/getItem 异常保留非默认已保存主题与草稿、无 Web Locks 单标签降级、真正 dispose 后无动态 style/系统媒体监听；全部通过、pageErrors=[]。两页重新加载均保留最新主题与布局。
- 官方实际发行包四态 964 根 Token 与额外规则、源和版本差异 0，Screen 必需 Token 缺项 0。后续完整 UI/稳定性以实际结果补充。
- 完整 theme:studio 实际退出0：28组官方推荐面板/键盘拖动、54组主题文件、实际官方颜色字体圆角阴影尺寸与 CSS 下载/往返、保存/撤销/取消、失败保草稿和用户隔离、Screen243 Token、20轮往返，零页面错误。
- 首次完整 stability 执行失败，原始日志保留：临时 `persist:false` 的 dual-column 几何夹具，随后实际 UI 只保存 showRailTitle，按字段合并读取 durable side，故回到 side 而不再有 rail label。该行为是防止预览字段被误保存的新契约；不是降低 UI 断言。追加实际双标签事务负对照，明确证实仅预览的布局不被后续独立 title 写隐式持久化，11/11 事务通过、页面零异常。仅修改夹具进入真实 UI 操作前显式持久化初始布局，保留原可见性、刷新、账号和几何断言；已复验导航轨89组通过。详见 MEM-0055 与实际退出码/失败日志。
- 第二轮 stability 原真实错误：89/74/80、六布局导航通过，但 Alice 设置 dark/#00A870 后测试未等待异步事务便立即 reload，观察到上次提交的 light/#E34D59。调整测试明确 await 两次实际设置事务并断言 [true,true]，对 Alice/Bob 保留原严格刷新/账号/品牌断言，保留故意安排的 RAF/reset/scope 竞态测试；同一产品第三轮全量 stability 实际 exit0：89/74/80、六布局导航、账号及旧记录回退、20轮、RAF/Screen/CSV 全通过，最终 styleNodes=1、autoMediaListeners=0、activeCharts=0、activeObservers=0、pageErrors=[]。MEM-0056 记录原失败。
- 私有 Runtime 与 Core 实际 pack tarballs 安装在独立临时消费者，真实 Node 原生 ESM/SSR、NodeNext TypeScript declarations、Vue draft 与 persistence API、明确 Screen CSS 文件字节等同原 CSS；Screen 入口和 style-owner 的 JS 无编译器/Vue/Admin imports。实际 Pack manifest Core 依赖定为 1.0.0-rc.1，Vue peer ^3.5.34。完整 host 构建图无 Admin 的验证仍属 M1-04。
- M5 20轮压力测试 exit0：warmup 16.96 MiB → final 17.12 MiB，净增 0.16 MiB；activePluginIds=[]、残余 style/action=0、pageErrors=[]。100轮 release 属后续门禁。
- Screen、Admin 与 Hybrid 恢复的三份真实生产构建分别退出0。独立产品矩阵真实 Chrome 156：Screen studioAssets=[]、studioLoaded=false、/screen/command；Admin 4项 Studio/Dock JS/CSS、按需加载、/dashboard/base，均 pageErrors=[]。此处只证明产品构建边界与现有隔离约束，不能据文件名宣称 M1-04完整模块图无 Admin 编译器。
- 仓库外带空格的空目录独立生成 screen-check（/portal/），315文件，实际环境 `VITE_APP_ID=screen-check`，本地 runtime/Core workspace 链接都在独立生成目录。独立新安装、类型检查、生产构建均 exit0；真实 Chrome /portal/screen/command 深链刷新、configLoaded=true、Studio资产=0、adminStyleEmpty=true、pageErrors=[]。M3 将独立生成工程过渡为版本化实际发包消费。
- 可复查：[命令退出码](v3-monorepo-m1-runtime-20261227/exits.tsv)、[11组事务](v3-monorepo-m1-runtime-20261227/release-runtime-transactions-preview-control.txt)、[Runtime实际Pack](v3-monorepo-m1-runtime-20261227/release-runtime-pack.txt)、[独立产品矩阵](v3-monorepo-m1-runtime-20261227/release-theme-products.txt)、[独立生成Screen](v3-monorepo-m1-runtime-20261227/release-generated-screen.txt)。其余原始日志（包括两次完整稳定性失败）保存于阶段验收包。

## 门禁结论

产品及相关测试候选提交 `948e89e5b5a99b26eafd4bb048eff29df436f267`。M1-02 Runtime、设置事务、兼容记录及阶段回归门禁通过；可进入 M1-03 Studio 独立。G1 尚未通过，Studio 包、完整独立消费/Screen 产物依赖图、资源策略仍待后续。原生 Mac/Windows、100轮 release、真实权限/后端、正式注册表版本及托管 CI 未执行。无 Web Locks 的跨标签强一致不可承诺，保留已知限制；旧应用稳定 ID 固定步骤见知识文档。未推送和发布。
