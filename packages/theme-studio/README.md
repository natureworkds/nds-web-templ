# @nds/theme-studio

私有迁移候选。可选 Dock 与 Editor 分入口，显式消费编译后的 JS/CSS；宿主提供 reactive ThemeEditorSession，由 Runtime 管理主题事务，使用已有 Vue/TDesign 单例。无 Router、Pinia、Quasar、业务 Store 依赖。Dock 的 settings 事件由宿主决定是否打开布局配置。CSS/图标由构建处理，本地资源默认，不依赖 CDN。正式独立消费、远程资源和 G1 仍按实际门禁逐步验证。

既有 SVG/主题工具条视觉资源随原项目迁移；保留官方主题生成器 MIT notice（UPSTREAM-LICENSE.txt），正式发包前按 M3 逐项复核资源来源与许可；不把私有候选视为已经获得公开发布批准。

## 使用方式
在 Vue 宿主的 setup 中，调用 `provideThemeEditorSession(session)`（导自 `@nds/theme-runtime/vue`），提供 reactive 的 ThemeEditorSession。session 是主题运行时的窄接口，包含当前作用域、明暗、草稿/撤销、保存和状态；宿主实现真实持久化和账号切换。不要在 Studio 内创建第二套 Store 或 Router。

```ts
import { ThemeDock } from '@nds/theme-studio/dock';
import '@nds/theme-studio/dock.css';
import { ThemeStudio } from '@nds/theme-studio/editor';
import '@nds/theme-studio/editor.css';
```

宿主安装同一 Vue/TDesign 组件库与基础样式；通过 Dock 的 open/preview/preset/settings 事件控制编辑器或页面配置，通过 Editor close 关闭。Editor 可以按需动态加载，Screen-only 产品不引入它。组件自身不直接调用宿主布局配置。实际空目录 Vite 消费者示例及验证见仓库测试 `tests/theme-studio-package.mjs`（先构建实际 tgz，再安装编译好的三个包，未用源码链接）。
