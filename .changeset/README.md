# NDS 包级变更集

只为公共包的用户可观察变更新增 Changeset（Markdown 前置字段列出包名和 patch/minor/major），应用业务变更不需要包版本升级。主题三包为固定版本组，其余包独立版本，模板根工程、生成器和脚本工具不参与公共包发行。

使用 `pnpm release:plan` 审查实际版本计划，不会修改版本、Git 或发布 registry。RC 转正式版本、peer 范围变化、发布渠道必须显式审查。当前候选包不等于已经发包；不要直接调用 `changeset publish`。
