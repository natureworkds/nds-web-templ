# 主题 Runtime 与设置事务
版本 v1.0 · 2026-12-27 · M1-02 新增运行时和持久化契约

## 用途
Theme Core 负责纯数据和 Token 编译。Runtime 负责 Vue 草稿、系统明暗监听、每文档动态样式 owner、RAF（浏览器下一帧）和销毁；宿主通过设置适配器合并布局和主题记录。独立 Screen 使用 `@nds/theme-runtime/screen` 与 `@nds/theme-runtime/screen.css`，不需要后台参数工作室。现有宿主处于渐进迁移，完整独立产品/包贯通 Gate 还需 M1-04。

## 保存规则
1. 新工程生成时固定 `VITE_APP_ID`，与展示标题分离；旧应用变更标题前使用原有效 ID（原显式 ID 或标题）作为新显式 ID，保持原 localStorage key（appId、编码 basePath、userId）。旧 v2 记录继续使用，不因读取时回退而自动写入。
2. 设置变化只合并明确请求的字段；浏览器支持 Web Locks 时，对同一 key 的读取最新值、合并、写入在一次独占锁回调中执行。不得用本标签旧快照全量替代记录。
3. Studio 保存是异步的；草稿开始时捕获已提交主题 fingerprint，等待锁时再次校验 scope/epoch 和草稿修订，其他标签实际修改相同主题则拒绝覆盖并保留草稿。设置失败保留可用已保存值并反馈；账号/作用域切换后旧操作不得写入新 scope。
4. 不支持 Web Locks 的环境只保证同一标签顺序，UI 提示不可同时修改。Web Storage 的 storage 事件用于获知同源其他标签变化，不是跨标签锁，不能把 localStorage 当 compare-and-swap。
5. `persist: false` 只为明确的临时配置/几何预览，下一次其他持久化操作不隐式提交这些预览字段；生产 UI 通过持久化接口明确保存所选布局/主题。直接调用设置 API 需要 await 返回的持久化结果；刷新/进入下一账号前确认写入，而不是以瞬时 DOM 变化当作保存成功。测试实际 UI 前需显式设置所需持久化初值。

## 可复验
在仓库根目录，使用已冻结的工具版本及 `pnpm install --frozen-lockfile`，依次 `pnpm build` 和 `pnpm test:theme:runtime:transactions`。真实同源双标签隔离 context 验证两个写入顺序、并发、预览不隐式提交、冲突/切号/关闭/读写异常、单标签降级和 dispose。当前11组真实 Chrome 156 通过（Linux），实际原生 Mac/Windows、发布、完整 G1 独立消费范围另行验证。首次完整稳定性错误和复验原始记录保存在 M1-02 验收证据。
