# ADR-0004：中后台主题可配置，大屏保持固定主题域

版本 v1.0 · 2026-12-24；用户确认产品边界，首版主题工作室实现。

## 背景与证据

NDS v3 同时支持中后台与态势大屏，且要求单一 TDesign UI 体系。直接嵌入官方 theme-generator 1.3.0 会通过全局样式及本地存储污染大屏，引入另一套内置 Vue/TDesign 运行时。隔离试验表明，通过结构化参数、有限的官方根 Token 与宿主单写入器可实现实时预览和大屏隔离。详见 [调研与证据](../knowledge/v3-theme-generator-study-20261224.md)。

## 决策

1. 一套宿主底座，构建级 admin/screen/hybrid 三种形态，路由级 admin/screen/blank 三个主题边界。产品配置不是安全权限。
2. 使用 TDesign Vue Next 现有运行时及 tvision-color。保留官方 MIT 预设根 Token，不将原始全局 CSS 直接注入生产，不引入 theme-generator Web Component。
3. 现有 14 项页面布局配置与版本化 AdminThemeProfile 共用 app/basePath/user 存储记录。草稿只在 Admin 生效，保存使用单次 localStorage 写入；退出页面、切号或关闭取消草稿。
4. CSS 编译器只由宿主既有样式元素写入，按根 active shell 和明暗模式限定。大屏固定暗色、原缩放与弹层逻辑不变；Screen-only 构建不包含工作室懒加载资产。非 CSS 图表消费同一解析后的 Token。
5. JSON 是结构化配置源，CSS 是明暗覆盖产物。仅允许 schema 白名单参数导入；未来若需导入官方 CSS，必须先审查 Token 类型和别名依赖、禁止全局任意规则。服务端发布与权限不在首版范围内。

## 复验与升级

更新 TDesign、tvision-color、官方预设快照和主题模型时，重跑颜色语义、五类参数、存储隔离、真实组件、路由切换及插件生命周期测试。首版与待办边界见 [主题工作室实施记录](../tasks/v3-admin-theme-studio-20261224.md)。

## v1.1 · 2026-12-24 · 官方完整参数复核后的整改

在不改变前三种产品边界及 AE/插件契约的前提下，将 AdminThemeProfile 升为 v2：兼容 v1 数据、独立灰基色、品牌生成策略、受限 Token 值和字号联动行高。重新使用官方预设根数据、官方色板算法与官方映射，修复默认深色品牌色和腾讯云语义显示错误。UI 使用现有宿主的 TDesign Vue Next；仅适配官方算法、映射、图示及交互，不引入第二个运行时。导出分为通用官方 Web theme.css 和仅 Admin 生效的 admin.theme.css。官方额外规则逐条分类：组件规则限制 Admin，Starter 示例专有规则不施加于 NDS 页面但保留在通用导出；tree 动画采用命名空间，不覆盖大屏所用全局动画。屏幕进入时立即清空主题样式内容、返回 Admin 重新生成，编辑器中使用稳定的内部控制 Token。
