# @nds/shell

NDS 私有迁移候选 · v1.0.0-rc.3（2026-12-28）。

M2-01 公开纯 ESM/TypeScript 子入口 `@nds/shell/layout`（唯一六布局能力表）与 `@nds/shell/navigation`（NavTarget、NavItem、菜单切片及导航端口）。纯入口不依赖 Vue、路由、Pinia、主题或业务数据。M2-02 新增可选 Vue peer 子入口 `@nds/shell/layout-controller`；控制器只通过窄设置 adapter 使用宿主的单一记录，自己只维护标签、窄屏临时折叠、rail 和抽屉运行时状态。无需 Vue 的消费者仍可只使用两个纯入口。

叶子 target 为内部 route、可信 iframe resourceId 或 external linkId + open 策略；分组只有 children。纯切片不执行导航，也不决定权限或解析外部地址。实际 iframe/外链执行与应用资源注册表由后续宿主 adapter 提供，不能直接用任意 URL 替代 ID。现有 NDS 宿主仅接入实际内部路由，行为保持；M2-03 增加 ./admin 与 ./admin.css：实际通用 AdminShell，TDesign/Icons/VueUse 可选 peer；用 AdminShellProps 注入视图、导航、品牌、用户、命令和设置动作。独立 Vue 应用安装并注册 TDesign、导入 TDesign 基础 CSS 与 admin.css 即可；不依赖 Quasar、UnoCSS 或宿主 Store/Router/PluginHost。Theme Studio 由可选 slot 注入，实际路由/可信 iframe/external 注册表由宿主执行。M2-04 增加 ./screen 和 ./blank 及各自 CSS，独立消费者不依赖 Admin UI。Screen 受控模式和可选命令、ResizeObserver、局部弹层，Blank 最轻布局，主题 owner 由宿主负责。最小 Custom 由应用可信本地注册、仍使用既有 Blank capability，不新增第四套SDK。M2-06 AdminChrome 增加可选 `useImageAsset: AdminImageAsset`，本地默认、无需 Theme Runtime；需要受控远程的应用可传 Runtime 的 `useThemeAssetUrl`，在宿主祖先 setup 提供同一活动资源作用域。Logo 使用 logo.light/dark/compact，菜单使用 menu.<semanticIcon>，只采用已验证 Blob，否则保持本地图标/Logo。Shell 不自行发起远程请求、不允许菜单任意 URL。此候选未发布。

M4-03 增加可选 Admin `state.settingsEnabled` 与 Screen `modeSwitchEnabled`，等于 false 时隐藏相应设置入口。既有独立消费者不传时保持原行为；Screen 显式默认 true，避免 Vue 可选 Boolean 属性缺省被转换为 false。AI 命令继续由宿主按授权传入，Shell 不解析 IAM 角色，也不承担 API 权限。宿主必须同时约束实际设置动作。
