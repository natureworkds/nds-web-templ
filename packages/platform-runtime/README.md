# @nds/platform-runtime

NDS 通用宿主运行时 · v1.0.0-rc.2 · 私有迁移候选（未发布）。

以可信宿主 app / router / pinia 及窄回调创建单一 PluginHost。包负责预检、版本依赖、远程入口、插件事务、路由/动作/卡片/上下文注册及释放、危险动作审核票据，不加载 Shell/Theme/AE/真实 IAM，不自行启动 Vue 应用。宿主提供服务客户端、权限快照、用户、Shell/主题域、返回路由及可选助手命令。共享 SDK、Vue、Pinia、Router、Module Federation runtime 与 zod 使用显式 peer，实际组合按验收清单。Module Federation 配置仍由宿主选择现有五共享单例；插件只依靠 SDK，不将 Platform Runtime 捆入远程业务。

## M4-02 路由授权端口（2026-12-28）

默认不提供权限回调时保持原有独立宿主装配行为。NDS 应用可传入 `canRegisterRoute(name)` 和 `validateRouteDefinitions(pluginId, routes)`，授权时代变化时调用 `syncRouteAccess()`。未授权页面的真实 Router 注册被移除，可信定义与名称/路径所有权仍保留以检测冲突；命名父记录需要自己的授权；重建失败保持无路由。路由与菜单守卫仍为宿主职责，Platform 不导入 Access、Theme 或具体 IAM。
