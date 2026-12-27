# @nds/platform-runtime

NDS 通用宿主运行时 · v1.0.0-rc.1 · 私有迁移候选（未发布）。

以可信宿主 app / router / pinia 及窄回调创建单一 PluginHost。包负责预检、版本依赖、远程入口、插件事务、路由/动作/卡片/上下文注册及释放、危险动作审核票据，不加载 Shell/Theme/AE/真实 IAM，不自行启动 Vue 应用。宿主提供服务客户端、权限快照、用户、Shell/主题域、返回路由及可选助手命令。共享 SDK、Vue、Pinia、Router、Module Federation runtime 与 zod 使用显式 peer，实际组合按验收清单。Module Federation 配置仍由宿主选择现有五共享单例；插件只依靠 SDK，不将 Platform Runtime 捆入远程业务。
