# V1 基座开发手册

## 修订记录

| 版本 | 日期 | 修订内容 |
| --- | --- | --- |
| v1.0 | 2026-11-07 | 从本次实质修改起补记；请求接入指向DEV-15新配置与生成API，旧SDK示例退出现行用法。 |

首次开发先读 [工程目录与业务扩展约定](directory-guide.md)，按 pages 路由入口与 features 业务域组织新功能；不平行创建职责重叠的源码入口。

请求AE现行接入见[新手说明](request-api-v3.md)：alpha.6自动客户端boot、src/api静态调用和独立协议样例；不是RuoYi业务恢复，平台/后端范围见验证记录。

## 启动与边界

Node 22.22.2、pnpm 10.29.2。根目录执行 pnpm install --frozen-lockfile、pnpm dev、pnpm typecheck、pnpm lint、pnpm build。双库分别 pnpm test:ui:naive / pnpm test:ui:antd；Chrome 本地验证，CI 配置使用安装的 Chromium，尚未执行托管 CI。

V1 保留主题、六种布局、菜单/面包屑、标签缓存与刷新、搜索、国际化、异常页、iframe。没有登录/权限、动态后端路由、业务 API、认证或自动 SSE/WS；不得靠虚构后端地址使首屏启动。

## 路由和页面

页面放 src/pages；静态路由数据在 src/router/routes，生成物在 src/router/elegant。按现有 route metadata 添加路由、菜单和中英词条，再执行 pnpm gen-route 与 pnpm typecheck；不要手工修改生成物掩盖扫描问题。403/404/500 使用 blank 布局，普通页面使用 base 布局。iframe 入口只接受合法 HTTP(S) 或相对地址，拒绝 javascript:、含凭据地址；加载权限仍受浏览器与目标站点策略约束。

history 部署需服务端 fallback 到 index.html，资源文件缺失应返回 404。VITE_BASE_URL、路由模式和 UI_LIB 是构建配置，修改后重新构建；部署 config.js 不改变资源/路由基址。根路径和 /nds-demo/ 的实际自动验证分别保留。

## UI 与主题

virtual:ui-adapter 是构建期唯一选择面。36 个白名单标签/132 处静态调用清单见 ../verification/ui-usage.json；其中 UiProvider 是中立入口，存量 N\* 是受限兼容表面。组件原生全量 API 没有等价承诺。扩展 props、emits、slots 或 ref 方法前补充白名单/类型和共同测试，禁止页面写按库分支。

共享主题状态只存颜色、设置和按库 override；Naive/Ant 各自在适配器转换 provider、locale、亮暗和圆角。库专属 override 不相互解释。UiInputHandle 明确 focus/blur；confirm 返回 Promise<boolean>，取消/关闭为 false。UI 示例覆盖真实确认、反馈、表格边线、水印与输入等。

懒加载组件的公共样式应从选中库的稳定入口装配；不要从 lazy JS 模块导入会把该模块提升为首屏依赖的样式。依赖模块报告应证明未选库模块为 0；只搜索库名不算审计。

## 请求与运行时配置

public/config.js 的 **NDS_CFG** 只承载可序列化 API origin、超时、并发/重试等字段。加载/校验失败显示配置错误并阻止请求初始化，不回落到内部服务。启动依赖为 runtime-config → app/主题 → request-init → 页面；schemes/hooks 由宿主代码注入，配置文件不能装入函数或认证逻辑。

    import {http} from 'quasar-app-extension-nds-request-api';
    const value = await http.get<{value:string}>('/example');

实际发请求前须完成 ready；显式调用 createHttp 可使用自建隔离实例。请求错误、上传、查询、重试、SSE/WS 示例以独立 AE 的 ae/README.md 为准。新增业务请求自行定义接口，不恢复 V2 业务默认行为。

单请求传 AbortSignal；abort 是实例全量取消，destroy 幂等释放 HTTP/SSE/WS。宿主 request-init 接 app.onUnmount 与 HMR dispose；页面自己创建的实例也必须登记释放。config.js/index.html 重新校验/禁缓存，hash 资源可长期缓存；生产测量脚本实际验证版本通知和异步路由。

## 工具链、升级和回退

补丁文件、pnpm 登记、锁文件、实际生效检查和撤除条件详见 [补丁目录说明](../../patches/README.md)。

app-vite 固定 3.10.2，patches 与 patchedDependencies 配套；新装必须实际应用 Windows boot 路径补丁。补丁失配就停止安装，不修改 node_modules 绕过，不直接放宽到最新版本。Linux/三方干净宿主和同 tarball 也需复验；撤除补丁须有上游修复证据及 Windows/Linux 双库验证。

pnpm 11、Node 24、SSR 和新版 create-quasar/CLI 不在本轮已验证矩阵。升级在独立变更中更新版本、锁文件、补丁及全部受影响证据。部署回退使用上一套 dist 与匹配 config.js；npm 修复必须发新版本，不覆盖已发布版本。

来源：[Quasar boot](https://quasar.dev/quasar-cli-vite/boot-files/)、[Quasar config](https://quasar.dev/quasar-cli-vite/quasar-config-file/)、[Vite 依赖预构建](https://vite.dev/guide/dep-pre-bundling)、src/boot、src/ui-libs、tests/e2e 与实际验证记录。旧 webinit/zy-theme 只在本新仓库记录为被替代，不修改原仓库；V2 代码按 ../verification/upstream.json 恢复。
