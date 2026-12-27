# NDS v3 通用 Admin Shell 与可信导航

版本 v1.0 · 2026-12-27 · M2-03：通用 Admin UI、Host Navigation Adapter、受控 iframe/外链。

## 1. 依赖边界

`@nds/shell/admin` 提供 AdminShell、六布局、一/二级菜单、顶部栏、Tabs、品牌和页面配置抽屉。Shell 只消费 `AdminShellState`、`AdminNavigationView`、`AdminChrome`、`AdminShellActions`，不依赖宿主 Pinia/Router/PluginHost/Auth、业务数据、Theme Studio、Quasar 或 UnoCSS。TDesign 基础组件由消费者安装，结构 Less 与样式变量已编译为 `@nds/shell/admin.css`。用户身份、通知/帮助/产品跳转/AI 等业务交互由应用注入，缺省功能不显示；可选 Studio 通过 `theme-workbench` slot 装配。品牌本地图片由应用提供，M2-06 接入统一语义资源 resolver。

宿主拥有 Router、菜单来源、权限和请求环境。Shell 不解析后端权限，也不持久化另一份主题或布局。NDS 宿主沿用 M1/M2-02 的统一设置事务，读取路由及插件生成 NavTree、过滤 Tabs 并调用真实 Router。

## 2. 独立 Vue 应用接入

```ts
import { createApp } from 'vue';
import TDesign from 'tdesign-vue-next';
import 'tdesign-vue-next/es/style/index.css';
import '@nds/shell/admin.css';
// AdminShell 从 @nds/shell/admin 导入，在 App 中传入下面的明确端口。
createApp(App).use(TDesign).use(router).mount('#app');
```

```vue
<AdminShell
  :state="state"
  :navigation="navigation"
  :chrome="chrome"
  :actions="actions"
>
  <router-view />
  <template #theme-workbench>
    <!-- 可选主题组件由宿主提供；不必安装 Theme Studio。 -->
  </template>
</AdminShell>
```

- state：布局偏好、解析后的主题明暗、品牌色、Tabs、抽屉状态与必要运行期字段，来自宿主同一事实源。navigation：唯一 NavTree、当前路径/名称、首页、面包屑与 navigate。chrome：品牌信息、用户、版本版权、可选命令和主题色预设，宿主自行提供本地资源。actions：布局/主题 patch、Tabs 关闭与重排、设置保存/复制/回退动作。
- `@nds/shell/layout`、`navigation` 仍可在无 Vue 环境使用；使用 controller 时安装 Vue；使用 Admin UI 时另外安装 TDesign Vue Next、TDesign Icons 和 VueUse。独立真实包消费验收见 M2-03 阶段报告。

## 3. NDS 宿主的可信导航资源

部署 `config.js` 可选增加以下字段。默认不配置任何外部资源，菜单没有「外部系统」分组，也不发起 iframe 或外链请求。此配置是**部署方可信资源注册表**，并非用户授权清单；后续权限服务只选择已注册的 ID。

```js
navigationResources: {
  allowedOrigins: ['https://gis.example.com', 'https://help.example.com'],
  frames: {
    'gis.viewer': {
      label: 'GIS 地图',
      url: 'https://gis.example.com/view',
      icon: 'map',
      menu: true,
      allowScripts: true,
      fallbackLinkId: 'gis.open'
    }
  },
  links: {
    'gis.open': {
      label: '独立打开 GIS',
      url: 'https://gis.example.com/view',
      open: 'new-tab',
      menu: false
    },
    'help.portal': {
      label: '帮助中心',
      url: 'https://help.example.com/',
      open: 'new-tab',
      menu: true
    }
  }
}
```

以上域名为示例，应替换为部署方审核通过的实际地址。资源 ID、标题、图标语义名、来源、URL、sandbox 与 open 类型有明确格式/数量限制；仅允许 HTTPS 和同源 HTTP、不允许凭据、危险协议或未知字段。相对地址按应用 basePath 解析（例如 /portal）；错误的整份可选策略被拒绝，保留原内部路由与默认菜单并记录脱敏提示。menu=true 仅在当前演示宿主中显示菜单；后期由权限 Adapter 数据驱动并进行实际准入过滤。

| 目标 | 实际宿主行为 |
|---|---|
| route | 内部绝对路径，现有 Vue Router 跳转、Tab 与面包屑，保留路由守卫。 |
| iframe | 只接受 resourceId。稳定内部路由 `/_nds/embedded/:resourceId`，保留 basePath、刷新、当前菜单与标签，未知 ID 不创建 iframe 或标签。离开页面或关闭标签即卸载 iframe；再次进入重新挂载。插件不能注册 `/_nds` 命名空间。 |
| external | 只接受 linkId 和与注册表一致的 open。same-tab 或 new-tab，不注册 Vue Router 路由，不生成内部 Tab。新窗口使用 noopener/noreferrer，无 referrer；外部网站之后的自身导航仍由浏览器和目标站点控制，不能保证其后续重定向地址。 |

## 4. iframe 安全及限制

- 仅加载可信注册表中已登记的固定地址。默认 sandbox 无额外权限；配置可显式启用 scripts 或 forms，不授予 same-origin、弹窗、顶层跳转、下载等权限。部分依赖同源存储或校验登录状态的第三方 SPA 因不满足 sandbox 要求无法嵌入，应提供已登记的外部打开方式，不放宽 sandbox 来规避安全限制。
- 宿主在加载 Admin 组件前，将各 iframe 已登记 origin 生成文档生命周期内的附加 CSP frame-src；浏览器约束跨来源重定向，不能削弱服务器已有 CSP。生产建议部署方同时在服务端配置严格 frame-src（以及相应的目标站 frame-ancestors）。不要绕过目标的 X-Frame-Options 或 frame-ancestors。目标若禁止嵌入或需要独立登录，始终显示说明和注册的 fallback（若提供）；跨源 XFO 的 generic load 事件不可靠，不将 load 当作真实业务加载成功。浏览器报告 CSP 违规时显式提示。
- iframe 和外链不拼接 NDS API token、不注入 Authorization 或共享业务存储；浏览器可能按站点自身 cookie/SSO、安全策略处理凭据，本阶段不宣称匿名、免登录或实际统一身份认证已经通过。生产身份、权限/撤回、跨域通信需在 M4 使用真实契约验收；不接受任意 postMessage 数据作可信授权。
- 直接访问已注册 ID 暂属于可信部署资源能力；M4 必须增加与菜单无关的路由/操作授权拒绝和撤回处理。未注册 ID 现在始终安全拒绝。

## 5. 测试入口

根仓运行 `pnpm test:shell:admin:pack`（真实独立 Vue 消费及六布局、菜单、Tabs）、`node --import tsx --test tests/unit/navigation-resources.test.ts tests/unit/shell-boundary.test.ts`、Hybrid 构建后 `pnpm test:shell:navigation`（真实 Chrome 合成受控站点与 iframe/外链行为）。最终完整六布局主题与独立产品图按阶段实测报告确认。
