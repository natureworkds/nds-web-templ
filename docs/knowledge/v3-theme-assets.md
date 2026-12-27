# NDS v3 主题资源：本地优先与受控远程

版本 v1.1 · 2026-12-28 · M2-06：统一 Admin Shell Logo/菜单语义资源与 Studio/字体，保留独立消费、本地兜底与作用域。
## 1. 职责与使用边界

资源策略归**部署方**管理，不属于个人主题配置（ThemeProfile）、路由菜单数据或插件配置。默认 `assetPolicy: { mode: 'local' }`，使用随包构建的图标、图片及系统字体，不发起远程资源请求。主题 Core 保持纯数据/编译；Runtime 提供资源解析与释放，Studio 与 Admin Shell 通过声明式语义 ID 引用资源。不安装 Studio 的普通 Vue 消费者也可以独立使用 Runtime；没有 provider 时 Studio 直接使用本地资源。

远程策略中的 `remote` 和 `hybrid` 都保持本地占位和失败降级，不允许关闭本地兜底。只加载已配置且当前活动组件需要的资源；切换账号、离开 Admin 或卸载作用域时取消旧请求、撤销 Blob URL 及注销该作用域创建的 FontFace。Screen 和 Blank 没有 Admin 资源 provider，即使部署启用远程策略也不加载 Admin 资源。M1-05 接入 Studio 与 Admin 品牌字体；M2-06 将 Shell 品牌图形及菜单语义图标接入同一作用域解析器。Custom 最小壳基于 Blank 能力，不安装 Admin 资源 provider；独立应用的真实企业 CDN 和发布验收留给 M3-06。

## 2. 配置示例

在部署产物的 `config.js` 中保留现有 `window.__NDS_CFG__` 配置，并新增如下字段。以下是**示例**，域名、版本、资源路径与 SHA-256 必须替换为实际部署内容；不需要远程资源就维持 local 模式。

```js
assetPolicy: {
  mode: 'hybrid',
  version: 'v20261227',
  baseURL: 'https://assets.example.com/nds/theme/',
  allowedOrigins: ['https://assets.example.com'],
  timeoutMs: 2000,
  resources: {
    'studio.dock-palette': {
      kind: 'image',
      path: 'studio/palette.svg',
      mime: 'image/svg+xml',
      maxBytes: 32768
    },
    'menu.dashboard': {
      kind: 'image',
      path: 'menu/dashboard.svg',
      mime: 'image/svg+xml',
      maxBytes: 32768
    },
    'logo.light': {
      kind: 'image',
      path: 'logo/light.svg',
      mime: 'image/svg+xml',
      sha256: '<替换为实际文件的64位十六进制SHA256>'
    }
  }
}
```

解析请求为 `https://assets.example.com/nds/theme/v20261227/studio/palette.svg`。若部署在 `/portal/` 且资源也在应用内，可设置 `baseURL: 'theme-assets/'` 并将当前应用的准确 origin 配入 allowlist（不含路径）。远程优先 HTTPS；HTTP 仅允许同源。版本是目录片段，而非任意查询参数；升级静态资源时应发布新版本目录。

主题 Studio 使用 `studio.*`，Shell 使用 `menu.*`、`logo.light`、`logo.dark`、`logo.compact`；品牌字体固定 ID `font.brand`，字体 MIME 为 `font/woff2`（推荐）或 `font/woff`，必须提供实际文件的 64 位十六进制 SHA-256；品牌 Logo 同样必须提供 SHA-256，普通图标可选但建议提供。支持 SVG/PNG/JPEG/WebP；禁止无约束 URL、跨域 HTTP、重定向、查询/片段、凭据、路径穿越和任意资源类型。版本、语义 ID 及路径均经格式验证。Linux 可运行 `sha256sum logo/light.svg`，macOS 可运行 `shasum -a 256 logo/light.svg` 获取实际摘要。示例仅声明浅色 Logo，未声明的深色/紧凑变体继续使用本地。

菜单语义 ID 由可信宿主菜单的 icon 名称生成，例如 icon: `dashboard` 对应 `menu.dashboard`，不是路由名或图片 URL。仅匹配策略允许的格式且配置了资源才远程解析；无效/未知语义使用原来的本地 TDesign fallback（dashboard/extension/app）。远程菜单图标应提供透明背景、单色剪影，渲染为 currentColor mask，继承选中/明暗颜色且固定原图标尺寸。Logo 用经过解码验证的 Blob 图像，固定容器与 object-fit: contain，保留品牌可访问名称与失败本地兜底。

## 3. 部署与安全

- HTTPS 基础地址与 exact-origin allowlist 由部署方固定；服务器对跨域访问提供正确 CORS 响应。浏览器 fetch 不发送 cookie/凭据，也不携带请求 API 的 Authorization。不要将 API 地址、插件分发地址与资源策略混用。
- CSP 需允许对应 `connect-src` 与经过验证的 `img-src blob:`；应在实际目标浏览器和企业代理环境验收。优先通过同源静态服务减少额外开放的网络范围。
- 校验成功后才将图像交给 img/mask 使用，拒绝 SVG 主动脚本、外部引用、实体及常见主动元素，检查栅格与字体格式及实际解码/FontFace 加载。字体采用可释放的固定族名 `NDSRemoteBrand`，仅 Admin 样式选择它；失败后仍使用系统字体。带 digest 资源需要可用的 Web Crypto；不满足时安全回退。
- 清单最多 64 条；每个作用域最多 32 个缓存任务，含在途预留与已接受资源合计 8 MiB；图片最大 256 KiB、字体最大 2 MiB（可配置更小）；请求超时 100–10000 ms，默认 2000 ms。失败也在当前作用域内缓存，避免重复请求；重新进入作用域可重试。
- 不下载执行任何 JS/CSS 文件，不接受配置中的直接 CSS 或外部资源 URL。配置错误只关闭可选远程资源功能并给出脱敏日志，不影响默认本地 UI；网络/超时/CORS/格式/完整性错误均回退，不记录原始 URL、响应、凭据。

## 4. 部署回退

以完整发布目录为原子单位回退（包含同版本的 `config.js`、HTML、CSS、JS 和资源）。旧版 f5560e61 的严格配置校验不认识 `assetPolicy`，不可只回退 JS 而保留新版 config.js；不要清除个人 localStorage 或改变稳定应用 ID。独立隔离 origin 的真实回退测试见 `tests/e2e/theme-g1-rollback.mjs`。

## 5. 独立消费者

```ts
import { parseAssetPolicy, createAssetResolver } from '@nds/theme-runtime/assets';

const policy = parseAssetPolicy({ mode: 'local' }, 'https://app.example.com/portal/');
const resolver = createAssetResolver(policy);
const imageUrl = (await resolver.image('studio.dock-palette')) ?? localPaletteUrl;
// 作用域卸载前调用；由调用者控制本地占位与组件生命周期。
resolver.dispose();
```

Vue 可使用 `@nds/theme-runtime/assets-vue` 的 `provideThemeAssetScope` 和 `useThemeAssetUrl`；宿主提供活动账号/Shell scope，不将业务 Store 传入 Studio。独立 `@nds/shell/admin` 仅接受可选的 `AdminChrome.useImageAsset` 窄适配器（类型 `AdminImageAsset`），默认不引入 Runtime；若需要受控远程，宿主在 AdminShell 的祖先 setup 中提供 scope，再将 `useThemeAssetUrl` 作为该属性传入。Shell 不自行 fetch，只接受适配器提供的已验证 Blob 或原本地值；普通消费者可完全不传。纯 Node/SSR 不请求浏览器资源。生产使用固定版本的本地资源清单而非第三方任意图标地址。

## 6. 验收入口

生产 Hybrid 构建后运行 `pnpm test:shell:assets` 以及 `pnpm test:theme:assets`；Screen 独立构建后运行 `node tests/e2e/theme-assets-screen.mjs`。实际 Chrome 通过受控合成资源响应检验本地默认、远程成功、失败回退、账号取消、字体回收与 Screen/Blank 零请求。真实 CDN、针对企业 CSP/跨域及目标平台、独立版本发布的最终验证是后续门禁；受控响应不等于生产 CDN 已验收。


## 账号资源作用域切换

应用宿主应先同步关闭旧账号的编辑器和设置入口、暂停资源作用域为 null，等待 Vue 将旧消费者移除，再对最新账号发布新资源作用域。快速连续切换时清理过期 watcher，旧作用域不重新启动请求。这属于宿主会话与资源所有权协调，不向 Theme Core、Shell 或 Runtime 传入企业 IAM 角色。仅用 nextTick 延迟解析器而未明确关闭旧消费者，可能使新 resolver 暴露时旧编辑器仍活跃。
