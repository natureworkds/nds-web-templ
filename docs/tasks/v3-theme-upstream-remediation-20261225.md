# 官方主题同步整改 · 审阅记录

版本 v1.0 · 2026-12-25 · 基于远端 feat/v3-rebuild@815be02b20df516a6d3704849c32f13c7373bb31。

## 审阅结论和范围

本次不替换 NDS Shell、路由、插件宿主及已有导航布局，也不把官方 Web Component 加载到业务应用。官方生成器用作开发期独立真实参照，组件库与色板仍为唯一运行时实现。保持中后台、独立大屏及混合产品三形态。
详见[上游升级与产品域契约](../knowledge/v3-theme-upstream-upgrade.md)。不推送、不触发托管 CI、本机 Windows/macOS 尚未复验；真实后端权限不在本轮。

## 核心修改清单

| 路径 | 作用 |
| --- | --- |
| package.json / pnpm-lock.yaml | 官方生成器 1.3.0 精确开发依赖；组件库 1.21.1 与 tvision-color 1.6.0 版本锁；新增候选提取和实际发行包门禁，纳入本地主题测试入口。 |
| src/theme/official/upstream-lock.json / SOURCE.md | 三依赖身份、生成器 JS、组件 CSS、8 份源文件 SHA-256；升级指引与已采纳的上游来源。 |
| scripts/theme-upstream.mjs | 独立浏览器挂载实际官方发行包，提取两预设明暗原始数据、组件规则、新增/删除/值和引用差异、官方源码映射候选以及大屏覆盖 Token 检查；默认失败关闭，候选模式只写 test-results。 |
| src/theme/admin-profile.ts / admin-compiler.ts / admin-typography.ts | 新/reset 默认保留输入；字号仅改字号；显式行高计算冻结到结构化覆盖，校验完整性；旧 profile 原策略保留，旧动态值首次编辑冻结。保留遗留 fontDelta 对非面板 Token 的作用。 |
| src/theme/storage.ts | 旧平铺记录非默认品牌保留原推荐策略；新记录有 policy 标记；只读加载不回写；继续使用原子、账号/应用/base 隔离存储。 |
| src/theme/admin-token-registry.ts / studio/use-studio.ts / GradePalette.vue / SizePanel.vue | 当前 CSS Token、引用链、最终值和编辑目标使用同一解析器，不照抄官方错误的静态索引。 |
| src/layouts/admin/studio/FontPanel.vue | 真实字号阶梯/单项编辑与行高操作解耦，复用纯操作函数。 |
| src/theme/screen.less | 新增 9 个独立大屏语义变量，在 screen 容器域内映射原有 8 个 TDesign 覆盖和面板背景/边框；未覆盖变量沿用官方暗色。 |
| tests/e2e/theme-upstream-widget.mjs / theme-upstream-actions.mjs / theme-upstream-tencent.mjs | 隔离真实发布包执行操作，比较两态计算 Token、导出、基础按钮样式，核实腾讯云静态尺寸错位的真实效果。 |
| tests/theme-studio.e2e.mjs / theme-studio-actions.mjs / tests/unit/admin-theme.test.ts / theme-stability.e2e.mjs | 既有产品/保存/撤销/账号隔离保留；新增独立大屏变量直接覆盖、字号行高操作顺序、旧策略迁移及准确默认主色期望。 |
| docs/knowledge、docs/memory、docs/tasks | 记录版本组合、受控升级、明确例外与实际失败证据；没有清除历史记录。 |

## 实测差异和处理

1. 官方 1.3.0 默认保留输入；风信子蓝 #0894FA 不再默认变为推荐色 #0F95FB。显式推荐仍按官方色板。
2. 大号字号 body-medium 15px 时默认行高仍 22px，而不是原 NDS 隐式 23px。显式倍数后再改字号保持用户最后设置的行高，避免被主题切换/刷新重放公式改变。这与官方在部分明暗切换序列重新计算的行为有意不同。
3. 官方部分品牌交互重新生成未关联灰，取消关联时亦可能残留关联灰；NDS 保留独立灰。仅允许明确灰阶及引用差异，不把它们算作遗漏 Token。
4. 腾讯云九项尺寸映射在官方静态面板和 CSS 中不一致。NDS 实际编辑 LR-xs 时将 size-3 5→17px，LR/TB-xs 都变 17px，margin-xs 仍 3px；官方同名面板操作改 size-2 3→17px，真实 LR/TB-xs 仍 5px，margin-xs 误变 17px。实测两态九项真实语义值一致，NDS 编辑目标正确。
5. 官方挂件 1.3.0 纯 HTML 探针首轮报 process is not defined；仅在隔离测试环境补 production env，无修改官方包。官方尺寸文本框填充可异常钳制至 100px，验收改为真实滑轨拖动至目标并先检查官方实际值，不放宽比较。阴影层弹窗遮挡跨面板操作，尺寸单独新建挂件和主题上下文进行配对。
6. 官方主题数据与扩展布局独立：顶部、左侧、经典混合、双列、混合垂直、混合水平保留原有行为。布局回归比较实际 CSS 计算值、层级缩进、选中/展开填色、品牌图标、跨 Shell 状态及插件卸载，而非单看截图。

## 验收

### 已通过的真实检查

执行环境 Linux x64、Node 22.22.2、pnpm 10.29.2、Chrome for Testing Headless Shell 156.0.8078.4。官方对照来自确切 npm 1.3.0 发布包，非假定线上演示站当前部署的 bundle。

- pnpm theme:upstream --source <官方源码>/packages/theme-generator/src：实际挂件独立提取并比较默认浅/深各 243、腾讯云浅 237/深 241，共 964 根 Token；零增删改、零额外组件 CSS 漂移、零来源指纹漂移、8 个大屏映射目标均存在。新增/删除 sentinel 反例会被检测。
- pnpm test:theme:studio（实际候选生产构建）：0 退出码。真实官方八个操作 × 明暗模式共 16 次 × 243 项；另有默认尺寸操作两态 486 项。所有未登记差异为零。独立灰被官方重算导致浅色 31/深色 33 项语义差异，显式行高后改字号再切暗另有 32 项高度/复合字体值差异；两者均由明确测试保证 NDS 保留用户设置。重新显式设置固定行高后额外 32 项差异消失。官方与 NDS 下载的 CSS 在干净文档分别复核 4 × 243 项，均与各自实时计算值一致。代表性按钮七项实际样式一致；腾讯云九项两态语义与预设值一致，误映射操作的实际结果见上文。旧基线 226 条组件规则 + 3 帧动画通过；NDS 独立作用域 214 条样式规则。
- 主题工作室全部既有操作（15 个品牌色、各色阶、字体、行高、圆角、阴影、16 尺寸与 39 语义关系）及五种底部状态、保存/撤销、JSON 迁移、用户隔离、CSS、20 轮操作通过；Screen 243 Token 完整不变。单独设置大屏 --nds-screen-accent:#ff00ff，大屏品牌变为 #ff00ff，根域仍 #4582e6，恢复后再次核对全部 243 Token。零页面错误。
- pnpm build、两种独立产品构建 + pnpm test:theme:products：通过。Screen 无 ThemeStudio/ThemeDock 产物且无加载请求；Admin 有独立懒加载产物，拒绝 screen 深链；Hybrid 可跨 Shell。三种产品均不打包官方挂件。独立产品浏览器零错误。
- node --import tsx --test tests/unit/*.test.ts：36/36；最后新增 v1 16px/25px、v2 16px/24px、旧额外字号及保存后 size-only 反例的同一单测文件复跑 6/6。pnpm typecheck、pnpm typecheck:sdk、pnpm check:governance、pnpm test:governance（10/10）通过；仅保留仓库已有拆分提示。本轮新增行为测试已拆为三个独立模块。
- 六布局：第一次整改候选 pnpm test:theme:stability 完整通过，80 组品牌与导航图标几何、两主题两态菜单、三四级导航、6 布局切换、20 轮往返、零页面错误。最后候选第一次复跑在 mix-vertical 隐藏顶栏由 workbench 切 dispatch 时，目标页面标记已经可见，但立即读取的 pathname 仍为 /workspace/workbench，原断言严格不等并退出 1。保留失败日志；改为等待实际 pathname 达到原目标，再核对页面标记与菜单激活，不增加重试点击、不放宽路径要求。独立同布局隐藏顶栏 12 轮 × 3 个入口共 36/36 到达精确 URL 且正确激活，零页面错误，未复现首次瞬态，因此不宣称产品根因已经确证。维护中断前的复跑未留下最终退出码，故从头串行重跑；最终退出码 0，六个导航布局、80 组品牌/导航几何、20 轮往返、2 档视口、RAF 竞态、CSV、大屏 AI 抽屉全部通过。最终仅 1 个主题样式节点，自动媒体监听/活跃图表/观察器均为 0，页面错误 0。M3 最终候选实际通过，六布局、1080p/4K × scale/fluid-hud 四组下拉与弹窗、跨 Shell 状态及激活插件卸载回首页均通过，零页面错误。
- 最终候选继续在相同云端 Linux/Chromium 环境串行执行 `pnpm build:plugin`、M1、M2、M4、M5（20轮），全部退出码0；M3 已单独通过。M5 暖场 10 轮，堆 16.81→16.95 MiB，增量 0.14 MiB；插件、样式链接、远程动作残留均为零，M1–M5 页面错误均为零。未运行100轮 release 压测、生成工程独立验收或 Windows/macOS 托管矩阵，不将此轮结果冒充正式发布验收。

结论：本次整改范围内的真实官方基线、操作对照、产品域隔离、六布局及本地 M1–M5 门禁全部通过；仅保留上文明确的版本化例外。等待用户审阅。远端仍为 815be02b，未推送本候选，未触发远端 CI。
