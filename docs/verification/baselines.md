# 迁移基线证据

日期：2026-10-15；运行时 Node 22.22.2（官方 ZIP SHA-256 验证）、pnpm 10.29.2。

- 源宿主：a0ab2dc4246e010f38aaf6e1f4a00a079e7d568d。
- 在新 clone 内原锁文件安装：exit=0，24.17s；禁用生命周期脚本，未继承旧 hooks。
- 旧 Vite 类型检查：exit=0，8.86s。
- 旧 Vite 生产构建：exit=0，25.04s。
- 第一次 Quasar prepare：入口 HTML 校验失败；按 CLI 要求改为 quasar:entry-point 标记后 exit=0，2.27s。
- 第一次 Quasar 类型检查：exit=2；新增严格选项与旧基线差异见 ADR-0001，修正后需重新验证。
- 第一次 Quasar 生产构建：exit=0，38.45s，实际 app-vite 3.10.2/Quasar 2.35.0/Vite 8.3.4；尚包含旧业务，183 JS chunks，不能当作 V1 体积验收。
- 治理：五组 Node 测试通过；硬门禁通过，11 个 300～500 行提示、7 个继承超限基线。
- 源资产：六仓库 tracked SHA-256、HEAD、状态、remote 与初始快照一致。

原始命令、退出码与日志保存于工作区 .workbuddy/nds-execution/logs/；日志未提交到公开仓库。最终 V1 的 UI、初始化、tarball、跨平台与性能均未通过本文件代验。
