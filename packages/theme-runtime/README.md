# @nds/theme-runtime
私有迁移候选；独立 Vue/DOM 主题生命周期。Admin/Screen 入口分离，宿主提供实际数据和存储，Runtime 不导入 Shell、Host、Router、Pinia。Screen 入口不加载 Admin 编译器。当前版本不发布，实际独立消费门禁见 M1/M3。

## 宿主接入
- 固定主题存储 scope 的应用 ID、basePath、账号；新脚手架提供 VITE_APP_ID，旧项目在修改显示标题前应显式设置 VITE_APP_ID 为原来生效的 ID（原 VITE_APP_ID 或原 VITE_APP_TITLE），避免另起存储键。旧记录无需转换。
- 保存操作异步；使用 Web Locks 串行读最新记录、合并字段并提交，主题草稿基于起始指纹检查冲突。无 Web Locks 时只保证同标签串行，不能将 localStorage 当跨标签 CAS，UI 明示限制。
- 样式 controller 一份文档仅有一个 owner；dispose 后取消 RAF、删除所拥有的样式节点、恢复所拥有的属性。组件/业务不创建额外全局 owner。screen 入口独立，Admin/Hybrid 入口会按产品域切换。

Screen-only 消费者显式 import `@nds/theme-runtime/screen.css`，与 screen controller 一起使用；不导入 Admin entry 或 Studio。

M2-04 扩展独立 Blank 入口 `@nds/theme-runtime/blank`，默认中立 light/#0052D9、动态 CSS 空，宿主可传独立只读 dark preference；无需 Core/Studio 的运行时编译导入。Hybrid Admin owner 与独立 Screen owner 共用 neutral snapshot，切换域保留原单 owner，不沿用 Admin Profile。
