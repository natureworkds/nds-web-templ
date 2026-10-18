# NDS Web Template

基于 RuoYi-Plus-Soybean 公开上游改造的 Quasar CLI Vite 基座，当前处于 V1 本地实施阶段。保留布局、主题、静态导航、标签页、国际化和基础组件；V1 无登录、权限与业务后端依赖。

实际结果与未完成事项见 [执行记录](docs/verification/progress.md)，智能体先读 [AGENTS.md](AGENTS.md)。

第一次接触工程，先看 [新手架构图解](docs/architecture/README.md)：四张交互图串起整体职责、启动顺序、插件接入与 HTTP 内部调用，并提供按需求找源码的导航。

## 本地开发

固定 Node 22.22.2、pnpm 10.29.2、Quasar 2.35.0、app-vite 3.10.2；补丁随仓库维护，不能绕过锁文件或手改 node_modules。

```sh
pnpm install --frozen-lockfile
pnpm dev
pnpm typecheck
pnpm build
pnpm preview
```

安装生命周期运行 quasar prepare。原入口 main.ts 已迁为 Quasar router/stores/boot；UnoCSS 从 boot 导入。

默认 UI 为 Naive；两库共用页面和行为契约。可运行：

```sh
pnpm exec node scripts/test-ui.mjs naive dev
pnpm exec node scripts/test-ui.mjs antd build
pnpm exec node scripts/test-ui.mjs antd test
pnpm test:governance
pnpm check:governance
```

浏览器测试默认使用本机 Chrome；可通过 NDS_TEST_CHANNEL 选择已安装的 Chromium 通道。未安装浏览器时需先准备浏览器，不声称自动完成跨浏览器验收。

## 配置与发布状态

.env 仅承载资源 base、路由模式、标题和可选开发代理。public/config.js 承载部署 API 配置；校验失败显示独立错误界面并阻断请求初始化。已接入独立请求 AE，默认只完成初始化，不发业务/认证请求或自动连接 SSE/WS。当前 AE 使用内部测试 tarball，正式公开默认须替换为验证过的 registry 版本。生产 history 路由托管须配置 index.html fallback；hashed 资源与配置文件缓存策略分别验收。

目标仓库为 natureworkds/nds-web-templ；当前只配置本地 origin，尚未创建/推送远端。使用 main/dev；先公开请求 AE，宿主 V1 稳定并完成公开内容审查后再公开。

Windows 独立请求 tarball、双库与生成器验收已通过；Linux、真实托管 CI、三工具原生加载、用户验收和公开/发布门禁尚未完成。继承历史已按 A 方案清理并保留作者和脉络，见 [历史清理记录](docs/verification/history-cleanup.md)；其他公开门禁仍待完成，当前不公开。

## 来源与许可证

继承 [RuoYi-Plus-Soybean](https://github.com/m-xlsea/ruoyi-plus-soybean) 与其上游 Soybean Admin 的公开历史和 MIT 许可证。原作者与贡献者归属保留于 [LICENSE](LICENSE)、Git 历史和 package metadata；新实现与原业务的恢复依据见 docs/verification/upstream.json。

旧 webinit/zy-theme 的替代说明由新仓库维护；原参考目录保持只读。原业务仅从源提交恢复，不把 legacy-v2 归档提交到新公开仓库。

开发入口：[V1 手册](docs/development/v1-handbook.md)、[UI 契约](docs/development/ui-contract.md)、[生成器](docs/development/generator.md)、[CI/公开准备](docs/development/ci-and-release.md)、[执行记录](docs/verification/progress.md)。
