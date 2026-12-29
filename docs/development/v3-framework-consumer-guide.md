# NDS v3 独立框架接入与开发实践手册（M4-03 本地操作与数据授权版）

版本 v1.2 · 2026-12-28 · 本地产品候选 d3953c7540102bfc699c1acaa49b5394a74bd310 的十包（候选第九批，应用代码修复 e8434c1）；v1.1 为 M4-02 授权路由与资源接入版，v1.0 为 G3 独立框架手册。新增同一会话的操作、服务、插件与 AI 权限，以及受控后端独立 HTTP 拒绝验证。面向初次使用模板、迁移旧工程和编写第三方模块的开发者。真实企业 IAM、生产数据范围、私服/生产 CDN 与 Mac/Windows 原生验收尚待；本地 mock 不是生产授权。2026-12-28 项目负责人决定暂缓真实 IAM 联调（M4-04、G4 未验收），恢复条件见[联调准备清单](v3-iam-integration-checklist.md)。v1.2.1：补记该暂停决定和验收边界，代码候选与包版本不变。

v1.2.2 · 2026-12-29：生成器专项 S1/S2 本地验收，补记纯插件真实 Vue SFC、开发 playground、非根路径 preview 及既有工程迁移。原十包及真实 IAM边界不变，S3 对完整候选增加两个冻结锁模板，最终验收另行核对。

## 1. 为什么同一个仓库、多个包

NDS 是模板与可复用框架，不是将全部业务绑定到一个后台。同一 Monorepo 让团队统一代码审查、依赖锁和回归；公开 npm 包接口与独立 SemVer 让不同业务项目按需组合。应用是最终装配者，而不是所有公共逻辑的存放处。

```text
业务应用（自己的配置、页面、服务 adapters、业务插件）
   ├─ @nds/shell       六布局/Screen/Blank/导航契约
   ├─ @nds/theme-studio → @nds/theme-runtime → @nds/theme-core
   │      仅Admin可选             scope/存储        纯Token与官方基线
   ├─ @nds/access      可信页面/资源、统一授权快照与会话代次
   └─ @nds/platform-runtime → @nds/plugin-sdk
          插件事务/动作/上下文       三方契约与测试工具
   通用：@nds/utils、@nds/hooks、@nds/uno-preset
```

Shell 与主题是兄弟能力：Shell 接收窄页面/菜单/设置端口，不导入主工程 Store，不接管权限服务；Theme Core 不依赖 Vue 或 DOM；Runtime 管理样式、存储和资源生命周期；Studio 仅编辑UI；Platform 管理插件/AI动作/确认和回滚，不依赖 Quasar、业务SDK以外的主题或Shell。Access 不依赖 Vue、Shell、Theme 或 IAM 产品；宿主 Adapter 提供标准化授权并投影到 Router、Shell 与插件端口。宿主提供 AE 逻辑请求 client、当前用户/权限与路由；插件消费这些端口，不启动第二个宿主。以上是可维护性的关键：升级产品显示与升级请求/权限、业务插件可以相互独立。

## 2. 包和当前候选版本

| 包 | 版本 | 推荐入口 |
| --- | --- | --- |
| @nds/theme-core | 1.0.0-rc.1 | 纯编译/模型、`/official`、`/model` |
| @nds/theme-runtime | 1.0.0-rc.1 | `/admin`、`/screen`、`/blank`、`/vue`、`/persistence`、`/assets`、`/assets-vue` |
| @nds/theme-studio | 1.0.0-rc.1 | `/dock`、`/editor`及对应CSS |
| @nds/shell | 1.0.0-rc.3 | `/layout`、`/navigation`、`/layout-controller`、`/admin`、`/screen`、`/blank`及对应CSS |
| @nds/access | 1.0.0-rc.2 | createTrustedPageRegistry、createAccessRuntime、AuthAdapter / AccessSnapshot |
| @nds/platform-runtime | 1.0.0-rc.3 | 通用 createPluginHost、可选授权与路由准入、AI动作/上下文及 `/routing` |
| @nds/plugin-sdk | 3.0.0 | defineNdsPlugin、类型、`/testing` |
| @nds/utils、@nds/hooks、@nds/uno-preset | 各2.2.0 | 独立工具、Vue组合函数与Uno布局快捷规则 |

实际候选版本并不是 registry 已发行版本。固定主题三包同组，其余独立版本；CLI scripts/create和根应用私有。公共包只走 package.json exports，禁止读取其他包内部src，不靠根安装偶然hoist。浏览器依赖共享五单例：Vue、Pinia、Vue Router、TDesign、Plugin SDK，禁止重复启动或加入私有共享实现。

## 3. 新手：创建并独立运行应用

前提：Node22.22.2、pnpm10.29.2；获得本轮真实已核验十包目录（compatibility.json、tgz、SBOM、scaffold-locks.json 及两份生成锁）。维护者参照[版本/产物流](../knowledge/v3-release-candidates.md)先执行 release:prepare 生成 core-only，再用 scaffold:lock-candidate 封装完整双锁与源指纹。普通开发者直接使用同批候选目录，不再次编译公共包。

在模板根目录：

```sh
pnpm scaffold:app --dir ../water-portal --name water-portal --app-id water-portal --plugin-id water-business --plugin-version 1.2.0 --base-path /portal/ --product-kind hybrid --candidate-dir /absolute/verified-candidate
cd ../water-portal
pnpm install --frozen-lockfile
pnpm typecheck
pnpm build
pnpm preview
```

输出目录必须新空目录。首次生成后检查 config/nds-app.json、vendor/nds-packages/candidate.lock.json、package.json 与 pnpm-lock.yaml，应用不再含公共 packages 源码；固定版本 tgz 由本地 file: 依赖和内部 override 解析。生产构建实际 dist/spa；`pnpm preview` 读取与 Quasar prod 构建一致的 VITE_BASE_URL（/portal/ 等）；不要重复传不同 base。根据目标产品使用 admin、screen 或 hybrid。Screen独立入口不加载Admin主题工作室/编译器与样式；并非隐藏同一套后台DOM。

一般业务开发集中在 src/features 内。基础宿主 Router 模块显式注册；详情/业务动态路径有稳定 route name、meta 与组件。布局设置由Shell控制器统一，页面不要直接操作Shell DOM。应用模板的 access.mode=demo 明确启用合成演示；缺 access 字段默认关闭业务路由。生产应替换为已授权的受管 Adapter 并完成真实后端验收。Menu/RouteGrant/操作码分别表达不同授权维度。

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
pnpm install --frozen-lockfile
pnpm typecheck
pnpm build
```

第三方只消费SDK归档；本地运行 `pnpm dev` 调试真实 Vue SFC 与 SDK mock（非生产宿主），生产 build 不含 playground。样式与资源实际构建后由共享 manifest emitter 生成清单。已有项目按 [最小迁移指南](v3-scaffold-existing-projects.md) 选择性调整，不重生成覆盖。插件定义用唯一ID、version、mountPrefix、显式routes/actions；容器名由同一 ID 与 version 确定。不要用业务应用的 router、Pinia、主题或请求客户端副本，传入ctx是目标宿主边界。插件动作risk read/dangerous、allowedCallers及权限由宿主执行，高危需要确认；前端确认不代替服务端鉴权。

新生成App已经具备双产物：
- `pnpm build` 独立装配业务，输出dist/spa；
- `pnpm build:plugin` 同一 generated-business 实现，输出dist/plugin（manifest、remoteEntry和CSS）。部署时manifest相对资源由真实manifest目录解析，宿主配置 allowedPluginOrigins 只包含可信部署origin；调换版本/容器名称而不改实际导出的身份会被拒绝。

例如供水A water-business、GIS B gis-business和综合门户C，各自工程生成不同appId/pluginId，使用同一兼容包组合。C 通过其宿主PluginHost.loadRemoteManifest 加载A/B manifest，使用跨模块 actions.dispatchDynamic 或ctx动作接口调度；无需重新构建C。卸载会移除对应路由、动作、样式与实例，活动页安全回退；实际环、冲突与失败升级均有专门负控。不要给A/B设置形成必需依赖循环的requires；互装是选择不同的宿主运行，不代表在同一活动图中必须循环依赖。

实际公共接口及宿主依赖注入见[Platform Runtime](../knowledge/v3-platform-runtime.md)。权限在M4接入前仅合成演示；真实用户/租户、菜单/route grants和资源授权来自后端可信适配器，绝不将后端给出的任意component URL/JS当作可运行代码。

## 6. 资源、Iframe、外链

本地资源默认、远程可选。远程策略用部署config中的版本、baseURL和许可的精确origin及语义ID（logo.light、font.brand、menu.dashboard等），字体/Logo需真实SHA256，限制大小、类型、超时，不附带认证凭据，拒绝非法跳转，失败本地兜底。实际版本路径隔离浏览器缓存；账号/壳变化取消迟到请求并释放Blob/字体。Screen/Blank不加载Admin资源。详见[统一资源契约](../knowledge/v3-theme-assets.md)。

Iframe、外部链接由可信资源ID/导航配置映射，前端不得把菜单数据中的任意URL当作给用户执行的内容。Iframe在允许来源、隔离与安全策略内；外链独立页面打开；后端授权与资源白名单是两道不同的门。M4-02 已将可信资源 ID 及直接访问 grant 纳入同一 AccessSnapshot；iframe 的 grant 不隐式赋予外链 fallback 权限。即使菜单隐藏，未授予的直接 URL 也不会加载保护页面。

## 7. 企业权限中心的接入方法

最重要的依赖方向是：**应用的 AuthAdapter → AccessSnapshot → Router / Shell / PluginHost 端口**。不要在 Theme 或 Shell 组件里调用某个 IAM 的专用接口。不同后台可以有不同数据结构，应用开发者只维护自己的适配器。

```ts
import { createTrustedPageRegistry, createAccessRuntime, type AuthAdapter } from '@nds/access'
const pages = createTrustedPageRegistry([
  { kind: 'page', pageKey: 'asset.detail', routeName: 'asset-detail' },
  { kind: 'iframe', resourceId: 'ops-monitor' },
  { kind: 'external', linkId: 'help-center' }
])
const adapter: AuthAdapter = {
  async load(signal) {
    // 实例项目在此通过受管 AE API 读取并转换后端数据。
    return {
      userId: 'fixture-user', tenantId: 'fixture-tenant', revision: '1',
      permissions: ['asset:read'],
      routeGrants: [{ kind: 'page', pageKey: 'asset.detail' }],
      menus: []
    }
  },
  async logout() {}
}
const access = createAccessRuntime(pages, adapter)
await access.refresh()
console.log(access.can('asset:read')) // true
console.log(access.resolve({ kind: 'page', pageKey: 'asset.detail' })) // 前端可信 routeName
```

上例只演示公共包契约。模板已在应用侧装配实际 Router 守卫、动态插件路由准入、授权 NavTree、iframe/外链、搜索/标签/面包屑同步及统一 epoch。后端决定有权哪些稳定 ID 和操作码，不返回任意 JS/组件地址供前端执行；无菜单详情可以由独立 route grant 授予。真实 IAM 的具体 API/账号/版本仍待授权接入。详情与 managed 配置示例见 [Access 授权契约](../knowledge/v3-access-contract.md)。生产 API 必须独立核验用户、租户、资源及操作权限，前端隐藏菜单或按钮不是后端数据安全证明。

## 8. 验收与交付

普通开发：typecheck、项目真实build，检查路径和部署base。公共包变更使用包级Changeset；新产品运行独立首次/冻结安装、真实页面/菜单及刷新、主题文件事务，插件安装/卸载/失败回退；发布候选必须pack并对相同archive验收，不能再次重打包上传。G3证据包括真实九包、独立普通Vue、六生成工程、A↔B/C、20/100轮、六布局与两预设、双来源资源/坏内容降级、Screen构建图与原版回退。未来实际私服上传必须事先取得批准的目标registry、scope、版本、dist-tag，再验证下载SHA和冻结安装。候选必须保留验收同批真实 tgz 的 SHA，即使 pnpm 重打相同版本也可能因 JSON 字段顺序改变摘要。M4-03 十包 v9 候选、六独立工程和受控权限接口验收见 [M4-03 阶段报告](../verification/v3-monorepo-m4-access-operations-20261228.md)；当前未发布、真实权限未验。本轮生成器专项已在Linux及原生Windows Chrome/Edge实际验证；macOS/Safari未验。当前适用证据与完整封装见 S4/S5 阶段报告。


## 9. 企业权限集成：操作与数据边界

在受管 Access 快照的 `permissions` 中使用稳定业务权限码，禁止在业务组件内重复映射角色。菜单/route grant 只决定可达页面，并不授予页面操作或数据权限。普通组件使用宿主 `useAccess().can('asset:edit')` 或 `v-can="'asset:edit'"`，执行入口再次检查；独立插件使用宿主注入的 `nds-can` 显示权限，动作通过 SDK `permissions` 及宿主 dispatcher 执行，并不能依赖按钮隐藏。默认未分类动作要求 `action:<name>`，AI 另需 `ai:open`。设置（含主题）为 `ui:settings`，context、card、logical service 分别为 `context:<id>`、`block:<type>`、`service:<tag>`，远程插件装载需 `plugin:load` 和 `plugin:load:<id>`，卸载为 `plugin:unload:<id>`。这些码只是参考宿主的集成约定，企业可在服务端适配层映射到统一权限模型。

插件通过 `ctx.getRequestClient(tag)` 获取 AE 受管逻辑客户端，不自行读 token/构造其他 origin 的请求。请求客户端只能在获取时的用户、租户及授权 epoch 使用；会话变化后必须重新取得客户端。服务端必须独立校验 bearer/会话、资源、数据范围、操作授权、幂等和高危操作，不接受前端的 userId 作为授权。由真实 IAM 提供的权限与业务数据权限不能用本地 mock 替代。受管模式不接受 query string 指定 AI 原始 SSE 地址；没有明确可信 AI 网关配置时，只展示已授权本地能力，不发送业务上下文至未经授权地址。

切换账号时，宿主先关闭旧编辑器与暂停资源 scope，再在旧消费者已卸载后启用新账号资源 scope；不把权限定制放入主题包。

远程业务装配采用“装载权 → 可信定义 → 页面授权”的两段准入。后台首先下发全局与指定插件的装载码，宿主核验已信任来源/manifest 后登记定义；随后由授权系统按可信插件清单提供已知 pageKey、操作权限和菜单，动态刷新生效。装载权不自动授予路由、操作或数据；撤销装载权时同步撤销该插件的页面授权。部署端应维护可信业务插件目录，禁止向未完成注册的宿主下发未知 pageKey，避免将目录同步问题误当业务授权成功。

真实后端环境准备与 M4-04 验收见 [真实权限系统联调准备清单](v3-iam-integration-checklist.md)。本地受控 200/403 与插件装配证据仅用于证明前端框架合同及后端拒绝链可接入，不替代企业 IAM 生产验收。

> 2026-12-29更新：完整候选 v3 保留 v9 核心21个文件原始字节，再绑定双锁和生成器输入；S4与 S5 Linux/Windows实测结论参见[生成器 S4](../verification/v3-scaffold-s4-20261229.md)与[S5](../verification/v3-scaffold-s5-20261229.md)。真实IAM M4-04/G4仍暂缓。
