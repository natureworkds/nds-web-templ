# 顶部菜单图标对照整改

版本 1.0 · 2026-12-25

## 对照与原因

- 本工程基线：`feat/v3-rebuild@4553ee71d8148e58b64872e7d3adf93ec4d45ea6`。
- 官方参考：TDesign Vue Next Starter 0.14.0，[Header.vue](https://github.com/Tencent/tdesign-vue-next-starter/blob/22589d1b8726586e09f911ea8fa778cbc54b7aba/src/layouts/components/Header.vue)、[MenuContent.vue](https://github.com/Tencent/tdesign-vue-next-starter/blob/22589d1b8726586e09f911ea8fa778cbc54b7aba/src/layouts/components/MenuContent.vue)。官方在顶栏与侧栏复用菜单渲染，两种菜单项均使用公开 `#icon` 插槽，按路由 icon 元数据渲染；未指定的下级项保持无图标。
- 本工程动态菜单由宿主路由与热插拔插件实时派生；原 `AdminSider` 实现了三类分组图标，`AdminHeader` 的 `t-submenu` 与 `t-menu-item` 均缺少图标插槽。基线生产构建在真实 Dark/Top/地图业务域页面测得三个一级菜单都只有 `t-fake-arrow` SVG（16×16），没有分组图标。不是 CSS 把分组图标隐藏，也不是深色主题算法错误。

## 实现

- 新增 `AdminMenuIcon.vue`，统一仪表盘 DashboardIcon、工作台 AppIcon、业务插件 ExtensionIcon 的渲染；沿用现有侧栏映射与字号结构保护 Token（16–20px）。顶部与侧栏均使用 TDesign 公开插槽，前景、间距、选中/悬停仍由 TDesign 和现有主题规则决定。
- Top 与混合水平使用带弹层的一级子菜单；经典混合、混合垂直开启菜单分割时使用一级可点击菜单，两个渲染分支皆覆盖。关闭分割、隐藏顶栏、纯左侧以及双列窄轨仍按现有注册表与切片器决定显示；不改变路由、插件生命周期、下级文字菜单、窄轨语义、布局配置、请求库、权限或 Screen 独立主题。
- AR-03 职责审查：同一菜单在顶栏分组、顶栏独立项、侧栏分组和侧栏独立项需要一致图标；抽取共享展示组件，纯菜单切片器继续与 UI 库解耦，不复制官方路由权限实现，不覆盖组件内部 CSS。
- 扩充 `tests/e2e/admin-brand-geometry.mjs`：明确开启菜单分割，覆盖四种含顶栏的布局、两款预设、明暗与普通/自定义/极端字号；检查图标的存在、语义、唯一性、真实 SVG 尺寸和可见性，不把下拉箭头误认作图标。既有六布局真实路由、动态插件、隐藏顶栏和隔离回归保留。

## 复验方式

在仓库根目录以 Node 22.22.2、pnpm 10.29.2 依次执行 `pnpm install --frozen-lockfile`、`pnpm build`、`pnpm typecheck`、`pnpm check:governance` 和 `pnpm test:theme:stability`。默认采用本机 Chrome；可设置 NDS_TEST_EXECUTABLE 选择已安装 Chromium 可执行文件。

## 本轮实际结果

云端 Linux x64、Chrome for Testing Headless Shell 156.0.8078.4：冻结安装、生产 SPA 构建、宿主类型检查、治理硬门禁、修改文件格式检查通过；`pnpm test:unit` 因云端 IPC 权限（listen EPERM）未能启动，改用 `node --import tsx --test tests/unit/*.test.ts` 执行同一测试集合 31/31 通过、0 跳过，不改项目脚本。

- 同一 1920×900 深色顶部地图业务页：修复前真实分组图标 0/3；修复后 3/3，各16×16px，颜色继承主题，原下拉箭头均保留。
- 80 组品牌/导航几何测试全部通过；其中 50 组含顶栏，150 个顶部真实分组 SVG 均通过名称、尺寸、唯一性及可见性检查。六布局导航、动态路由与插件装卸以及隐藏顶栏恢复全部通过。
- 主题稳定性 20 轮往返通过，最终样式节点1、媒体监听0、图表0、观察者0、页面错误0。大屏独立暗色抽屉与跨壳状态回归通过。

[真实浏览器计算结果与执行记录](../verification/v3-top-menu-icons-20261225.json)。本轮没有实测 Mac/Windows 原生浏览器或新提交远端 CI，没有接入真实权限；待用户确认是否推送。
