# Monorepo M1-03 可选 Theme Studio 独立验收

2026-12-27 · Linux x64，Node 22.22.2 / pnpm 10.29.2 / Chrome for Testing Headless Shell 156.0.8078.4。基线 M1-02 已验收恢复点 3ab7ee8；应用原版 f5560e61。独立本地候选，未推送、未发布、未触发托管 CI。

## 改动边界

- `@nds/theme-studio@1.0.0-rc.1` 私有包，现有 Dock、Studio、五面板、主题文件、SVG 与 Less 原位迁移至包源码，保留现有官方样式与 NDS 行为；实际 Vite 多入口产物 dock.js/editor.js、各自 CSS 和 vue-tsc 类型声明。Vue、TDesign、图标、Core 与 Runtime 外部依赖，使用宿主已有单例，不带 Router、Pinia、Quasar 或 Host Store。
- Runtime 增加 `ThemeEditorSession` 反应式窄接口及 provide/inject。宿主提供已有主题事务上下文；Studio 只读取/调用主题编辑公开能力，Dock 将页面配置作为 settings 事件，宿主决定布局抽屉。主题预览、保存、取消/撤销、导入待确认、失败草稿与账号切换沿用 M1-02 事务。宿主仍有薄懒加载兼容包装器，Admin 按需使用，不复制业务实现。
- CSS 为实际预编译样式，图标为本地构建资源；不要求消费方编译 Less/SFC 或安装 Quasar/Uno、不需要远程资源。原官方许可 notice 随包保留；M3 独立版本正式发布前继续审核所有资源许可。生成器当前复制同一 workspace 包源码（M3 转实际发布物消费），独立消费验收则严格使用真实 pack 成品。
- 冻结 lockfile 仅增 Studio importer/根链接40行，既有传递依赖和 Vue/TDesign/Core/Runtime 版本不变。

## 已实际验证

- 冻结安装、Runtime 端口初始 typecheck，Studio Vite 两入口和声明编译，根 typecheck、46/46 单测、治理硬门禁、Hybrid 生产构建 exit0。编译产物 Dock/Editor JS 30.40/74.96 kB、各 CSS 5.65/7.29 kB，宿主 Admin 仍是独立懒加载的4项 Dock/Studio JS/CSS（未声明最终 Screen compiler隔离）。
- 完整 `pnpm test:theme:studio` exit0：官方四态964根 Token、额外规则、源/版本无差异；28组官方推荐与键盘/拖动，54组主题文件及实际导出/导入/失败草稿/撤销/账号/刷新，官方颜色/字体/圆角/阴影/尺寸事件与 CSS 往返，Screen243 Token、20轮、pageErrors=[]。
- **独立成品消费**：在仓库外空目录真实 pack Core/Runtime/Studio 三个私有候选 tgz，配置本地依赖（不触及 registry 发布）。Studio 只提供 dist、CSS、声明；外部依赖实际安装，普通 Vite/Vue+TDesign 应用不包含 Quasar/Pinia/Host。实际 TypeScript 与 Vite /portal 生产构建及 Chrome 156 测试，通过主题保存、取消、设置事件、实际下载 JSON 与 CSS fixed、pageErrors=[]。所有发布依赖转换为精确私有版本；正式版本发布留待 M3。

- 最终 Runtime/Core 真实独立 pack、SDK typecheck、治理10/10、插件构建、既有 M1–M4 真实 E2E 均通过，实际11组主题持久化事务和 UI 冲突/异常/资源清理通过，pageErrors=[]。
- 完整 theme:stability 首次实际 exit0：89/74/80组几何、六布局导航、账号/持久化、RAF/Screen/真实CSV、20轮主题往返，最终一份动态样式、媒体监听/图表/观察器均0、pageErrors=[]。M5 20轮净增0.23 MiB，插件/样式/动作无残余、pageErrors=[]。
- 实际独立 Screen/Admin 生产构建与产品矩阵均 exit0：Screen 无 Studio资产/请求，/screen/command；Admin 四项 Dock/Studio JS/CSS、实际打开有效，/dashboard/base；均零页面错误。**M1-04 待改造诊断**：上述 Screen 真实 index-631bdqAv.js 中仍出现 Admin persistence/schema 标记（Theme draft conflict、adminThemePolicy、brandRegenerated/retain-input），仅表明当前需要继续分离 Admin 依赖，不能把这两个标记等同于完整模块图。下一阶段要求实际 Vite module/chunk graph 与网络/CSS 验证，确保 Screen 不含 Admin 编译数据。
- 真实空目录生成首次 install 失败，保留原始日志：Studio Vite/Rolldown 读取到上层宿主 tsconfig，其 Quasar prepare 尚未执行，不存在 .quasar/tsconfig.json。成熟根应用或已编译 tgz 消费通过不能代替首次 source scaffold 安装。修为 Studio 包内独立 tsconfig.json、tsconfig.build.json 只继承包内配置。实际重新编译前后全部25份 dist 文件 SHA256 逐项相同，原完整产物实测仍适用；根 typecheck、46单测、治理复验通过。重新创建另一个全新带空格目录（328文件），独立安装、类型、构建、真实 Chrome /portal/screen/command 深链刷新均 exit0，studioAssetCount=0、configLoaded=true、adminStyleEmpty=true、pageErrors=[]，未拿宿主构建冒充生成物。MEM-0057 记录根因与实证。
- 可复查：[实际命令退出码](v3-monorepo-m1-studio-20261227/exits.tsv)、[三包普通Vue成品消费](v3-monorepo-m1-studio-20261227/initial-studio-pack.txt)、[真实产品矩阵](v3-monorepo-m1-studio-20261227/release-theme-products.txt)、[生成大屏实测](v3-monorepo-m1-studio-20261227/release-generated-retry-screen.txt)、[包内 tsconfig 修正前](v3-monorepo-m1-studio-20261227/studio-dist-before-local-tsconfig.sha256)与[修正后](v3-monorepo-m1-studio-20261227/studio-dist-after-local-tsconfig.sha256)产物摘要、[下一阶段Screen依赖诊断](v3-monorepo-m1-studio-20261227/m1-04-screen-baseline.txt)。完整原始日志和实际截图保留在阶段验收包。

## 门禁结论

M1-03 产品候选提交 `346a72bd01779b7dea71ced8d003ee9111596cc8`。独立可选 Studio 包、官方交互/主题事务与真实三包消费、完整阶段回归门禁通过。进入 M1-04 独立消费与产品资源图；M1-05资源策略及整个 G1 尚未通过。未执行原生 macOS/Windows、托管 CI、100轮 release、真实权限后台及正式发包发布，无远端推送。
