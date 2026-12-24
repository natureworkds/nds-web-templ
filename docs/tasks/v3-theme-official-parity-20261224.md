# 官方主题生成器对照整改与验证
版本 v2.0 · 2026-12-24

## 目标

以 feat/v3-rebuild 远端 2fb9b0f2 为基线，按 [官方完整功能复核](../knowledge/v3-theme-generator-official-audit-20261224.md) 实施；目标是 Admin 具备官方 Web 主题编辑能力，而不是复制演示业务页面。NDS 的 Screen 仍固定暗色、保留已有插件与 AI 生命周期，不接入正式权限或真实后端。

## 源码变更

- admin-profile / admin-overrides：v2 严格结构化配置与 v1 迁移，禁止导入 CSS、URL、任意 Token 名称；旧字体族/偏移/圆角/阴影/密度字段保留兼容。
- admin-compiler / official：官方两套预设的明暗根数据（243/243、237/241），完整品牌十阶与功能色十阶、中性色十四阶及语义引用关系；从实际颜色映射得到索引，不使用硬编码错误的灰色/品牌显示。字号、圆角、阴影、尺寸使用官方数据。
- admin-css：双 CSS 导出，官方原规则按序保留；实际运行选择器仅限 Admin，排除编辑器控制区，示例专有规则不套入 NDS；树动画单独命名。见 [腾讯云规则清单](../verification/v3-theme-official-parity-20261224/tencent-cloud-rule-review.csv)。
- AdminShell / ThemeDock / ThemeStudio / studio：五图标纵向面板、官方推荐卡、可拖动工具条、页面配置/导出/恢复、独立保存与撤销、品牌与功能色全量编辑、字号分组及独立字号、行高及文字色透明度、圆角、阴影层及尺寸 Token。数字控件和调色面板复用现有 TDesign，图示使用上游 MIT 素材。
- layout / color / admin-state：维持主题单写入、现有用户存储和切换行为，离开 Admin 或缩至 960 以下取消草稿；大屏不需要生成 Admin 覆盖。旧快速换色入口使用同一底层配置，不再保留旧品牌的单阶覆盖。
- 测试：独立实际下载的两份官方 CSS 作计算值 oracle；官方算法与各类参数单元回归，实际生产入口浏览器行为及三产品矩阵。

## 使用

在仓库根目录用 Node 22.22.2、pnpm 10.29.2 执行 pnpm install --frozen-lockfile，然后 pnpm dev。Admin 底部点击官方推荐颜色卡或主参数调节；编辑即时预览，保存才写入当前用户。官方 CSS 用于独立 TDesign Web 项目；NDS CSS 用于只覆盖 Admin 的场景；JSON 用于继续编辑及可移植配置。CSS 不可作为未审查的任意输入导入。Screen 不出现入口。

## 验收状态

在云端 Linux x64，Node 22.22.2、pnpm 10.29.2、Chromium 158.0.8127.0 完成本轮门禁。实际结果：

| 门禁 | 结果 |
| --- | --- |
| 固定依赖安装、SDK/宿主类型 | 通过 |
| 单测 | 31/31（云端使用 node --import tsx --test，保留 CLI IPC 权限失败） |
| 治理单测 / 硬门禁 | 10/10 / 通过；3项行数提示，未放宽规则 |
| Hybrid SPA / 远程 plugin 构建 | 通过 |
| 官方根Token计算值 | 独立实际下载CSS：默认浅243/243，默认深243/243，腾讯云浅237/237，腾讯云深241/241；四态964项零差异 |
| 主题主参数浏览器 | 15官方色、品牌/灰/功能色改阶恢复、灰关联/解除及独立基色、字号阶梯/Token、行高、RGBA、阴影层、16+39尺寸、拖动/确认复位、导出及存储；20次编辑撤销，243个Screen Token前后完全一致，0 pageErrors |
| 腾讯云额外规则 | 226条非根样式规则+3个关键帧（229条）；官方导出CSSOM声明逐项等同原下载；运行时214条样式规则（2个根规则+211组件+1动画绑定），另外3帧采用独立名称；15个Starter示例类在NDS源码不存在，仅保留通用导出 |
| 六布局与稳定性 | 1440/1920、深色侧栏、唯一折叠、系统主题、用户切换rAF、实际CSV导出、20次完整往返；最终1样式节点、0页面错误、0图表/观察器/系统主题监听残留 |
| M1–M4 | 全部通过，0 pageErrors；真实权限/真实RuoYi未接入 |
| M5 | 10轮预热后20轮+0.21MiB（16.89→17.10），100轮+0.54MiB（16.85→17.39），均零残余插件样式链接/远程动作句柄、0 pageErrors |
| Admin/Screen独立产物 | 均构建并运行通过；Screen无ThemeDock/ThemeStudio资源，Admin首屏不加载编辑器、点击才加载；无页面错误 |
| 生成应用 | 含空格新目录，独立生成screen /portal、独立固定锁安装、类型及SPA构建、深链刷新、配置请求、Admin样式空、无编辑器资产/页面错误 |

[整改后50项对照表](../verification/v3-theme-official-parity-20261224/implementation-checklist.csv) 在工程范围内49项完成，F50（移动端、小程序、UniApp与外部iframe）不适用；[浏览器逐项实测](../verification/v3-theme-official-parity-20261224/studio-browser.json)、[产品矩阵](../verification/v3-theme-official-parity-20261224/product-matrix.json)、[生成应用](../verification/v3-theme-official-parity-20261224/generated-screen.json) 及五类面板截图、原始失败/独立诊断和复验日志均保留。四态对照测试比较官方已定义Token（腾讯云缺少的六/二项属于基础库fallback，不计作官方声明）；所有15色×2策略×2模式与3自定义颜色的完整数组在纯测试核对，浏览器实际覆盖上述功能，不宣称所有控件的所有组合或所有上游组件业务视觉逐一截图。UI照顾NDS显式保存/取消/撤销、范围和稳定控制Token，与官方演示挂件不是逐像素克隆；官方已登记的错误映射和解除关联/恢复故障不予复刻。无第二套Vue/TDesign，不引入全局挂件；AE vendor归档SHA256仍为 749340345183c628eaae487d152138157f81645819248641a555e92408c54fbe，根锁文件不变。生成应用独立锁 SHA256 2d8ce14edc58ffd92f0e0d5a87a48cd177cda4b8496af6c2d340c2c37ef6fba1。

原生macOS/Windows、最新远端 CI、真实RuoYi权限及外部iframe未执行或不在本次范围。旧候选的托管CI或平台验收不替代本轮。已将完整主题浏览器回归加入现有Quality流程，待本轮代码获授权推送后运行。
