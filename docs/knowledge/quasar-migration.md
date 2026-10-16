# Quasar CLI 迁移实测知识

适用：Node 22.22.2、pnpm 10.29.2、Quasar 2.35.0、@quasar/app-vite 3.10.2（本仓库补丁）、Vue 3.5.34。

- CLI 的 index.html 必须保留 `<!-- quasar:entry-point -->`；不能直接沿用旧 Vite 的 script/main.ts。证据：本项目 index.html；本地 prepare 失败及修复日志。
- Router/Pinia 由 CLI 装配，boot 不再 createApp/createPinia。组件外的 store 使用本项目显式全局路由导航入口；boot 中调用 useRouter 注入会失败。证据：src/boot/app.ts、src/stores/modules/tab/index.ts、browser-content/browser-home-fixed 日志。
- UnoCSS 的虚拟 CSS 从 src/boot/uno.ts 导入。不要又在资产入口重复导入。
- CLI 额外生成的 exactOptionalPropertyTypes/noUncheckedIndexedAccess 与旧项目基线不同。迁移策略与限制见 ADR-0001；不能把关闭它们描述为消除了全部类型缺陷。
- app-vite 3.10.2 的 build.vueOptionsAPI 默认 false；Ant Design Vue 4.2.6 的 vc-trigger 使用 Options API 方法，必须开启。证据：已安装 CLI 的 lib/quasar-config-file.js（默认/define）、types/configuration/build.d.ts，以及 ant-design-vue/es/vc-trigger/Trigger.js。未开启时真实页面报 isContextmenuToShow is not a function。
- Elegant Router 会合并已有 routes.ts 的元数据；修正生成配置不会自动覆盖已有真值元数据。迁移时保存旧生成物，再让插件重建；不要长期手改生成代码掩盖源配置问题。证据：build/plugins/router.ts、路由插件 dist/shared 的合并逻辑、m2-static-typecheck 与 m2-regenerate-typecheck 日志。

官方入口：[Quasar boot](https://quasar.dev/quasar-cli-vite/boot-files/)、[Quasar 配置](https://quasar.dev/quasar-cli-vite/quasar-config-file/)、[Elegant Router](https://github.com/soybeanjs/elegant-router)。实际兼容性以本仓库固定版本源码和日志为准。

升级 Vue、CLI、Ant Design Vue、路由插件或修改初始化顺序后，上述结论须重验。当前未通过此记录证明 Linux、真实 tarball 或性能门禁。
