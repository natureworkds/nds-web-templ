# 本地质量入口，托管 CI 仍仅待审阅

新增私有根命令：`test:scaffold:unit`、`test:scaffold:consumer`、`test:scaffold:composition`、`test:scaffold:release` 以及 `test:scaffold:native`。必须明确设置候选和原始证据、平台浏览器 channel 或可执行文件、实际固定 Node/pnpm；各操作独立临时证明目录，失败保留原始 log/exit。release 仅运行本地质量入口，不等同正式发布资格：还需 S4 全门禁审计和原生平台验收。禁止自动 git push/npm publish、启动托管CI。CI 建议以 `pnpm install --frozen-lockfile`、固定 Node22/pnpm、候选 SHA验证、unit + consumer + composition 各 job、artifact保留失败日志为约束，须另授权精确分支/commit及CI实际执行。现有 workflow 未修改。
