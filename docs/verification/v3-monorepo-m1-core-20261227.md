# Monorepo M1-01 Theme Core 独立包验收
2026-12-27 · Linux x64，Node 22.22.2 / Node 24.24.0，pnpm 10.29.2，Chrome for Testing Headless Shell 156.0.8078.4。基线 G0 3bd88486（应用 f5560e61）。

## 改动边界

- 独立私有候选 `@nds/theme-core@1.0.0-rc.1`：纯主题模型、官方预设、Token registry、编译、调色计算、CSS/JSON 导出、输入校验；显式 ESM 与类型声明；不含 Vue、Router、Pinia、浏览器存储、DOM 或 Host 私有模块，保留 v2 schema。官方源文件按 G0 记录校验，不改变官方真实导出结果。
- 根应用由公开包入口取代原源路径；SDK 和 AE 契约不变。临时脚手架复制同一 Core workspace 包并先构建，M3 再迁移为版本化发包消费。未发布、未推送、未触发远端 CI。
- 实际发布物内附 bundled dependency inventory 和第三方 notice 证据。当前 tvision-color tarball 的 ISC 元数据存在，但单独 LICENSE 文本缺失，正式发包前需 M3 核验授权来源；不生成虚构许可证，不宣称公开发布就绪。

## 已实际验证

- Core pack：独立临时消费者安装实际 tgz，Node 22 和 24 各自 Native Node/NodeNext 类型解析，24 Token Map SHA256 和 36 CSS+JSON 文件 SHA256 与 P0 12 profile 基线逐项一致；旧 v1、异常导入、UTF-8 64KiB 限制、过时 schema 参数与 notices 通过。
- Typecheck、42/42 单测（含 Color 格式官方算法比对）、10/10 治理单测和硬门禁、Hybrid 生产构建、插件构建、既有 M1–M4 E2E 通过。
- 完整 theme:studio：实际官方发行包四态 964 根 Token 及规则、版本、来源无漂移；主题文件 54 组、官方推荐集成 28 组；保存/撤销/取消、导入/导出、大屏 243 Token 和 20 轮稳定性通过。
- 第一次完整 theme:stability 未通过：top 隐藏顶栏下叶子点击后仍停留 workbench。保留原日志。使用 G0 Admin 与新 Hybrid 真实浏览器各 12 轮定向实验，原版第 7 轮发生指针按下目标与释放目标不同、折叠组仍处过渡的实际 trace（原版 11/12，候选 12/12）。在测试 helper 等待真实过渡 class 消失，未改变业务路由与 CSS、未削弱路径断言或添加强制点击；定向复验 24/24。不能据此断言所有历史类似症状根因均一致，见 MEM-0042。

- 完整 theme:stability 复验命令实际 exit 0：89 导航轨、74 多标签滚动、80 品牌几何、六布局导航、20 次完整生命周期往返、RAF 竞争与 Screen AI Drawer、真实 CSV 全部通过；最后 styleNodes=1、autoMediaListeners/activeCharts/activeObservers=0、pageErrors=[]。
- M5 20 轮 exit 0：warmup 16.86 MiB → final 17.09 MiB，净增 0.23 MiB；残余插件、样式链接、动作均零，pageErrors=[]。100 轮 release 仍待后续 Gate。

- 仓库外带空格的空目录独立生成 screen-check（/portal/），新目录 `pnpm install --prefer-offline`、`typecheck`、`build` 各退出0；用真实独立 dist 运行 generated-screen-parity：刷新 /portal/screen/command、studioAssetCount=0、configLoaded=true、adminStyleEmpty=true、pageErrors=[]。详见 [实际浏览器输出](v3-monorepo-m1-core-20261227/generated-screen.txt)。M1-04 完整构建图、Runtime 与 Studio 独立入口门禁尚未到达。
- 真实证据：[命令退出码](v3-monorepo-m1-core-20261227/exits.tsv)、[原版动画复现](v3-monorepo-m1-core-20261227/nav-hidden-top-repro-2.json)、[实际复验](v3-monorepo-m1-core-20261227/nav-hidden-top-motion-gate.json)。原始日志（包括首次失败）另存阶段验收包；复现脚本依赖本次 G0 Admin 生产 dist 与候选 Hybrid dist，需按脚本同等路径配置，不能使用来源不明的 dist。

## 门禁结论

M1-01 产品候选提交 `1455603514ba440483f78307c7a3d9e5ba77b7c7`。纯 Theme Core 独立打包和行为等价门禁通过，进入 M1-02 Runtime 与旧存储事务。尚未达到 G1：Runtime/Studio/资源/完整独立消费未完成，双 Tab 持久化旧反例仍待 M1-02 修复。未执行原生 Windows/macOS、托管 CI、100轮 release、企业私服发布和真实权限联调。旧记录和 SDK/AE 未改，保留回退基线。
