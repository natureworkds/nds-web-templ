# ADR-0005：同仓独立发包，先主题与 Shell 后权限

版本 v1.0 · 2026-12-27 · 已批准实施，验收依各阶段台账。

## 背景

现有 NDS v3 已有 pnpm workspace、TDesign 主题工作室、三个产品域和六种布局，纯主题编译的隔离打包试验已证明可复用，但应用状态、宿主路由和主题编辑器尚耦合。独立部署不等于独立 Git 仓库；保留已有根应用作为真实集成验收入口。

## 决策

- 同一 Monorepo，先 theme-core / runtime / studio，再 shell，最后集成和真实独立发包验证，之后才接 Access。包按独立 SemVer，主题组三包首期同版发布，版本和发布命令分离，禁止默认全仓 bump/push。
- 保持单一 TDesign/Vue、现有 AE 冻结包、Plugin SDK ABI 和五共享单例。Core 无 Host/DOM/Vue；Runtime 不依赖 Shell/Studio；Shell 只消费菜单和导航数据。用薄适配器逐步替代旧 Store，不复制实现。
- 本地资源为默认可靠来源。主题、Shell 使用统一语义资源 ID 和独立来源白名单，远程覆盖可选、超时/错误安全降级；不允许任意 SVG/HTML 注入、业务凭据传播或强制联网。现有插件 assetsBase 不等于主题资源授权。
- 宿主统一路由注册、插件生命周期及未来授权，Shell 拥有独立导航和主题域。Screen/Blank 按独立入口验收，无 Admin Store/Shell/Studio/编译数据；Custom 只保留受控注册契约及最小示例，沿用三种 SDK ShellType 能力，不提前扩大 ABI。
- 保存保持兼容旧单记录，主题与布局变更均有唯一事实源。跨标签页 stale 保存和稳定 appId 是新增验收项。
- 主题、Shell、包消费验收完成后再接真实权限系统，前端展示与路由/动作约束不替代服务端鉴权。

## 证据与执行

见 [V1.4 实施方案](../tasks/v3-monorepo-migration-plan.md) 与 [任务验收台账](../tasks/v3-monorepo-migration-ledger.csv)。每个 Gate 保留可回退候选和真实证据；当前方案不表示代码已迁移或 npm 已发布，发布、托管 CI、远端推送须在授权范围内。
