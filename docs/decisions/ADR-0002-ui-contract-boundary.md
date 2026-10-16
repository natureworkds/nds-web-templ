# ADR-0002：V1 UI 兼容表面与抽象职责

- 状态：采用，2026-10-16；Windows 同契约双库已验，Linux/托管 CI 待执行。
- 背景：36 类标签含存量 N\* 调用。菜单、v-model、插槽、浮层与反馈不能只更换组件名称。
- 决定：构建时只选择 virtual:ui-adapter；非法 UI_LIB 和未列入白名单的 N\* 标签立即失败。共享反馈接口在 src/ui-libs/types.ts；差异转换分别按表单、导航、浮层、展示拆分。
- 第三次修改评估：route store 的剥离、静态化与首页类型修正围绕同一职责，维持一个小文件；不抽出无意义转发层。UI 的共同文本/开关/确认语义由适配器承担，页面不写按库分支。包装重复只共享稳定的尺寸/选项转换，不引入任意组件和任意 props 的通用工厂。
- 类型限制：兼容声明描述存量 N\* 调用表面，antd 自身包装另行 typecheck，并以同一浏览器测试验行为；声明文件本身不是等价证明。新组件/props 必须先扩充契约和测试。
- 依赖边界：共享状态存颜色/设置和按库 override；转换分别在各适配器。Naive 专属 preset override 不解释为 Ant 字段。Ant 运行时按 ESM 组件入口加载并显式预构建；公共 CSS 由选中库稳定入口装配，避免 lazy Table JS 被提升至首屏。
- 验证：原始调用清单由 scripts/inventory-ui.mjs 生成到 docs/verification/ui-usage.json；构建模块审计禁止未选中库进入产物。当前结果见阶段记录。

- 契约说明：../development/ui-contract.md；同一套测试/生产/冷启动的最终数值见 ../verification/progress.md。26 个深导入的取舍是固定版本优化，不承诺未来版本目录相同。
