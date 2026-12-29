# V2.2 图解源码定位
原15图保持远端 85252e29；图16使用最终原生验收源码基线，新增验收增量保留本地可核验 Git bundle。
## 图 1 · NDS v3 总体架构
- 用户 / 浏览器：`src/App.vue:1-36`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/src/App.vue#L1-L36
- 业务应用宿主 / App / ScreenApp：`quasar.config.ts:13-38`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/quasar.config.ts#L13-L38
- Shell + 路由：`src/layouts/admin/AdminShell.vue:18-55`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/src/layouts/admin/AdminShell.vue#L18-L55
- 主题体系：`src/layouts/admin/AdminShell.vue:70-91`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/src/layouts/admin/AdminShell.vue#L70-L91
- Access / Auth Adapter：`src/stores/auth.ts:60-90`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/src/stores/auth.ts#L60-L90
- Platform Runtime：`src/boot/plugins.ts:35-53`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/src/boot/plugins.ts#L35-L53
- Plugin SDK：`packages/plugin-sdk/src/types.ts:1-35`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/packages/plugin-sdk/src/types.ts#L1-L35
- 业务域 A / B / 静态 / 远程：`src/plugin-export.ts:1-6`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/src/plugin-export.ts#L1-L6
- Request AE / 逻辑服务源：`src/nds-request.config.ts:6-44`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/src/nds-request.config.ts#L6-L44
- 部署配置 / public/config.js：`src/boot/runtime-config.ts:1-10`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/src/boot/runtime-config.ts#L1-L10
- 业务 API / IAM：`src/router/access-managed.ts:1-20`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/src/router/access-managed.ts#L1-L20
## 图 2 · Monorepo 包级依赖
- @nds/theme-studio / 1.0.0-rc.1：`packages/theme-studio/package.json:1-25`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/packages/theme-studio/package.json#L1-L25
- @nds/theme-runtime / 1.0.0-rc.1：`packages/theme-runtime/package.json:1-25`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/packages/theme-runtime/package.json#L1-L25
- @nds/theme-core / 1.0.0-rc.1：`packages/theme-core/package.json:1-25`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/packages/theme-core/package.json#L1-L25
- @nds/shell / 1.0.0-rc.3：`packages/shell/package.json:1-24`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/packages/shell/package.json#L1-L24
- @nds/platform-runtime / 1.0.0-rc.3：`packages/platform-runtime/package.json:1-24`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/packages/platform-runtime/package.json#L1-L24
- @nds/plugin-sdk / 3.0.0：`packages/plugin-sdk/package.json:1-20`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/packages/plugin-sdk/package.json#L1-L20
- @nds/access / 1.0.0-rc.2：`packages/access/package.json:1-20`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/packages/access/package.json#L1-L20
- @nds/hooks / 2.2.0：`packages/hooks/package.json:1-18`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/packages/hooks/package.json#L1-L18
- @nds/utils / 2.2.0：`packages/utils/package.json:1-18`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/packages/utils/package.json#L1-L18
- @nds/uno-preset / 2.2.0：`packages/uno-preset/package.json:1-18`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/packages/uno-preset/package.json#L1-L18
- @nds/scripts / 2.2.0 · private：`packages/scripts/package.json:1-18`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/packages/scripts/package.json#L1-L18
- 外部 peer / dependencies / Vue · Router · Pinia · TDesign / Zod · Uno 等：`build/plugins/federation.ts:3-22`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/build/plugins/federation.ts#L3-L22
## 图 3 · 产品选择、Shell 与主题域
- VITE_NDS_PRODUCT_KIND：`quasar.config.ts:13-30`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/quasar.config.ts#L13-L30
- Admin / Hybrid / App.vue：`src/App.vue:21-35`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/src/App.vue#L21-L35
- Screen-only / ScreenApp.vue：`src/ScreenApp.vue:21-33`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/src/ScreenApp.vue#L21-L33
- selectShell(meta, productKind)：`src/config/shell-selection.ts:1-23`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/src/config/shell-selection.ts#L1-L23
- Admin Shell / 六种布局 / Tabs：`src/layouts/admin/AdminShell.vue:99-122`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/src/layouts/admin/AdminShell.vue#L99-L122
- Screen Shell / 固定暗色：`src/boot/app-screen.ts:9-20`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/src/boot/app-screen.ts#L9-L20
- Blank / Custom portal / 中立或局部样式：`src/App.vue:26-35`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/src/App.vue#L26-L35
- Theme Studio / 仅 Admin 按需：`src/layouts/admin/AdminShell.vue:82-96`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/src/layouts/admin/AdminShell.vue#L82-L96
- Theme Runtime / DOM owner / tokens：`packages/theme-runtime/src/style-owner.ts:21-74`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/packages/theme-runtime/src/style-owner.ts#L21-L74
## 图 4 · App-as-a-Plugin 的互装模式
- A 业务定义 / 供水域：`src/plugin-export.ts:1-6`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/src/plugin-export.ts#L1-L6
- B 业务定义 / GIS 域：`tools/create/plugin-scaffold.mjs:1-30`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/tools/create/plugin-scaffold.mjs#L1-L30
- A 产物 / manifest + remoteEntry：`build/vite.plugin.config.ts:17-45`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/build/vite.plugin.config.ts#L17-L45
- B 产物 / manifest + remoteEntry：`build/scripts/emit-plugin-manifest.mjs:1-25`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/build/scripts/emit-plugin-manifest.mjs#L1-L25
- 宿主 A / A 自运行 + 可装 B：`tests/generated-app-composition.mjs:1-25`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/tests/generated-app-composition.mjs#L1-L25
- 宿主 B / B 自运行 + 可装 A：`build/plugins/federation.ts:7-13`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/build/plugins/federation.ts#L7-L13
- 宿主 C / 装配 A + B：`tests/e2e/access-generated-composition.mjs:1-25`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/tests/e2e/access-generated-composition.mjs#L1-L25
## 图 5 · 浏览器启动时序
- 初始化 App / Pinia / Router：`quasar.config.ts:13-30`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/quasar.config.ts#L13-L30
- runtime-config：载入并校验：`src/boot/runtime-config.ts:1-10`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/src/boot/runtime-config.ts#L1-L10
- app 或 app-screen：`src/boot/app.ts:13-25`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/src/boot/app.ts#L13-L25
- AE boot → AI 注册入口：`quasar.config.ts:16-23`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/quasar.config.ts#L16-L23
- createAccessCatalog：`src/boot/plugins.ts:20-26`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/src/boot/plugins.ts#L20-L26
- createPluginHost + installBatch：`src/boot/plugins.ts:35-70`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/src/boot/plugins.ts#L35-L70
- catalog.update(activeMap)：`src/boot/plugins.ts:72-76`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/src/boot/plugins.ts#L72-L76
- 注册 guard，initialize / refresh：`src/boot/plugins.ts:73-90`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/src/boot/plugins.ts#L73-L90
- syncRouteAccess()：`packages/platform-runtime/src/plugins/plugin-host.ts:135-154`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/packages/platform-runtime/src/plugins/plugin-host.ts#L135-L154
- uno → mount → RouterView：`src/App.vue:1-35`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/src/App.vue#L1-L35
## 图 6 · 静态插件批量加载：Map 先于 Dispatch
- installBatch([B, A])：`src/plugins/registry.ts:1-9`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/src/plugins/registry.ts#L1-L9
- assertAcyclicActiveGraph + resolvePluginOrder：`packages/platform-runtime/src/plugins/dependency-graph.ts:20-87`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/packages/platform-runtime/src/plugins/dependency-graph.ts#L20-L87
- ordered = [A, B]：`packages/platform-runtime/src/plugins/dependency-graph.ts:89-110`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/packages/platform-runtime/src/plugins/dependency-graph.ts#L89-L110
- installPlugin(A)：预检 / commit：`src/features/demo-map/index.ts:16-58`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/src/features/demo-map/index.ts#L16-L58
- installPlugin(B)：先检查 A active：`src/features/demo-dispatch/index.ts:5-35`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/src/features/demo-dispatch/index.ts#L5-L35
- ctx.events.on + onDispose：`src/features/demo-dispatch/index.ts:27-35`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/src/features/demo-dispatch/index.ts#L27-L35
- 返回 installed 与降级警告：`packages/platform-runtime/src/plugins/plugin-host.ts:375-384`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/packages/platform-runtime/src/plugins/plugin-host.ts#L375-L384
## 图 7 · 远程插件加载：Manifest → MF → 事务
- loadRemoteManifest(url)：`packages/platform-runtime/src/plugins/plugin-host.ts:386-396`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/packages/platform-runtime/src/plugins/plugin-host.ts#L386-L396
- GET manifest（拒绝 redirect）：`packages/platform-runtime/src/plugins/plugin-host.ts:394-403`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/packages/platform-runtime/src/plugins/plugin-host.ts#L394-L403
- manifest：id/version/sdkRange/...：`packages/platform-runtime/src/plugins/plugin-host.ts:399-405`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/packages/platform-runtime/src/plugins/plugin-host.ts#L399-L405
- GET remoteEntry → SHA-256：`packages/platform-runtime/src/plugins/remote-loader.ts:67-85`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/packages/platform-runtime/src/plugins/remote-loader.ts#L67-L85
- registerRemotes / loadRemote：`packages/platform-runtime/src/plugins/remote-loader.ts:86-106`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/packages/platform-runtime/src/plugins/remote-loader.ts#L86-L106
- NdsPlugin export：`packages/platform-runtime/src/plugins/plugin-host.ts:408-419`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/packages/platform-runtime/src/plugins/plugin-host.ts#L408-L419
- mountPluginStyles：`packages/platform-runtime/src/plugins/style-loader.ts:4-34`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/packages/platform-runtime/src/plugins/style-loader.ts#L4-L34
- installPlugin：preflight、install(ctx)：`packages/platform-runtime/src/plugins/plugin-host.ts:156-187`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/packages/platform-runtime/src/plugins/plugin-host.ts#L156-L187
- commit：注册可见路由和能力：`packages/platform-runtime/src/plugins/plugin-host.ts:337-372`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/packages/platform-runtime/src/plugins/plugin-host.ts#L337-L372
- 异步 refresh → syncRouteAccess：`src/boot/plugins.ts:77-97`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/src/boot/plugins.ts#L77-L97
- commit 返回（不等待授权刷新）：`packages/platform-runtime/src/plugins/plugin-host.ts:360-372`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/packages/platform-runtime/src/plugins/plugin-host.ts#L360-L372
## 图 8 · Dispatch 调用 Map：动作与事件
- dispatchDynamic(demo-map.flyTo, input, schema)：`src/features/demo-dispatch/components/DemoDispatchView.vue:30-41`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/src/features/demo-dispatch/components/DemoDispatchView.vue#L30-L41
- 捕获 session / 校验 target：`packages/platform-runtime/src/ai/action-dispatcher.ts:105-143`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/packages/platform-runtime/src/ai/action-dispatcher.ts#L105-L143
- 有效目标与 parsedData：`packages/platform-runtime/src/ai/action-dispatcher.ts:114-143`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/packages/platform-runtime/src/ai/action-dispatcher.ts#L114-L143
- handler(input, guarded Context, callCtx)：`src/features/demo-map/index.ts:38-58`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/src/features/demo-map/index.ts#L38-L58
- events.emit(demo-map.moved, payload)：`src/features/demo-map/index.ts:50-57`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/src/features/demo-map/index.ts#L50-L57
- return {success,lng,lat}：`packages/platform-runtime/src/ai/action-dispatcher.ts:194-221`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/packages/platform-runtime/src/ai/action-dispatcher.ts#L194-L221
- 返回结构化结果 / BLOCKED：`src/features/demo-dispatch/components/DemoDispatchView.vue:34-40`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/src/features/demo-dispatch/components/DemoDispatchView.vue#L34-L40
## 图 9 · 单插件生命周期：升级、回滚、卸载
- 预检 / 依赖 / 能力 / 冲突：`packages/platform-runtime/src/plugins/plugin-host.ts:156-182`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/packages/platform-runtime/src/plugins/plugin-host.ts#L156-L182
- Shadow staging / install(ctx)：`packages/platform-runtime/src/plugins/plugin-host.ts:184-248`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/packages/platform-runtime/src/plugins/plugin-host.ts#L184-L248
- 可逆 commit / 登记 routes/actions/blocks/slots：`packages/platform-runtime/src/plugins/plugin-host.ts:251-295`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/packages/platform-runtime/src/plugins/plugin-host.ts#L251-L295
- activeMap.set / 新实例生效：`packages/platform-runtime/src/plugins/plugin-host.ts:337-362`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/packages/platform-runtime/src/plugins/plugin-host.ts#L337-L362
- 清理新副作用 / 逆序回滚 / 恢复旧路由：`packages/platform-runtime/src/plugins/plugin-host.ts:363-372`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/packages/platform-runtime/src/plugins/plugin-host.ts#L363-L372
- 主动卸载 / 权限检查 + 活动页 fallback：`packages/platform-runtime/src/plugins/plugin-host.ts:423-457`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/packages/platform-runtime/src/plugins/plugin-host.ts#L423-L457
- 受管会话撤权 / 立即 revoke：`packages/platform-runtime/src/plugins/plugin-host.ts:459-472`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/packages/platform-runtime/src/plugins/plugin-host.ts#L459-L472
- cleanupInstance / 释放登记资源：`packages/platform-runtime/src/plugins/plugin-host.ts:95-132`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/packages/platform-runtime/src/plugins/plugin-host.ts#L95-L132
## 图 10 · 插件调用宿主 AE 服务
- ctx.getRequestClient(serviceName)：`packages/platform-runtime/src/plugins/plugin-host.ts:198-211`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/packages/platform-runtime/src/plugins/plugin-host.ts#L198-L211
- resolve origin / capture scope：`src/boot/access-service.ts:26-36`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/src/boot/access-service.ts#L26-L36
- 返回 get/post 客户端：`src/boot/access-service.ts:32-49`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/src/boot/access-service.ts#L32-L49
- client.get(logicalPath)：`src/boot/access-service.ts:13-24`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/src/boot/access-service.ts#L13-L24
- createHttp(getNdsRequest()).get：`src/boot/access-service.ts:39-48`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/src/boot/access-service.ts#L39-L48
- 发起显式业务请求：`src/nds-request.config.ts:22-44`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/src/nds-request.config.ts#L22-L44
- HTTP response：`src/nds-request.config.ts:25-34`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/src/nds-request.config.ts#L25-L34
- 返回结果 / 错误：`src/boot/access-service.ts:39-48`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/src/boot/access-service.ts#L39-L48
- 返回或拒绝迟到响应：`src/stores/auth.ts:74-88`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/src/stores/auth.ts#L74-L88
## 图 11 · 从授权菜单到六种布局导航
- 可信页面目录 / 静态 + active plugin definitions：`src/router/access-catalog.ts:34-65`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/src/router/access-catalog.ts#L34-L65
- AccessSnapshot / menus / routeGrants：`packages/access/src/runtime.ts:49-67`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/packages/access/src/runtime.ts#L49-L67
- projectAuthorizedMenus：`src/router/access-navigation.ts:41-65`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/src/router/access-navigation.ts#L41-L65
- sliceMenuTree / 六种布局共用：`packages/shell/src/navigation.ts:94-115`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/packages/shell/src/navigation.ts#L94-L115
- createHostNavigator / 重新授权：`src/router/host-navigation.ts:32-47`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/src/router/host-navigation.ts#L32-L47
- route → Router：`src/router/host-navigation.ts:35-45`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/src/router/host-navigation.ts#L35-L45
- iframe → 宿主容器：`src/router/host-navigation.ts:37-47`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/src/router/host-navigation.ts#L37-L47
- external → 安全外链：`src/router/host-navigation.ts:22-30`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/src/router/host-navigation.ts#L22-L30
## 图 12 · 主题编辑、编译与持久化所有权
- TDesign 固定数据：`packages/theme-core/src/admin-compiler.ts:1-13`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/packages/theme-core/src/admin-compiler.ts#L1-L13
- Theme Studio：`packages/theme-studio/src/studio/use-studio.ts:7-23`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/packages/theme-studio/src/studio/use-studio.ts#L7-L23
- Theme Runtime Vue / 草稿 / 已提交 Profile：`packages/theme-runtime/src/vue.ts:17-72`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/packages/theme-runtime/src/vue.ts#L17-L72
- Theme Core / Token → CSS：`packages/theme-core/src/admin-compiler.ts:1-13`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/packages/theme-core/src/admin-compiler.ts#L1-L13
- Runtime StyleOwner / 当前主题域：`packages/theme-runtime/src/style-owner.ts:21-74`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/packages/theme-runtime/src/style-owner.ts#L21-L74
- 宿主 Settings Session / 账户 epoch / 字段 patch：`src/theme/settings-session.ts:31-55`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/src/theme/settings-session.ts#L31-L55
- Storage Coordinator / origin locks / single-tab：`src/theme/storage.ts:100-115`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/src/theme/storage.ts#L100-L115
- Shell / 业务组件 / 消费语义 CSS tokens：`src/App.vue:26-35`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/src/App.vue#L26-L35
## 图 13 · Access 授权事实源和消费者
- IAM / BFF / 真实授权（待联调）：`src/router/access-managed.ts:9-29`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/src/router/access-managed.ts#L9-L29
- AuthAdapter / managed / demo / disabled：`src/stores/auth.ts:60-74`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/src/stores/auth.ts#L60-L74
- Trusted Registry：`src/router/access-catalog.ts:48-65`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/src/router/access-catalog.ts#L48-L65
- @nds/access / normalize snapshot / epoch：`packages/access/src/runtime.ts:40-67`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/packages/access/src/runtime.ts#L40-L67
- Route guard / render guard：`src/router/access-navigation.ts:16-38`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/src/router/access-navigation.ts#L16-L38
- 菜单 / Tab / Shell：`src/router/access-navigation.ts:41-79`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/src/router/access-navigation.ts#L41-L79
- 操作 / AI / plugin / service：`packages/platform-runtime/src/ai/action-dispatcher.ts:114-143`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/packages/platform-runtime/src/ai/action-dispatcher.ts#L114-L143
- 撤权 / 切号 / logout：`src/boot/plugins.ts:77-90`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/src/boot/plugins.ts#L77-L90
## 图 14 · AI 动作执行与危险操作确认
- AI / Copilot Drawer：`src/boot/ai.ts:1-9`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/src/boot/ai.ts#L1-L9
- requestAiAction：`packages/platform-runtime/src/ai/action-dispatcher.ts:275-283`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/packages/platform-runtime/src/ai/action-dispatcher.ts#L275-L283
- risk 判断：`packages/platform-runtime/src/ai/action-dispatcher.ts:283-306`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/packages/platform-runtime/src/ai/action-dispatcher.ts#L283-L306
- 确认票据 / UI：`packages/platform-runtime/src/ai/action-dispatcher.ts:284-303`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/packages/platform-runtime/src/ai/action-dispatcher.ts#L284-L303
- confirmAndExecute：`packages/platform-runtime/src/ai/action-dispatcher.ts:309-322`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/packages/platform-runtime/src/ai/action-dispatcher.ts#L309-L322
- invokeValidated：`packages/platform-runtime/src/ai/action-dispatcher.ts:194-237`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/packages/platform-runtime/src/ai/action-dispatcher.ts#L194-L237
- 拒绝且不执行：`packages/platform-runtime/src/ai/action-dispatcher.ts:114-143`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/packages/platform-runtime/src/ai/action-dispatcher.ts#L114-L143
- 结构化结果 / AI Block：`packages/platform-runtime/src/ai/block-registry.ts:1-20`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/packages/platform-runtime/src/ai/block-registry.ts#L1-L20
## 图 15 · API 设计期与运行期配置分工
- OpenAPI 规范：`config/request-demo.openapi.json:1-14`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/config/request-demo.openapi.json#L1-L14
- nds-api.config.json：`nds-api.config.json:1-20`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/nds-api.config.json#L1-L20
- src/api/factory.ts / 生成 API / DTO：`src/api/factory.ts:1-15`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/src/api/factory.ts#L1-L15
- public/config.js / 部署 origin tag → URL：`src/boot/runtime-config.ts:1-10`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/src/boot/runtime-config.ts#L1-L10
- src/nds-request.config.ts：`src/nds-request.config.ts:6-44`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/src/nds-request.config.ts#L6-L44
- 同一 AE 实例 / createHttp(getNdsRequest())：`src/boot/access-service.ts:39-49`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/src/boot/access-service.ts#L39-L49
- 业务 API（后端鉴权）：`src/api/factory.ts:7-13`；https://github.com/natureworkds/nds-web-templ/blob/85252e29a809fddf6aba0cc4542a2931c8abc320/src/api/factory.ts#L7-L13
## 图 16 · 应用与纯插件生成器、完整封装和质量门禁
- 原十包核心候选 / 归档＋SBOM：`scripts/release-pack.mjs:14-63`；本地源码 0a56b23b
- scaffold:lock-candidate / 锁与源指纹绑定：`scripts/scaffold-lock-candidate.mjs:10-55`；本地源码 0a56b23b
- 完整封装 v3 / 24个实际文件：`tools/create/scaffold-locks.mjs:87-107`；本地源码 0a56b23b
- scaffold:app / 可运行宿主＋业务远程：`tools/create/app-scaffold.mjs:16-33`；本地源码 0a56b23b
- scaffold:plugin / SFC＋playground＋remote：`tools/create/plugin-scaffold.mjs:15-60`；本地源码 0a56b23b
- 路径与源输入门禁：`tools/create/target.mjs:9-61`；本地源码 0a56b23b
- 冻结安装／实际消费：`tools/create/candidate.mjs:82-100`；本地源码 0a56b23b
- 开发期／生产隔离：`build/plugins/dev-runtime-optimizer.ts:19-35`；本地源码 0a56b23b
- 统一打包校验：`scripts/release-policy.mjs:12-63`；本地源码 0a56b23b
- 独立验证／回归 / 生产字节保持：`tests/native-scaffold-matrix.mjs:44-94`；本地源码 0a56b23b
- macOS 原生 Safari / 预览/开发/组合验收：`tests/native-safari-probe.mjs:155-192`；本地源码 0a56b23b