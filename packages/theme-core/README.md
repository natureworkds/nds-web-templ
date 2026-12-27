# @nds/theme-core

版本 1.0.0-rc.1 · 2026-12-27 · 独立纯主题候选，当前 private，未发布。

通过公共入口编译 TDesign Token、解析 v1/v2 配置、导出 CSS/JSON，Node 与浏览器通用，不依赖 DOM 或 Vue。

- 根入口是纯 API；/model 仅基础类型和常量，便于精简消费者；/official 仅供版本匹配的 Studio 使用。
- 运行 `pnpm --filter @nds/theme-core build` 生成 dist JS 和 .d.ts。
- 官方数据、许可和版本指纹见 src/official；色板依赖预构建，Zod 外置。第三方许可审核是发布门禁。

官方升级工具及实际导出基线位于本包 `tools/` 与 `oracle/`。开发验证依赖是 devDependencies，不进入生产 Core。仓库宿主通过 `pnpm theme:upstream` 调用包内工具，并传入真实 Runtime Screen CSS；Core 独立工具可执行 `pnpm upstream:check`，未传 Screen CSS 时明确报告 checked=0。
