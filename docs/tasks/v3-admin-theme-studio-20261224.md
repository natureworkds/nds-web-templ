# NDS v3 中后台主题工作室与大屏隔离

版本 v1.0 · 2026-12-24；首版实施。以 v1.1 和 [主题生成器调研](../knowledge/v3-theme-generator-study-20261224.md) 为基线。

## 使用方式

在仓库根目录使用 Node 22.22.2 / pnpm 10.29.2，执行 pnpm install --frozen-lockfile、pnpm dev。中后台页面底部「主题设计」按需加载工作室；右侧页面配置仍负责布局、主题模式和快捷主题色。

工作室支持 TDesign 默认、腾讯云预设，颜色（品牌色、保留输入/智能推荐、中性色关联、成功/警告/错误色）、字体族及字号偏移、圆角、阴影、组件尺寸。所有修改即时预览；撤销最多 50 步；关闭、切换用户或进入大屏取消草稿。保存后浏览器刷新仍保留配置。导出 CSS 含 Admin 作用域和明暗两套声明，导出 JSON 是可回放参数；导入仅接受 schemaVersion=1 的结构化 JSON，拒绝未知字段、异常边界和任意 CSS 字符串。CSS 是覆盖文件，需与固定版本 TDesign 基础 CSS 配合，不是独立组件库。

构建时 VITE_NDS_PRODUCT_KIND 可选 hybrid（默认混合）、admin（中后台）、screen（大屏）。例如在 POSIX shell 中执行 VITE_NDS_PRODUCT_KIND=screen pnpm build；PowerShell 先设置 $env:VITE_NDS_PRODUCT_KIND='screen' 再执行 pnpm build。脚手架可直接指定 pnpm scaffold:app --dir ../screen-demo --name screen-demo --base-path /portal --product-kind screen；非法产品类型在创建文件前被拒绝。产品能力不是授权控制，不替代后端鉴权。大屏固定暗色，不提供 Admin 工作室；混合产品切换路由时在渲染前同步根主题域，离开大屏恢复已保存的 Admin 配置。Blank 不继承 Admin 草稿。

## 实现边界

- 单一现有主题样式元素，增强版本化 profile、Token 编译器与作用域选择器。现有 14 项 StyleConfig 保持原字段，已有本地记录可直接读取；保存时以同一 appId/basePath/userId 的单键原子写入可选扩展 profile，旧配置兼容。
- 官方预设数据提取自 [Tencent/tdesign 67926e5](https://github.com/Tencent/tdesign/tree/67926e56762fd90965f116495ec987fd23ca2144/packages/theme-generator/src/common/themes/built-in/css/web) 中 TDesign/TCloud 的 light/dark/extra CSS；仅取首个根规则内的 --td-* 声明，忽略组件选择器；保存 MIT 许可见 src/theme/admin-preset-LICENSE.txt。主题运行时继续使用现有 tvision-color 和 TDesign Vue Next，不引入官方全局 Web Component 或第二套 Vue。默认未定制状态保持 v1.1 样式，腾讯云使用官方根 Token；中性色关联采用小比例品牌混合，非官方逐色阶算法的逐像素复刻。
- Admin 预览作用于根 active shell，覆盖 body Teleport；Screen 样式、缩放与插件 SDK 既有壳主题模式契约保留；图表重新读取解析后的主题和当前字体。
- 不开放原始 CSS 导入，不上传主题服务器，不改变 API/AE、权限、插件 SDK 或发布接口。五类主参数首版不是官方 241 项逐 token 编辑器；腾讯云组件级额外覆盖、租户发布与跨端同步仍待明确业务需求。

## 验证

执行 pnpm typecheck:sdk、pnpm typecheck、pnpm test:unit、pnpm check:governance、pnpm build、pnpm build:plugin、pnpm test:theme:studio、pnpm test:theme:stability。浏览器通过环境变量 NDS_TEST_EXECUTABLE 指定，原生平台默认 Chrome。验收状态以最终复验记录为准。

### 三产品构建验收

默认 hybrid 构建按主题专项与 M1–M5 验收。独立副本分别使用 screen 和 admin 环境变量构建，将对应产物复制到 dist/matrix-screen 和 dist/matrix-admin（不覆盖原 hybrid 产物），执行 pnpm test:theme:products；若产物保存在其他目录，设置 NDS_PRODUCT_MATRIX_DIST 为包含两个目录的父路径。检查大屏产物无 ThemeStudio JS/CSS、无工作室入口、深链返回大屏；中后台产物有独立懒加载 chunk、首屏未请求、点击后才请求，并拒绝大屏导航。

## 首版实际复验（2026-12-24，cloud Linux x64）

- Node 22.22.2、pnpm 10.29.2、Chromium 158.0.8127.0；AE rc.1 冻结包 SHA256 749340345183c628eaae487d152138157f81645819248641a555e92408c54fbe 不变，依赖与锁文件不变。基线 v1.1 + 研究远端提交 9cd20c38。
- SDK / 宿主 typecheck、26/26 单测（使用 node --import tsx --test tests/unit/*.test.ts）、治理硬门禁、hybrid SPA 与 plugin 构建均通过。治理有 ThemeStudio、layout store、既有 plugin-host、既有主题测试四条行数提示，无硬失败；已将编辑面板样式、预设数据、编译、草稿状态、存储分别拆分，未引入例外。
- [工作室浏览器采样](../verification/v3-admin-theme-studio-20261224/studio-browser.json)：腾讯云品牌和主参数实际变化；自定义圆角 12px、字体 14px、组件中尺寸 36px、无阴影；KPI 卡片实际变色和圆角变化。导出 CSS 两个作用域、JSON 可回放，非法导入拒绝、模拟存储失败草稿仍保留。20 轮编辑撤销；保存刷新、切换用户、深色、混合产品 Admin→Screen→Admin 草稿取消/保存恢复；大屏 13 项核心 Token 前后逐项相同。仅一个样式元素，无官方全局样式节点，0 pageErrors。
- 实际截图：[实时调整](../verification/v3-admin-theme-studio-20261224/studio-live-preview.png)、[深色预览](../verification/v3-admin-theme-studio-20261224/studio-dark-preview.png)、[大屏隔离](../verification/v3-admin-theme-studio-20261224/studio-screen-isolated.png)。
- [产品矩阵](../verification/v3-admin-theme-studio-20261224/product-matrix.json)：独立副本 screen/admin 两个构建成功。Screen 无 ThemeStudio JS/CSS、无入口/返回 Admin 按钮；Admin 首屏零编辑器请求，点击后加载，直接访问 Screen 路由返回 Admin。两种产品均 0 pageErrors。
- 既有 theme:stability 六布局、1440/1920、深色侧栏、唯一折叠入口、系统主题、用户切换 rAF、真实 CSV、20 轮完整导航往返、插件/大屏 AI 弹层通过，最终 1 个样式元素、0 自适应监听、0 图表、0 观察器、0 pageErrors。
- M1–M4 端到端均通过，M5 10 轮暖场后 20 轮堆增长 +0.19 MiB，100 轮 +0.50 MiB（16.87→17.37 MiB）；均无残余插件样式链接/远程动作句柄、0 pageErrors。增长量是本次云端测量，不等同于跨平台完整内存门禁。
- 当前未执行真实 RuoYi 权限、原生 macOS/Windows、托管 CI；上述云端结果不作为这些平台的证据。

可复用官方预设快照 SHA256：f14e9773d44a289f5edb02a0ee85ea69adc3743dbcb9f6d6376202bd8365ba0d。

### 生成应用独立验收

在空目录运行脚手架，指定 screen 与 /portal；首次离线安装因缺少 @module-federation/vite 的 registry metadata 被拒绝，保留该失败，随后独立在线安装成功生成锁文件。独立 typecheck 与 SPA 构建通过，AE rc.1 SHA 不变，产物零 ThemeStudio chunk，真实浏览器 /portal/ 跳转 /portal/screen/command、直接刷新、大屏固定深色、请求 /portal/config.js、0 pageErrors。详见 [生成大屏应用证据](../verification/v3-admin-theme-studio-20261224/generated-screen.json)。该生成应用本轮未重新执行独立 plugin build，不冒充宿主 M2/M5 证据。
