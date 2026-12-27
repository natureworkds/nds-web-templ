# TDesign 官方主题数据来源
版本 v1.1 · 2026-12-25 · 增加发行包/组件 CSS/源码指纹门禁和候选提取。

本目录仅保留 Web 所需的上游 MIT 算法、映射、预设数据。来源为 Tencent/tdesign 的 packages/theme-generator，提交 67926e56762fd90965f116495ec987fd23ca2144；npm 发行 1.3.0，tarball SHA-256 b641bb16f7e7a5f202254c8a2e07fad9217c5095a1f722d8391043f662bf7a99。此前实际对照发行包和该提交的六份预设 CSS 完全相同。

- color-map.ts / color-preset.ts：官方色彩面板 built-in 数据；
- font-map.ts / radius-map.ts / shadow-map.ts / size-map.ts：官方主参数映射和预设；
- palette.ts：从官方 common/themes/core.ts 移植纯色板函数，去掉 DOM/storage；保留官方索引和默认腾讯蓝暗色。品牌 hover 下界保护避免无效 Token。
- preset-extras.json：独立复核的 229 条腾讯云额外规则声明和 common root 名单；保存顺序与原始属性，并记录 NDS 作用域处置。样式输出由 admin-css.ts 负责。
- 布局面板所用 SVG 来自同一官方提交的 panel-drawer/float-dock/font-panel/size-panel/common themes。

不载入官方全局挂件、Web Component、第二份 Vue/TDesign 或官方 localStorage。升级时重新对照发行版、复跑四态计算值以及 UI 行为。

升级流程见 [官方升级与产品域适配契约](https://github.com/natureworkds/nds-web-templ/blob/f5560e6127c351861888ee9299202ba17eba4a0a/docs/knowledge/v3-theme-upstream-upgrade.md)。执行 pnpm theme:upstream 实际挂载 npm 发行包，独立提取 CSS 并核对完整 Token/规则；pnpm theme:upstream:candidate 仅生成候选，不自动采纳。
