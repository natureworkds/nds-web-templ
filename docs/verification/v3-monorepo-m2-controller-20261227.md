# Monorepo M2-02：独立布局控制器与单一设置事实源

2026-12-27 · Linux x64 / Node 22.22.2 / pnpm 10.29.2 / Chrome Headless Shell 156.0.8078.4。基线 M2-01 恢复点 437d979139e93be18ec849b66638bea1371fd943。隔离候选未推送、未发布、未触发 CI。

## 职责与迁移方法

- `@nds/shell/layout` 纯 LayoutSettings/defaults/sanitize，12 个布局字段不含 Theme Profile、color、mode 和 runtime tabs。宿主 StyleConfig 组合原主题字段及布局源；合并 schema/key/作用域和值不改（JSON 对象字段顺序不是持久协议），不新增独立记录或第二套 Store。
- `@nds/shell/layout-controller` 可选 Vue 子入口：只读宿主 compact/railTitle refs + 单一 apply(field patch) adapter + host 注入断点与首页。布局宽屏折叠和 rail 标题走原持久化；窄屏临时覆盖、tabs/query/hash/home、抽屉、rail/sub-sider 尺寸均 runtime-only。对宿主 reconcile/reset 通知、dispose 及 Vue scope 清理有明确契约。Theme runtime 继续拥有草稿、样式和跨账号/Tab 事务，宿主协调抽屉/壳切换取消草稿。Screen mode/session counter 仍使用 M1-04 已拆的共享瞬态状态，不倒灌 Admin。
- Shell 纯 layout/navigation 入口保持无 Vue 依赖的实际消费能力，可选 Vue peer ^3.5.34；Controller 不直接 import root src、Router、Pinia、localStorage 或 IAM。真实 Screen 图显式禁止 layout/controller/nav 进入。使用与生命周期见 [控制器指南](../knowledge/v3-shell-layout-controller.md)。

## 实际冻结与专项

- 在编辑前以原 M2-01 源码实际生成 14 项 sanitizeStyleConfig baseline，含缺省/null/数组/非对象、错误类型/布尔/布局/颜色/主题、六布局及组合字段。固定测试夹具 `tests/fixtures/style-settings-baseline.json` SHA256 46e6052d353c267b2284ca67050772dc9973e725153252ce4dbfe08a1ce7a98a。新实现 14/14 归一化字段与原默认对象完全等价，M2-01 264/4 纯菜单 oracle 同时保持；新增真实 Vue effectScope 运行时测试明确更新单一 Ref 样本、仅明确 patch、窄屏临时不持久、reconcile/reset、标签按路径去重及完整 query/hash、保护 host 首页、无写入抽屉/rail、显式与 scope dispose 拒绝迟到操作。
- 初次依赖解析发现 pnpm lockfile-only 实际去掉原有 source-map-js 1.2.1/postcss 8.5.15/nanoid 3.3.12 并合并到其它已锁版本。保留原解析 diff 与首轮诊断测试（14专项、根类型和 Shell pack 退出0，但不算最终精确基线）。取消该非计划依赖变化，从上一已验收 lock 仅增加 shell importer 的 Vue 3.5.34 三行；最终 frozen install 实际退出0、diff 保证其它解析不变，MEM-0064。后续测试来自该精确锁产物。
- 最终根/SDK类型、59/59 单测、10/10治理、硬门禁通过，无跳过/失败。实际 Shell tgz 先装入纯 Node 无 Vue 的独立目录（node_modules 无 Vue、原生 ESM），再独立 Vue consumer 实际 controller/action/scope dispose 原生 Node 无 DOM、ES2022 类型和三项非法 target 预期错误；Vue controller NodeNext 类型通过，纯入口未引入 Vue。

## 完整真实回归（精确锁）

Hybrid、插件构建及原 M1–4，官方根 964/8 映射零未批准差异，28/54 工具条及真实参数与20往返、Screen243；远程资源与失败降级/账号取消；11组双Tab及存储失败/草稿冲突/单标签降级/owner dispose；89 导航轨、74 固定Tab、80品牌几何、六布局/搜索/四级递归/插件动态导航、20往返、RAF/CSV/Screen，styleNodes=1、监听/图表/observer=0，零页面错误。M5 20轮 16.99→17.17 MiB 净增0.18 MiB、零插件/action/style残留。独立 Screen 实际30 chunks/1852 rendered modules、forbidden/missing/Studio/Admin CSS皆空，Screen/Blank 在远程策略开启时零请求及 Admin font/Store 缺席；独立 Admin/产品矩阵通过。

- 真实四包独立 NDS 中实际 pack 安装 dist（Shell + 三主题包）、类型/生产构建、/portal 菜单详情42返回、主题保存刷新、Screen 往返通过，零页面错误。仓库外带空格全新目录生成 361 文件，实际首次安装、类型、独立 Screen 图30/1852零禁项，/portal/screen/command 深链和真实 config 加载，Studio/后台样式及 Store 缺席、零页面错误。
- 复验 G1 发布回退：原 f5560e61 生产 dist 与同一候选浏览器/同源隔离记录 old→new→old→new，设置 key/内容保持完整，旧版 + 新 config 错配如预期拒绝、完整旧版 release 含 config 回退通过，pageErrors=[]。

## 结论

产品提交 `9501f419364c1a0f29a4d97ee9663c2709180dda`。实际 [退出表](v3-monorepo-m2-controller-20261227/exits.tsv) 37次退出0，其中首4次是有 lock 漂移时的诊断而非最终 candidate；33项最终精确锁门禁全部退出0。保留两份实际 lock diff [初次解析](v3-monorepo-m2-controller-20261227/unintended-lockfile-drift.diff)、[精确新增](v3-monorepo-m2-controller-20261227/minimal-lockfile.diff) 以及完整原始日志和生产图。**M2-02 验收通过，总进度13/30。** 可以进入 M2-03 通用 Admin UI、可信 iframe/external host adapter；G2、独立 Screen/Blank/Custom 组件、Shell 资源、版本发布/互为插件、真实权限、原生 Mac/Win 与100轮CI尚未完成。本阶段仅本地候选。
