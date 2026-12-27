# NDS v3 独立框架接入与开发实践手册（G3 本地交付版）

版本 v1.0 · 2026-12-28 · 当前产品候选 2b1c2559d8a0d5fc3276958b7375e0dbe5694301 的九包。本文面向初次使用模板的新开发者、迁移旧工程的开发者和第三方业务模块作者。G3只证明框架本地结构化交付、实际消费与回退；真实权限仍处于下一阶段。实际registry未发布，Mac/Windows原生验收尚待。

## 1. 为什么同一个仓库、多个包

NDS 是模板与可复用框架，不是将全部业务绑定到一个后台。同一 Monorepo 让团队统一代码审查、依赖锁和回归；公开 npm 包接口与独立 SemVer 让不同业务项目按需组合。应用是最终装配者，而不是所有公共逻辑的存放处。

```text
业务应用（自己的配置、页面、服务 adapters、业务插件）
   ├─ @nds/shell       六布局/Screen/Blank/导航契约
   ├─ @nds/theme-studio → @nds/theme-runtime → @nds/theme-core
   │      仅Admin可选             scope/存储        纯Token与官方基线
   └─ @nds/platform-runtime → @nds/plugin-sdk
          插件事务/动作/上下文       三方契约与测试工具
   通用：@nds/utils、@nds/hooks、@nds/uno-preset
```

Shell 与主题是兄弟能力：Shell 接收窄页面/菜单/设置端口，不导入主工程 Store，不接管权限服务；Theme Core 不依赖 Vue 或 DOM；Runtime 管理样式、存储和资源生命周期；Studio 仅编辑UI；Platform 管理插件/AI动作/确认和回滚，不依赖 Quasar、业务SDK以外的主题或Shell。宿主提供 AE 逻辑请求 client、当前用户/权限与路由；插件消费这些端口，不启动第二个宿主。以上是可维护性的关键：升级产品显示与升级请求/权限、业务插件可以相互独立。

## 2. 包和当前候选版本

| 包 | 版本 | 推荐入口 |
| --- | --- | --- |
| @nds/theme-core | 1.0.0-rc.1 | 纯编译/模型、`/official`、`/model` |
| @nds/theme-runtime | 1.0.0-rc.1 | `/admin`、`/screen`、`/blank`、`/vue`、`/persistence`、`/assets`、`/assets-vue` |
| @nds/theme-studio | 1.0.0-rc.1 | `/dock`、`/editor`及对应CSS |
| @nds/shell | 1.0.0-rc.1 | `/layout`、`/navigation`、`/layout-controller`、`/admin`、`/screen`、`/blank`及对应CSS |
| @nds/platform-runtime | 1.0.0-rc.1 | 通用 createPluginHost、AI动作/上下文及 `/routing` |
| @nds/plugin-sdk | 3.0.0 | defineNdsPlugin、类型、`/testing` |
| @nds/utils、@nds/hooks、@nds/uno-preset | 各2.2.0 | 独立工具、Vue组合函数与Uno布局快捷规则 |

实际候选版本并不是 registry 已发行版本。固定主题三包同组，其余独立版本；CLI scripts/create和根应用私有。公共包只走 package.json exports，禁止读取其他包内部src，不靠根安装偶然hoist。浏览器依赖共享五单例：Vue、Pinia、Vue Router、TDesign、Plugin SDK，禁止重复启动或加入私有共享实现。

## 3. 新手：创建并独立运行应用

前提：Node22.22.2、pnpm10.29.2；获得本轮真实已核验九包目录（compatibility.json、tgz与SBOM）。维护者可参照[版本/产物流](../knowledge/v3-release-candidates.md)执行 release:prepare。普通开发者直接使用同批候选目录，不再次编译公共包。

在模板根目录：

```sh
pnpm scaffold:app --dir ../water-portal --name water-portal --app-id water-portal --plugin-id water-business --plugin-version 1.2.0 --base-path /portal/ --product-kind hybrid --candidate-dir /absolute/verified-candidate
cd ../water-portal
pnpm install
pnpm install --frozen-lockfile
pnpm typecheck
pnpm build
pnpm preview
```

输出目录必须新空目录。首次生成后检查 config/nds-app.json、vendor/nds-packages/candidate.lock.json、package.json 与 pnpm-lock.yaml，应用不再含公共 packages 源码；固定版本 tgz 由本地 file: 依赖和内部 override 解析。生产构建实际 dist/spa；开发预览选择自己的端口部署base。根据目标产品使用 admin、screen 或 hybrid。Screen独立入口不加载Admin主题工作室/编译器与样式；并非隐藏同一套后台DOM。

一般业务开发集中在 src/features 内。基础宿主 Router 模块显式注册；详情/业务动态路径有稳定 route name、meta 与组件。布局设置由Shell控制器统一，页面不要直接操作Shell DOM。真实生产授权将按后续Access契约进一步约束访问，现在仅演示。

## 4. 普通 Vue 应用如何按需使用主题

只需要颜色/Token编译而不用任何框架壳时，可直接使用 Core：

```ts
import { defaultAdminTheme, compileAdminTokens } from '@nds/theme-core'
const profile = defaultAdminTheme('#0052D9')
const tokens = compileAdminTokens(profile, 'light')
```

需要 Admin/Hybrid 样式生命周期时由一个宿主持有Style Owner：

```ts
import { createThemeStyleController } from '@nds/theme-runtime/admin'
import { defaultAdminTheme } from '@nds/theme-core'
const theme = createThemeStyleController(document)
theme.apply({
  shell: 'admin', mode: 'light', sideMode: 'light',
  brand: '#0052D9', profile: defaultAdminTheme('#0052D9')
}, true)
// 退出宿主时调用 theme.dispose()
```

独立Screen请使用 `createScreenProductThemeController`（`@nds/theme-runtime/screen`）及相应 `screen.css`，不要导入Studio或Admin controller。主题编辑器顶部关闭，底部撤销/保存，文件菜单统一导入与导出；用户保存、草稿、账号、应用id、base的生命周期不可通过随意修改localStorage或DOM替代。详见[主题事务](../knowledge/v3-theme-runtime.md)、[Studio](../knowledge/v3-theme-studio-package.md)、[非Admin壳](../knowledge/v3-shell-non-admin.md)。

Shell可由普通Vue宿主通过 `@nds/shell/admin` 或 `/screen` 等消费；Admin需要由宿主提供公开 AdminShellProps/State/Actions/Chrome，菜单的数据契约不等于路由权限。详细真实示例及端口见[Admin Shell与可信导航](../knowledge/v3-shell-admin.md)、[布局控制器](../knowledge/v3-shell-layout-controller.md)。

## 5. 第三方业务插件与互为宿主

```sh
pnpm scaffold:plugin --dir ../gis-extension --id gis-extension --version 1.0.0 --title GIS --candidate-dir /absolute/verified-candidate
cd ../gis-extension
pnpm install
pnpm install --frozen-lockfile
pnpm typecheck
pnpm build
```

第三方只消费SDK归档；插件定义用唯一ID、version、mountPrefix、显式routes/actions；容器名由同一 ID 与 version 确定。不要用业务应用的 router、Pinia、主题或请求客户端副本，传入ctx是目标宿主边界。插件动作risk read/dangerous、allowedCallers及权限由宿主执行，高危需要确认；前端确认不代替服务端鉴权。

新生成App已经具备双产物：
- `pnpm build` 独立装配业务，输出dist/spa；
- `pnpm build:plugin` 同一 generated-business 实现，输出dist/plugin（manifest、remoteEntry和CSS）。部署时manifest相对资源由真实manifest目录解析，宿主配置 allowedPluginOrigins 只包含可信部署origin；调换版本/容器名称而不改实际导出的身份会被拒绝。

例如供水A water-business、GIS B gis-business和综合门户C，各自工程生成不同appId/pluginId，使用同一兼容包组合。C 通过其宿主PluginHost.loadRemoteManifest 加载A/B manifest，使用跨模块 actions.dispatchDynamic 或ctx动作接口调度；无需重新构建C。卸载会移除对应路由、动作、样式与实例，活动页安全回退；实际环、冲突与失败升级均有专门负控。不要给A/B设置形成必需依赖循环的requires；互装是选择不同的宿主运行，不代表在同一活动图中必须循环依赖。

实际公共接口及宿主依赖注入见[Platform Runtime](../knowledge/v3-platform-runtime.md)。权限在M4接入前仅合成演示；真实用户/租户、菜单/route grants和资源授权来自后端可信适配器，绝不将后端给出的任意component URL/JS当作可运行代码。

## 6. 资源、Iframe、外链

本地资源默认、远程可选。远程策略用部署config中的版本、baseURL和许可的精确origin及语义ID（logo.light、font.brand、menu.dashboard等），字体/Logo需真实SHA256，限制大小、类型、超时，不附带认证凭据，拒绝非法跳转，失败本地兜底。实际版本路径隔离浏览器缓存；账号/壳变化取消迟到请求并释放Blob/字体。Screen/Blank不加载Admin资源。详见[统一资源契约](../knowledge/v3-theme-assets.md)。

Iframe、外部链接由可信资源ID/导航配置映射，前端不得把菜单数据中的任意URL当作给用户执行的内容。Iframe在允许来源、隔离与安全策略内；外链独立页面打开；后端授权与资源白名单是两道不同的门。M4会把这些资源ID及直接URL grant纳入权限。

## 7. 验收与交付

普通开发：typecheck、项目真实build，检查路径和部署base。公共包变更使用包级Changeset；新产品运行独立首次/冻结安装、真实页面/菜单及刷新、主题文件事务，插件安装/卸载/失败回退；发布候选必须pack并对相同archive验收，不能再次重打包上传。G3证据包括真实九包、独立普通Vue、六生成工程、A↔B/C、20/100轮、六布局与两预设、双来源资源/坏内容降级、Screen构建图与原版回退。未来实际私服上传必须事先取得批准的目标registry、scope、版本、dist-tag，再验证下载SHA和冻结安装。当前未发布、未连接可用Mac/Windows，不宣称跨平台或真实权限已通过。
