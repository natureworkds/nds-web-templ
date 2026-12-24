# NDS 3.0 中后台 Starter 对齐复核与实现

版本：v1.1，2026-12-24（复核修正：全局深色侧栏联动，删除顶栏重复折叠按钮）；基于 `feat/v3-rebuild@41c4d156ad9b58e2c9def6c01039b5c8e825ba94`。参考官方 [TDesign Vue Next Starter 0.14.0](https://github.com/Tencent/tdesign-vue-next-starter/tree/22589d1b8726586e09f911ea8fa778cbc54b7aba) 与 [在线演示](https://tdesign.tencent.com/starter/vue-next)，沿用[已定实施方案 v1.3](./v3-tdesign-starter-restoration-plan.md) 的单态 NDS 架构、六布局和本期 A 边界。不维护双套 UI，不将 Starter 的 Axios、Mock、登录和权限代码移入 NDS。

## 一、设计对照

| 位置 | 41c4d156 基线差异 | 本轮实现 |
| --- | --- | --- |
| 默认配置 | 默认开启标签页、面包屑、分割菜单；缺少 sideMode、menuAutoCollapsed、isFooterAside | 与官方 style.ts 的 14 项参数一致，默认关闭上述三项；各字段可配置、复制、恢复和持久化；页脚全宽为 NDS 扩展实现 |
| 主题色 | 原样保留输入 HEX，固定下标，明暗切换不遵循 Starter 调色映射 | 按 tvision-color 的 primary 索引和 Starter 的暗色第六阶、半透明第一阶、7/8/9 hover/brand/active 计算，单 style 节点和 rAF 即时/合并语义保留 |
| 页面配置 | 原生系统取色器、色块和布局图质量较低；固定/折叠等参数缺 UI | 408px 抽屉、官方三态图标和 8 色预设、TDesign 原生取色面板、HEX 输入、官方 3 套/扩展 3 套布局及 14 项配置，复制和重置 |
| 导航 | 侧栏主题随全局，顶部搜索仅输入，无实际定位；标签只支持点击与关闭 | 侧栏独立色域（双列窄轨同一色域）、菜单互斥展开、官方 logo 和折叠操作，实际路由搜索；标签拖拽、右键关闭当前/左侧/右侧/其他、保留最后 fullPath 并尊重导航守卫 |
| 响应式 | 窄屏不自动收起侧栏 | 992px 以下运行期自动收起、临时展开不破坏桌面偏好 |
| 仪表盘 | 默认首卡被标签与面包屑下移、卡片和图表比例差异明显、统计周期切换非官方控件 | 56px 顶栏、232px 侧栏、24px 内容边距、16px 卡片间距，首卡 160px；日期范围选择器、响应式图表行、双排行和出入库整卡布局；统一非衬线字体后备 |
| 图表配色 | 品牌色与固定第二序列同色（绿色主题） | 使用校正后品牌色及确定性的相距足够远的色板；不调用官方随机色板以避免刷新重绘色彩漂移 |

官方源码参考：`src/config/style.ts`、`src/store/modules/setting.ts`、`src/utils/color.ts`、`src/layouts/setting.vue`、`src/layouts/components/SideNav.vue`、`src/layouts/components/LayoutContent.vue` 和 `src/pages/dashboard/base/components/`。Logo 与主题模式 SVG 来自同一 MIT 版本（许可随 `src/assets/imgs/starter-assets-LICENSE.txt` 保留）；静态图标中的 CSS 色变量转换为可独立加载的色值，无外部 CDN 依赖。保留 NDS 的工作台、动态插件菜单、最右侧 32×32 大屏和 AI 入口、配置按应用/部署路径/账号隔离，以及原始请求包/依赖锁。示例销售、入出库和通知仍是合成演示，不代表真实业务接入；没有引入新的权限系统或 Starter 的后端。

## 二、运行和验证

在根目录执行 `pnpm install --frozen-lockfile`、`pnpm typecheck:sdk`、`pnpm typecheck`、`pnpm test:unit`、`pnpm build`、`pnpm build:plugin`、`pnpm test:theme:stability`、`pnpm check:governance`。主题专项包括两个桌面视口、全局参数真实操作、日期范围 CSV、六布局菜单/动态详情/插件装卸、20 次完整主题往返、单 style 节点、账号隔离及大屏 AI 弹层暗色检查。Linux 如没有 Chrome 通道，可显式设置 `NDS_TEST_EXECUTABLE` 为已安装 Chromium 二进制；不改变其他平台默认 Chrome 通道。

发布前仍需 macOS/Windows 独立验证、最终 C 服务端偏好同步和真实业务/权限联调。本轮不推送、不发布。外部在线演示在云端浏览器连接失败，比较基于锁定官方 GitHub 源码及仓库之前记录的官方 DOM 尺寸；不声称当前线上页面像素级相同。

## 三、本轮云端候选验收（2026-12-24）

实际 Linux x64，Node 22.22.2、pnpm 10.29.2、Chromium 158.0.8127.0。官方在线演示未能直接加载；官方源码固定版本已取得。远端 HEAD 再核对仍为 41c4d156，AE rc.1 归档 SHA-256 不变（749340345183c628eaae487d152138157f81645819248641a555e92408c54fbe）。未修改依赖、冻结包、生成 API 或插件/AI 核心。

| 项目 | 实测 |
| --- | --- |
| 冻结锁安装、SDK 类型、全仓类型、治理 | 通过；治理仅保留既有 PluginHost 和大型主题回归拆分提示 |
| 单元测试 | 21/21；本环境 tsx CLI 的 IPC 套接字被拒绝，采用等价 `node --import tsx --test tests/unit/*.test.ts`，未改工具链或测试内容规避失败 |
| SPA、远程插件双构建 | 通过；Vite 已有大分块和未来配置加载方式提示，未修改性能预算 |
| M1–M4 | 通过，均零 pageErrors；AE 受管夹具、插件三模式、六布局与 1080p/4K 大屏弹层、AI 安全链均保持 |
| 主题专项 | 两个视口 1440×1080 与 1920×1080；独立侧栏主题、颜色面板操作、开关、窄屏恢复、标签右键、搜索、日期选择和 31 行 CSV、配置刷新、6 布局、20 轮切换全通过；最终 style=1、监听器=0、图表=0、ResizeObserver=0、pageErrors=[] |
| M5 20 / 100 轮 | 通过。10 轮暖场；堆净增 +0.23 / +0.49 MiB，残留 style link=0、远程 action 无残留、零 pageErrors |
| 仓库外 /portal 应用 | 独立生成、联网首装、缓存冻结安装、类型、SPA、插件构建通过；Chromium 直接进入 /portal/dashboard/base，侧栏主题与品牌色刷新恢复，零 pageErrors |

前置反例保留：初次误将远端分支记为 v3-rebuild（实际为 feat/v3-rebuild），本地未安装 Chrome 和 Playwright 下载返回 403，改用隔离的实际 Chromium npm 发行二进制；初版几何测试定位 1440 图表行偏高以及容器尺寸在视口增大后的行高缓存，改为父容器宽度驱动 grid 行高；初版菜单配置回归发现抽屉关闭后外层 DOM 仍存在、Quasar hidden 样式覆盖响应式搜索，分别校验真实 open 状态与使用局部 CSS 媒体查询，最终专项通过。首轮无锁生成应用离线缺 registry metadata，联网安装后重新生成并冻结离线安装通过。

云端静态预览已打开，默认仅演示数据；本地生产测试通过历史路由刷新，真实部署仍需 Nginx / Web Server 提供 SPA history fallback。尚未在用户 Mac、Windows 和托管 CI 验收，正式模板发布不能直接等同于本候选云端通过。

## 四、用户复核反馈修正（2026-12-24，v1.1）

官方固定版本的 Header.vue 没有伸缩入口，SideNav.vue 仅在 operations 插槽底部提供一个。删除 NDS 顶栏重复按钮及其透传参数，保留侧栏底部和窄屏自动收起。

全局深色或跟随系统解析为深色时，侧栏和双列窄轨均渲染深色；全局浅色时仍支持独立浅/深侧栏。保留存储的 sideMode 偏好，切回全局浅色后恢复；配置抽屉在全局深色时显示实际深色并锁定侧栏选项，避免显示值与实际行为冲突。官方源码本身将 mode 与 sideMode 分开，联动规则是本次用户确认的 NDS 行为，未改 14 项持久化字段和默认值。

复验命令：仓库根目录 pnpm build && pnpm test:theme:stability；新增用例覆盖六布局、全局浅/深、侧栏及窄轨真实背景色、系统主题变化、刷新、独立偏好和单折叠入口。

**v1.1 实测：** Linux x64 / Node 22.22.2 / pnpm 10.29.2 / Chromium 158.0.8127.0。冻结安装、SDK/宿主类型、21 项单测、治理、SPA/插件双构建、六布局真实浅深切换及折叠按钮计数、跟随系统、独立侧栏恢复、刷新、原主题专项六布局导航及 20 轮主题往返均通过。最终 1 个主题 style、0 个活动图表、0 个观察器、0 个系统主题监听、0 个页面错误。保留原始 14 项配置及 AE rc.1 包。只对本次修改重跑上述门禁，未重新执行 M1–M5 全套或原生平台测试。
