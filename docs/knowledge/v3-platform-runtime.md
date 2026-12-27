# NDS v3 通用平台运行时与宿主装配

版本 v1.1 · 2026-12-28 · M4-03 统一授权会话端口（私有候选 rc.3）；M3-02 初始独立平台运行时。

## 1. 为什么需要这个包

NDS Web Templ 是一个实际应用模板，不应要求其他 Vue 工程复制其宿主源码，才能安装业务插件。通用插件事务、动作确认和上下文在 NDS 宿主和普通 Vue/Vite 宿主都有真实需求，因此集中在 `@nds/platform-runtime`；宿主继续掌握 Router、Pinia、主题域、权限来源、服务客户端、UI 与后退去向。没有新增跨框架的公共事件总线或重复 Store。

- `@nds/plugin-sdk`：业务插件唯一的公开类型和运行时契约，保留 SDK v3。
- `@nds/platform-runtime`：可信清单准入、依赖图、路由/动作/卡片/上下文所有权、可撤销安装升级、危险动作确认和释放；不引入 Quasar、Shell、Theme、AE 或真实 IAM。
- NDS 主应用：Quasar boot 仍依次 runtime-config → app/app-screen → AE → ai → plugins → uno。根 `src/boot/plugins.ts` 负责通过已有 AE 创建逻辑服务客户端，读授权快照/用户、当前壳和主题域，提供安全回退及已有助手命令，组装一个 Platform Host 并管理卸载。普通 Vue 项目可装配同一个 Platform Host，而无需这些 NDS 特有依赖。
- `@nds/platform-runtime/routing` 只提供共同的 NDS 保留导航命名空间 `/_nds`，供宿主路由与预检共享；插件不能注册此命名空间或 alias。内部模块不公开任意深层文件路径。

## 2. 最小普通 Vue 宿主

前提：宿主已有 Vue/Pinia/Vue Router，并安装当前验证组合及实际 SDK/Platform tarball（未发包，不能假设任意 npm registry 已有这些版本）。宿主创建并拥有 Router 静态入口、Pinia、可信部署清单；只有需要远程 Module Federation 时，宿主配置与插件相同的五个 shared singletons：Vue、Pinia、Vue Router、TDesign、Plugin SDK。Platform 本身是宿主私有的运行时，不额外加入 shared，远程插件不依赖 Platform。

```ts
import { createPluginHost } from '@nds/platform-runtime';

const host = createPluginHost({
  app, router, pinia,
  allowedOrigins: ['https://plugins.example.com'],
  getShell: () => 'admin',
  getThemeMode: () => 'light',
  getCurrentUserId: () => currentUserId,
  getPermissions: () => currentPermissions,
  getFallbackRoute: () => ({ name: 'home' }),
  getServiceClient: name => resolveAuthorizedService(name),
  openAssistant: prompt => showAssistant(prompt)
});
app.provide('nds-plugin-host', host);
app.onUnmount(() => { void host.disposeAll(); });
await host.installBatch(trustedStaticPlugins);
```

示例中的用户、权限、服务和函数是宿主提供的变量，不是 Platform 自带后台或认证；缺少服务时明确拒绝未知服务。没有助手界面可以不传 openAssistant，无需伪造 UI。远程清单地址必须满足可信部署允许来源，实际 SDK 范围、依赖、能力、入口摘要和导出身份须校验；这不代表不可信远程代码被沙箱化。

## 3. 生命周期和权限边界

- 启动后安装可信插件；同一业务插件在宿主中的身份由 SDK/清单和每次 instanceId 确定。
- 业务插件不启动第二个 app、pinia 或 router，不重复加载 Theme Studio；动作/事件/上下文通过 SDK 提供的契约交互。
- install/upgrade 按预检和事务执行，旧实例仍可用或明确回退；卸载活跃页面先走宿主回退路由（缺省 /），再释放注册资源。危险 AI 动作通过一次性确认票据、用户/参数/实例绑定和确认前二次授权校验。宿主负责提供实际权限，不能用模拟快照代替生产鉴权。
- 在 NDS 主应用中，AE 客户端仍由宿主受管，保持服务标签、同域 SSO 与独立域请求隔离，不把 AE 或真实凭据传给通用包。

## 4. 验收方式与边界

仓库根目录执行 `pnpm test:platform:pack`：在仓外真实安装 SDK/Platform archives、构建普通 Vue/Vite 宿主，实际生成并构建另一个插件，浏览器装载真实插件、验证五共享对象身份、路由、service/assistant 回调、模拟授权确认撤回、升级回滚和卸载，同时验证无 TDesign 的原生 Zod3/4 消费类型及运行。锁定 TDesign1.21.1/Icons0.4.12 的上游严格声明错误已单独记录，普通UI消费按既有 skipLibCheck 约定，Platform/SDK 本身的独立非UI消费者严格类型检查。原 NDS 宿主运行前序全部插件/AE/主题/产品和包/生成工程回归，保留真实日志。不等于已接真实IAM、企业外链或已发布公共包。


## 5. 受管授权端口

宿主可提供 `getAuthorization(): SessionAuthorization | null`，由同一 Access 快照派生 userId、tenantId、epoch、权限及取消信号；不传时保持独立普通宿主旧行为，显式 demo 才允许未分类能力。动作声明权限与 AI 入口独立；票据和幂等绑定完整规范化输入与主体、租户、epoch、instance、callId。每次 epoch 变化撤销旧票据和完成缓存，调用前后检查，延迟结果禁止被新会话采纳。受控 context/block/service 及远程装载、卸载权限由宿主码约束；可信远程代码不是沙箱。远程校验、样式和请求在旧作用域取消；身份变化或装载授权被撤销时宿主 reconcile 移除旧实例。前端端口不能替代真实后端鉴权、数据范围和危险操作控制。
