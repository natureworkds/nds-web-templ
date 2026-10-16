# ADR-0001：迁移先保留原工程的 TypeScript 严格度

- 日期：2026-10-15；状态：采用；范围：宿主，非独立 AE。
- 原基线：源提交 a0ab2dc 的 strict=true、strictNullChecks=true；exactOptionalPropertyTypes 和 noUncheckedIndexedAccess 未启用。
- 事实：Quasar 3.10.2 生成配置额外开启这两项，第一次迁移检查因此出现大量原工程未包含的错误；生产构建已成功。
- 决定：宿主显式将上述两个额外选项设为 false，同时保留 strict/strictNullChecks=true，不通过关闭整个类型检查掩盖问题。
- 理由：本阶段只改变构建后端，不能把全量业务代码的额外类型重构作为隐含迁移前提；后续剥离业务后再评估启用，独立 AE 可从严格基线开始。
- 备选：迁移中修复所有业务页面额外错误；拒绝，因这些业务本就归 V2，会扩大本阶段改动。
- 证据：旧基线 typecheck exit=0；首次 Quasar typecheck exit=2；CLI 生成的 .quasar/tsconfig.json 与原 tsconfig 对照。完整日志在工作区本地证据目录，公开前需脱敏。
- 撤销条件：保留源码在两项开启下实际通过类型检查，并有相应回归，再删除宿主覆盖配置。
- 参考：[Quasar TypeScript 配置](https://quasar.dev/quasar-cli-vite/supporting-ts/)。
