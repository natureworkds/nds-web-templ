# @nds/access

v1.0.0-rc.2 · 2026-12-28 · M4-02 增加本地 dispose 取消；rc.1 为初始独立候选。

与 Vue、Shell、主题和具体权限后端无关的授权契约。业务应用使用自己的 AuthAdapter 调用受管请求服务，将后端数据标准化为 AccessSnapshot；前端可信注册表拥有页面组件、路由名、资源 ID 的映射权。菜单仅表达展示和顺序，不替代直接访问授权。

```ts
import { createTrustedPageRegistry, createAccessRuntime, type AuthAdapter } from '@nds/access';
const registry = createTrustedPageRegistry([
  { kind: 'page', pageKey: 'workbench', routeName: 'workspace' }
]);
const adapter: AuthAdapter = {
  async load() {
    return {
      userId: 'demo', revision: '1', permissions: ['work:read'], menus: [],
      routeGrants: [{ kind: 'page', pageKey: 'workbench' }]
    };
  },
  async logout() {}
};
const access = createAccessRuntime(registry, adapter);
await access.refresh();
access.can('work:read'); // true
access.resolve({ kind: 'page', pageKey: 'workbench' }); // 可信 routeName
```

初始、加载、错误、退出均无授权；每次刷新递增 epoch 并立即撤销旧快照，旧请求即使忽略 AbortSignal 也不能重新赋权。登出后即使服务端退出失败也保持无授权；显式重新登录并替换 Adapter 后才能重新加载。快照深冻结；只有准确权限码匹配，不解释星号、角色名或隐式通配。菜单显示项必须有对应授权；隐藏页面可以独立授权。菜单 label 是纯文本，不应通过 HTML 渲染。外链/iframe 唯一授权入口为可信资源 ID，后端不能传任意 URL 或代码。

前端授权仅供 UI、路由及宿主能力控制使用，不是后端数据安全边界。当前是未发布候选。应用宿主采用同一快照接入 Router 与 Shell，M4-03 补齐操作/数据权限；实际 IAM 仍待联调。dispose 只清理本地授权和异步，不会发送服务端退出请求。
