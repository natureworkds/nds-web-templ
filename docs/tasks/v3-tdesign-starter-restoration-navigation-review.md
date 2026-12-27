# NDS 3.0 六布局导航整改复验

> 2026-12-27 迁移注：原顶栏组件已进入 Shell 包；下文原审查行号与结论属于当时基线，现行链接指向新位置。

## 2026-12-23 整改复测

**六布局本地功能验收通过。** 以下原始问题与数据保留供追溯。当前验证基于从 Git 暂存区导出的独立副本，排除了工作区其他未交付改动。远端 CI、Windows 与官方视觉人工签收仍待验证。

- [菜单匹配](../../src/layouts/admin/use-menu-slicer.ts)优先使用路由名，详情 42 和 73 均可激活工作台详情，浏览器刷新、后退和前进保留原 ID。
- [导航外壳](../../src/layouts/admin/AdminShell.vue)在隐藏顶栏时让 top、mix、mix-vertical 使用侧栏，保留原布局与分割偏好。其他三种布局继续使用原有侧栏或窄轨。
- [存储键](../../src/theme/storage.ts)单独转义 /__root__/，保留根应用和普通子路径既有键。原来共用同一键的偏好无法区分来源，未向该特殊子路径复制旧值。
- [浏览器回归](../../tests/admin-navigation.mjs)覆盖六种布局、两种顶栏状态、两插件菜单和调度插件卸载回退、重装后重新进入。干净副本使用 Node 22.22.2、pnpm 10.29.2 和 Chrome，按[计划](./v3-tdesign-starter-restoration-plan.md#L101)在仓库根目录先执行 `pnpm install --frozen-lockfile`，再执行类型检查、单测、双构建、浏览器及治理检查。单测 20/20，治理测试 10/10，M1–M4 及主题 20 轮通过。M5 装卸 20 和 100 轮堆净增分别为 0.12 和 0.49 MiB。

## 整改前结论

**暂缓本期整体验收。** 本地默认配置下六种布局的主导航均可通过，上轮顶部菜单阻断已修复。动态详情页激活错误仍违反[实施计划 Step 2](./v3-tdesign-starter-restoration-plan.md#L99)，且远端当前分支没有本轮工作区的整改内容。沿用单套 NDS 界面和本地主题 A，服务端 C 不在本期范围内。对照[上轮复核](./v3-tdesign-starter-restoration-recheck.md)。

## 版本与验收阻断

1. **交付阻断。** git pull --ff-only 返回 Already up to date.，复测后 git ls-remote origin refs/heads/feat/v3-rebuild 与 git rev-parse HEAD 均为 88788b01f680607cc7ee14dbe6452a765a1bbf1f。git diff --name-only 为 34 项，暂存区为空，git ls-files --others --exclude-standard src tests 为 14 项，含 AdminHeader.vue、AdminSider.vue 和 theme-stability.e2e.mjs。以下结果只适用于本地工作区。若另有交付分支，需按实际 SHA 干净检出复跑。
2. **P1 · 六种布局的参数路由均会高亮错误。** 打开 /workspace/detail/73，正文显示 ID 73，菜单却激活仪表盘。分栏布局连侧栏都切到了仪表盘组。[路由](../../src/router/modules/base.ts#L48)允许任意 id，[菜单构建](../../src/layouts/admin/AdminShell.vue#L149)将参数固定为 42，[切片器](../../src/layouts/admin/use-menu-slicer.ts#L26)按路径匹配失败后回退到第一组。建议以 route.name 或 matched 记录关联菜单键，42 只作默认点击目标。对 42 和 73 分别直达、刷新、前进后退，断言工作台组与详情项激活，且不改写 ID。
3. **P1 · 隐藏顶栏后 3 种布局失去跨组菜单。** 从仪表盘用设置抽屉关闭「显示顶栏」并刷新，结果见下表。六种布局均可通过悬浮按钮恢复设置，已满足[恢复入口要求](./v3-tdesign-starter-restoration-plan.md#L78)。风险在于用户必须先改配置才能恢复跨组导航。[外壳](../../src/layouts/admin/AdminShell.vue#L11)移除了顶栏，[切片逻辑](../../src/layouts/admin/use-menu-slicer.ts#L52)仍按原布局分组。若允许自由隐藏，建议 top 提供折叠菜单入口，mix 和 mix-vertical 临时显示完整侧栏，恢复时保留原 splitMenu 偏好。若要严格维持布局形态，可禁用冲突组合并在读取已有配置时校正。补测从隐藏状态切换布局。

## Chrome 独立复测

本机 SPA 生产构建，1440×1080。通过设置抽屉逐项选布局并刷新，实际点击插件工作台、详情 42、地图 A、调度 B、概览仪表盘。逐步核对 URL、页面标识和激活类，调度 B 另做刷新验证。顶部子菜单悬停展开，混合水平主路径采用顶部菜单。装卸时用宿主 API 卸载当前调度插件，检查返回仪表盘、旧菜单项数为 0，再安装并点击进入调度页。

| 布局 | 默认点击 | 调度刷新与装卸 | 详情 73 激活 | 关闭顶栏后在仪表盘刷新 |
| --- | --- | --- | --- | --- |
| 左侧 side | 5/5 | 通过 | 错选仪表盘 | 完整侧栏 |
| 顶部 top | 5/5 | 通过 | 错选仪表盘 | 无菜单 |
| 经典混合 mix | 5/5 | 通过 | 错选仪表盘 | 只有概览仪表盘 |
| 双列 dual-column | 5/5 | 通过 | 错选仪表盘 | 三组窄轨保留 |
| 混合垂直 mix-vertical | 5/5 | 通过 | 错选仪表盘 | 只有概览仪表盘 |
| 混合水平 mix-horizontal | 5/5 | 通过 | 错选仪表盘 | 三组窄轨保留 |

[顶部菜单](../../packages/shell/src/admin/AdminHeader.vue)已渲染子项。[仓库专项测试](../../tests/theme-stability.e2e.mjs#L214)已覆盖六布局工作台、地图与首页跳转，建议纳入上述独立复测中的第二插件、激活类、非 42 参数、隐藏顶栏与装卸场景。

## 其他整改与门禁

- [Bob 刷新恢复](../../tests/theme-stability.e2e.mjs#L309)通过，刷新后仍为 operator-bob 和 #ED7B2F。[存储键](../../src/theme/storage.ts#L55)已区分 / 和 /root/。直接调用 buildThemeStorageKey('app','u',path) 实测 / 和 /__root__/ 仍同为 nds:theme:app:__root__:u。若允许该子路径，建议对根和非根分别加类型前缀。
- [排行](../../src/pages/dashboard/base/components/RankList.vue#L89)已切换「较上季」，季度数量仍由周数据乘 2.8 或 2.6 得出，仅作演示。[几何断言](../../tests/theme-stability.e2e.mjs#L94)两档仍统一使用 340–390。两档本地检查通过，未重新对照官方页面进行视觉签收。
- Node 22.22.2、pnpm 10.29.2。typecheck:sdk、typecheck、build、build:plugin、check:governance、M1–M4 E2E、test:theme:stability 均退出 0。node --import tsx --test tests/unit/*.test.ts 通过 21/21。主题往返 20 轮结束时样式节点 1，图表、观察器、系统主题监听均 0。M5 20 轮与 100 轮均通过，堆净增分别为 0.18 和 0.49 MiB。当前整改对应的远端 CI、Windows 结果未验证。

**签收建议。** 可关闭原顶部菜单不可达问题。修复参数高亮，处理隐藏顶栏组合并补回归后，在可追溯的同一提交上复跑[计划门禁](./v3-tdesign-starter-restoration-plan.md#L101)，附两档视觉签收记录，再确认本期通过。
