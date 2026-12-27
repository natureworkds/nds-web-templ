# 可选 Theme Studio 包
版本 v1.0 · 2026-12-27 · M1-03 主题工作室独立

## 职责与接入
Theme Core 是主题模型/Token/算法/文件的唯一源；Runtime 管理草稿、持久化协调、样式域和 Vue 事务。Studio 是可选编辑工具条和五类面板，不直接使用 Host Store、Router 或权限接口。宿主通过 `@nds/theme-runtime/vue` 的 `provideThemeEditorSession` 提供单一 reactive ThemeEditorSession，实现自身的主题 scope、草稿与异步保存。Dock 发出 open/preview/preset/settings，Editor 发出 close；页面设置由 Shell/宿主处理，不放入 Runtime 或 Studio。

实际编译产物有 `@nds/theme-studio/dock` 和 `@nds/theme-studio/editor` 两个入口及 `dock.css`、`editor.css`；
消费者安装已有 Vue/TDesign 单例、官方组件样式，并显式导入需要的 Studio 组件和 CSS。仓库的薄兼容包装器负责懒加载，不复制 UI。默认本地图标/SVG 随构建交付，正式远程资源可选策略进入 M1-05。Screen 产品不加载主题工作室；其完整 Admin 编译数据隔离须按 M1-04 的真实依赖图门禁验证。

## 实际复验
在仓库根目录按冻结版本安装，运行 `pnpm build`、`pnpm test:theme:studio`、`pnpm test:theme:studio:pack`。后者实际打包 three candidate packages、仓库外独立空消费者安装 tgz，用普通 Vite/Vue+TDesign 完成类型、生产构建、/portal 页面、保存/取消、settings 事件、真实 JSON 下载、编译 CSS 和浏览器错误检查；不使用源码 workspace 链接。当前这些真实检查均通过（Linux Chrome156）。独立发包版本/三类生成工程全量消费及真实私服发布仍属后续阶段；本候选未发布。正式许可需 M3 审查。

库源码构建使用包内独立 `tsconfig.json`；声明构建由 `tsconfig.build.json` 只扩展包内 `tsconfig.json`，不能从上层宿主继承 Quasar 生成配置。实际首次空目录安装错误已修复，必须再次从空目录实测。
