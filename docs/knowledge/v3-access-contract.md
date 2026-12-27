# NDS v3 独立授权契约与可信页面注册

版本 v1.0 · 2026-12-28 · M4-01 首次实现；当前尚未集成宿主与真实 IAM。

## 为什么独立

Theme、Shell 和业务插件不应自行解析企业权限后台。新包 `@nds/access` 只包含授权快照、前端注册表、授权生命周期；无运行时依赖，既可用于 Vue，又可用于普通 TypeScript 应用。权限后端继续拥有用户、租户、权限码、可访问功能与菜单分组的事实；前端拥有页面组件、代码、路由名、iframe/外链的实际地址和打开方式。

## 对接步骤

1. 在应用初始化时建立可信前端注册表：页面用稳定 `pageKey` 关联已编译路由名，插件页面的 `pluginId` 由受信任宿主明确注册。iframe 和外链用配置中的语义资源 ID 注册。未知 ID、重复 ID/路由名、任意 URL 或组件 URL 都不能成为授权。
2. 在宿主 Adapter 中通过合法受管 API 读取授权数据，转换为 `AccessSnapshot`。可维护不同后台的独立 Adapter，不改主题、布局或通用 Access 包。显示菜单的叶子必须有明确 route grant；后台可授予非菜单详情页面（menus 为空也可合法访问已授予页面）。
3. 使用 `createAccessRuntime(registry, adapter)`，调用 `refresh()` 前、刷新过程中及失败时均没有授权。通过 `state` 与 `subscribe()` 同步一次授权 epoch；通过 `can('asset:read')` 准确检查操作码，通过 `resolve({kind:'page',pageKey:'asset.detail'})` 获得本地可信路由信息。
4. 切号/切租户完成后调用 `replaceAdapter()`，旧请求自动取消；即使适配器忽略取消也无法覆盖新 epoch。退出立即清除授权，服务端退出失败时仍保持关闭；明确完成新登录再替换 Adapter。订阅回调不应自己执行认证或保存 token。

## 使用边界

- JSON 数据结构严格验证且深冻结；权限码准确匹配，不解释角色或通配符。后台提供的 label 仅纯文本；不使用 HTML 渲染。菜单 key 唯一；叶子不得携带子节点或任意目标字段。
- AuthAdapter 只标准化授权数据，不把 token、密码、原始后端响应或动态组件带入包。实际数据权限、资源所属、租户隔离与 API 403 必须由后端独立执行。前端不是安全沙箱。
- M4-01 下的两种模拟适配器只验证契约可替换，尚未创建真实 IAM。M4-02 才从宿主可信页面/资源注册表和授权菜单接入 Router、Shell、插件的生命周期；M4-03 接入操作及 AI/插件授权。
- 当前候选 `@nds/access@1.0.0-rc.1` 可单独 pack 和安装；保持 private，不加入 G3 已验收九包发行目录；宿主和生成器集成时再同步登记。旧九包不可变归档保留。没有任何 registry 发布。

实际例子见 [包 README](../../packages/access/README.md)，合同用例见 [access.test.ts](../../tests/unit/access.test.ts)，独立归档消费见 [access-package.mjs](../../tests/access-package.mjs)。
