# 独立产品入口与主题域依赖图
版本 v1.0 · 2026-12-27 · M1-04

## 产品与路由
Root Quasar 配置按产品能力选择明确入口：Screen-only 使用 ScreenApp、app-screen boot、screen-index 路由，其他产品保持现有 Admin/Hybrid 装配。独立 Screen/Blank 路由组件与 Admin 菜单路由没有实现依赖；显式已知 Admin 路径、插件贡献的 Admin 路由跳至 Screen，保留 query/hash，真正未知路径仍为 Blank 404。不能以产品可用范围替代 M4 权限。Hybrid 可在三壳间切换，宿主共享瞬时 session counter、当前 shell 与屏幕模式；主题模式只是一份实际主题 owner 的动态投影，不是第二持久化主题源。Auth 会话修订由 Admin boot 同步触发真实 hydration；Screen-only 不初始化 Admin Store。

## 主题
Screen-only 通过 @nds/theme-runtime/screen 入口独立拥有根主题属性和动态样式，Screen 暗色、Blank 基础浅色。Screen scope 使用真实 Runtime screen.css 的局部语义 Token 与基础 TDesign CSS，不继承 Admin Profile、不加载 Studio、Admin 编译器/布局结构 CSS。Hybrid 的已有 Admin 草稿关闭及大屏返回行为仍由同一主题 owner 协调。将来独立 Shell 扩展用宿主受控注册和该域自己的主题端口，不执行路由数据里的代码。

## 验证方法
在仓库根目录冻结安装后运行实际 Screen-only build：

```bash
VITE_NDS_PRODUCT_KIND=screen NDS_PRODUCT_GRAPH_REPORT=/tmp/nds-screen-graph.json pnpm build
node tests/theme-screen-graph.mjs /tmp/nds-screen-graph.json dist/spa
pnpm test:theme:screen-domain
```

报告来自 Vite 实际 generateBundle chunk rendered modules，而非扫描源码文件名；检查实际 Screen 入口/boot/router/controller 正例以及禁止的 Admin shell/page/store、Core 编译器、Studio、结构 CSS，网络不加载 Studio。已确认旧 Screen 产物虽无 Studio 文件但有真实 Admin 编译器，基线负对照拒绝；整改候选图禁止模块归零、浏览器专项通过。完整生成工程与所有产品 Gate 以实际阶段报告为准，未在此宣称 G1、原生 Win/Mac、发布或 CI 已通过。

## M2-04 补充（2026-12-27）

Hybrid Blank 原实际基线仍带 Admin mode/brand/Profile CSS；按独立域契约修正为默认中立 Blank，与 Screen-only Blank 相同。Shell UI 的 Screen/Blank 独立入口及 Custom 本地可信 ID 见 [非Admin壳机制](v3-shell-non-admin.md)。
