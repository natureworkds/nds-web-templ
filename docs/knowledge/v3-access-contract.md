# NDS v3 独立授权契约与可信页面注册

版本 v1.2 · 2026-12-28 · M4-03 接入统一操作、服务、插件与 AI 能力；M4-02 接入宿主路由及导航。实际 IAM 尚未联调。

## 为什么独立

Theme、Shell 和业务插件不应自行解析企业权限后台。新包 `@nds/access` 只包含授权快照、前端注册表、授权生命周期；无运行时依赖，既可用于 Vue，又可用于普通 TypeScript 应用。权限后端继续拥有用户、租户、权限码、可访问功能与菜单分组的事实；前端拥有页面组件、代码、路由名、iframe/外链的实际地址和打开方式。

## 对接步骤

1. 在应用初始化时建立可信前端注册表：页面用稳定 `pageKey` 关联已编译路由名，插件页面的 `pluginId` 由受信任宿主明确注册。iframe 和外链用配置中的语义资源 ID 注册。未知 ID、重复 ID/路由名、任意 URL 或组件 URL 都不能成为授权。
2. 在宿主 Adapter 中通过合法受管 API 读取授权数据，转换为 `AccessSnapshot`。可维护不同后台的独立 Adapter，不改主题、布局或通用 Access 包。显示菜单的叶子必须有明确 route grant；后台可授予非菜单详情页面（menus 为空也可合法访问已授予页面）。
3. 使用 `createAccessRuntime(registry, adapter)`，调用 `refresh()` 前、刷新过程中及失败时均没有授权。通过 `state` 与 `subscribe()` 同步一次授权 epoch；通过 `can('asset:read')` 准确检查操作码，通过 `resolve({kind:'page',pageKey:'asset.detail'})` 获得本地可信路由信息。
4. 切号/切租户完成后调用 `replaceAdapter()`，旧请求自动取消；即使适配器忽略取消也无法覆盖新 epoch。退出立即清除授权，服务端退出失败时仍保持关闭；明确完成新登录再替换 Adapter。订阅回调不应自己执行认证或保存 token。

## 宿主接入（M4-02）

部署 config.js 只选 Adapter，不定义用户授权。未提供 access 字段默认关闭；模板及测试显式使用 `access: { mode: 'demo' }`，演示模式公开的合成 guest 页面不能用于生产。通用受管 Adapter 例子：

```js
access: {
  mode: 'managed',
  origin: 'api',
  snapshotPath: '/access/snapshot',
  logoutPath: '/access/logout'
}
```

origin 必须是既有非匿名受管 AE origin，路径仅接受部署声明的固定相对 API 路径，不允许后端用户或菜单提供网络地址。此处 endpoint 是规范化示例，并非已经存在的 RuoYi 或其他真实 IAM 接口。实际系统由应用自己的 AuthAdapter 负责转换；快照中不传 bearer token。退出失败本地仍关闭。页面刷新、深链、非菜单 Screen/Blank/Custom、iframe 和外链均由宿主授权，可信动态插件路由会随授权 epoch 注册/移除，并保留已受信任定义的所有权以持续检测冲突。未授权资源不呈现为菜单、搜索、面包屑或有效 Tabs。真实权限系统和后端数据拒绝仍待后续阶段。

## 使用边界

- JSON 数据结构严格验证且深冻结；权限码准确匹配，不解释角色或通配符。后台提供的 label 仅纯文本；不使用 HTML 渲染。菜单 key 唯一；叶子不得携带子节点或任意目标字段。
- AuthAdapter 只标准化授权数据，不把 token、密码、原始后端响应或动态组件带入包。实际数据权限、资源所属、租户隔离与 API 403 必须由后端独立执行。前端不是安全沙箱。
- M4-01 下的两种模拟适配器只验证契约可替换，尚未创建真实 IAM。M4-02 接入宿主可信页面/资源注册表和授权菜单及 Router/Shell 生命周期；M4-03 接入操作及 AI/插件调用授权。
- M4-01 的独立 rc.1 归档保留；M4-02 已将 Access rc.2 纳入宿主与生成器的十包候选，同步提升 Platform rc.2；旧 G3 九包候选不覆盖。没有任何 registry 发布。

实际例子见 [包 README](../../packages/access/README.md)，合同用例见 [access.test.ts](../../tests/unit/access.test.ts)，独立归档消费见 [access-package.mjs](../../tests/access-package.mjs)。


## 受管业务操作

应用的 `useAccess()`、`can` 与 `v-can` 仅映射同一快照，显示控制不得取代执行检查。明确业务权限码直接匹配，未分类动作使用 `action:<name>`；平台能力按 `ui:settings`、`ai:open`、`context:<id>`、`block:<type>`、`service:<tag>`、`plugin:load`/ `plugin:load:<id>` / `plugin:unload:<id>` 匹配。远程插件先有装载权、可信注册，再由 adapter 获取已知 pageKey 的授权，代码装载不自动授业务路由、动作或数据。撤权时更新真实注册；若同步拓扑刷新启动更新 epoch，旧回调不可决定回退路由，待最新快照最终生效。应用 AE 服务 client 绑定当前 user、tenant、epoch 与取消信号，实际后台独立验证 token、租户、资源及操作。参见 [真实IAM准备清单](../development/v3-iam-integration-checklist.md)。
