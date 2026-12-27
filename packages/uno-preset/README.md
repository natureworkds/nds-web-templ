# @nds/uno-preset

NDS 既有原子CSS快捷规则 · v2.2.0 · M3-01 本地编译候选（未发布）。

`import presetSoybeanAdmin from '@nds/uno-preset'`（或命名导出）将通用快捷规则加入 UnoCSS 配置；宿主提供兼容的 @unocss/core 与 @unocss/preset-mini。当前锁定的 UnoCSS Core 66.7.0 公开声明还引用其自身仅列为开发依赖的 magic-string、unconfig，因此显式声明这两个类型 peer，避免依赖根目录 hoist。实际 unconfig 7.5.0 发布声明含未定义 Args，严格检查第三方声明时会报 TS2304；保留原 Preset<Theme> 公共类型，按框架既有 skipLibCheck:true 消费并实际检查用户代码及负类型例，实际 CSS 编译验证。严格声明缺陷属于该上游组合，待后续独立升级复测，不隐藏为已修复。规则不引入业务组件或主题。JS 和声明位于 dist，原规则与许可证保持。
