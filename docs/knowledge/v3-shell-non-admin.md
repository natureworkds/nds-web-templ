# Screen、Blank 与最小 Custom Shell 的独立入口

版本 v1.0 · 2026-12-27 · Monorepo M2-04：不依赖 Admin 的产品壳、可信本地实现与主题域。

## 1. 包与宿主职责

`@nds/shell/screen`、`@nds/shell/screen.css` 是独立大屏组件及结构样式，接收 scale/fluid-hud 模式、更新事件及可选 AI/返回命令，不知道宿主 Router、Pinia 或 Admin。1920×1080 缩放在自身 viewport 内计算；ResizeObserver 随组件挂载/卸载，缺失时降级至窗口 resize 并释放。命令条独立于缩放区域；弹层挂载至 `getScreenPopupRoot()` 返回的局部暗色容器。容器定位于左上角、尺寸为零、允许子弹层溢出，既不会覆盖整个 HUD 的命中区域，也不强制改变 TDesign 原生打开/关闭时的 pointer-events；实际下拉选择和 Escape 关闭后继续点击均已验证。Screen 图表/页面仍由业务拥有。

`@nds/shell/blank`、`@nds/shell/blank.css` 提供无菜单、工具条、Tabs 的基础布局。Shell UI 与主题 owner 相互独立；应用使用 `@nds/theme-runtime/screen` 或独立 `/blank`，不需要 Admin 编译器/Studio。打包产物中 admin/screen/blank 各有显式 JS 与 CSS，只有公共轻量组件导出 helper 则允许共享；禁止 Screen/Blank 共享 Admin 业务模块。

## 2. 独立主题域

- Admin：完整用户 Profile、草稿、官方 Token、可选主题 Studio。
- Screen：固定 dark，独立语义 Token/CSS，基础品牌 #38BDF8；无 Admin profile CSS。
- Blank：基础 TDesign Token，默认 light/#0052D9，使用 `createBlankThemeStyleController`；独立消费者可传只读 mode='dark'，不读 Admin Profile 或主题 Studio。
- Custom：宿主选择一个已有能力（最小例为 blank），用局部 CSS 自定义 Token/样式，不要求继承 Admin 菜单，也不全局覆写 :root。最小 Portal 示例在组件局部定义 accent，不污染全局。

Hybrid 原基线实际 Chrome 在 Admin dark/#E34D59 下进入 404，Blank 仍保留 Admin dark/#E34D59 与 22668 字节动态 CSS。候选改为一个 owner 在切入 Screen/Blank/Custom 时清理 Admin profile CSS，不读取 Admin Profile，退出 Admin 停止 Auto 媒体监听，重新进入时从保存值及当前系统主题恢复。切壳时关闭旧 AI 浮层/主题草稿，与宿主账户/事务生命周期一致；已有个人主题记录不清除或重建。独立 Blank mode 的选择属于宿主决定，不是新权限。

## 3. 路由契约

宿主继续拥有 Router、route meta、路由注册与安全守卫。SDK 原有 `ShellType = 'admin' | 'screen' | 'blank'` 不变；可选 `shellId` 仅用于选择同能力下的可信本地实现，不能给出远程组件 URL、任意 JS 或注册新能力。

```ts
// 宿主本地路由示例 — 已在可信注册表登记 portal 对应 blank 能力
{
  path: '/_nds/custom/portal',
  name: 'local-portal-demo',
  component: () => import('./pages/portal-demo/index.vue'),
  meta: { shell: 'blank', shellId: 'portal', hidden: true }
}
```

NDS host 的纯 `selectShell` 按产品和 meta 验证：

| 产品 | 已支持本地实现 ID |
|---|---|
| Hybrid | admin、screen、blank、portal |
| Admin | admin、blank、portal（screen 内置路由保留返回仪表盘） |
| Screen | screen、blank（admin 已知路由继续转大屏，portal 被拒绝） |

未知能力或实现、能力与 ID 不一致、当前产品不支持的 Custom 都转明确的中立 Blank 错误页，不回退到 Admin。最小 Custom 属宿主可信组件，不建立第四套 SDK 能力或可远程注册的壳。权限接入 M4 会在同一个路由/操作 guard 拒绝无权直接 URL 和授权撤回，当前类型/产品校验不是用户权限。

## 4. 普通 Vue 独立消费示例

```ts
import { createApp } from 'vue';
import TDesign from 'tdesign-vue-next';
import 'tdesign-vue-next/es/style/index.css';
import '@nds/shell/screen.css';
import '@nds/theme-runtime/screen.css';
import { createScreenThemeStyleController } from '@nds/theme-runtime/screen';
const app = createApp(App).use(TDesign).use(router);
const theme = createScreenThemeStyleController();
theme.apply();
app.onUnmount(theme.dispose);
app.mount('#app');
```

App 内使用 `ScreenShell`（来自 `@nds/shell/screen`）并受控绑定 mode，按需提供 command/return 回调；仅 Blank 时换成 `BlankShell`、`@nds/shell/blank.css` 与 `createBlankThemeStyleController`。普通消费者不需要 Admin 包的 JS/CSS、Quasar、UnoCSS 或 Studio。Custom 可以完全自定义自己的局部 Vue 组件及 token，仍使用独立 Blank owner 与可信本地路由表。

## 5. 验收

根仓实际 Hybrid build 后执行 `pnpm test:shell:domains`（真实同源路由转移、插件加载/卸载、草稿/Auto listener 和局部 token），`pnpm test:shell:non-admin:pack`（真实 Shell/Runtime/Core tarball、三个独立普通 Vue 入口、图与 /portal 刷新），以及独立 Screen 产品 graph 和 domain 测试。具体通过证据及部署限制写入 M2-04 阶段报告。


## 受管能力开关（M4-03）

Screen 的可选 `modeSwitchEnabled` 明确缺省为 true，使独立消费者原有模式切换入口保持可用；显式 false 隐藏并拒绝模式切换。Admin 的 setting 能力与 Screen/Blank 路由授权均由宿主提供，不在 Shell 中依赖 IAM 或权限 Store。AI 及返回命令仅在宿主明确传入时显示。普通独立入口与受管 Screen 产品分别验收。
