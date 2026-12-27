# Monorepo M3-01：五个现有基础包标准化及消费验收

2026-12-28 中国时间 · G2 基线 63c5bda2e774ae5e182969c284ea5070c6b19c85，远端原版 f5560e61。Linux x64，Node 22.22.2 / pnpm 10.29.2 / Chrome Headless Shell 156.0.8078.4；另用原生 Node24.24.0 验证 utils 与 SDK，非原生 Mac/Windows。私有工程候选；未发布 registry、未推送远端、未启动托管 CI。

## 一、包标准化与约束

本阶段保持现有版本（未升版未发布），将原来直接指向 TS 源码的公开入口调整为 Node 可运行 ESM JS、TypeScript 声明及 package exports；每包独立编译、许可与初学者说明，files 白名单包含实际 dist、README、LICENSE，作者工具额外稳定 bin.mjs。根 build 顺序先编译基础包而非靠 root hoist。SDK 共用原 ABI、版本与 singleton 标记不变。

| 包 | 原版本与本阶段改造 |
|---|---|
| @nds/utils | 2.2.0；现有 Crypto、storage、nanoid、clone、localforage APIs，实际 Node 与浏览器消费；移除未引用 colord。 |
| @nds/hooks | 2.2.0；显式 Vue、VueUse peer/固定 dev；移除未实际引用 utils；IconConfig 类型从函数局部提到公开类型，使用逻辑不变。 |
| @nds/uno-preset | 2.2.0；保持原 Preset&lt;Theme&gt; 类型和快捷规则，显式声明 Uno core/mini 及上游声明所需 magic-string/unconfig peer。实际 CSS 编译通过，存在下述上游严格声明兼容限制。 |
| @nds/scripts | 2.2.0；私有作者工具，依赖从仅开发改为真实运行依赖，稳定 Node ESM launcher 在 install 即可链接，实际 CLI 实现编译；import 不自行执行 CLI；旧全仓 release 明确禁用并非零退出，不全仓 bump/commit/tag/push。update-pkg 使用本包固定已安装 CLI，不自动安装另一版本。 |
| @nds/plugin-sdk | 3.0.0 私有候选；main 与 testing 双入口公开 JS/d.ts，既有四 peer 范围及 ABI 不变；内部构建、测试和应用使用公开入口。当前生成第三方插件默认携带编译后的 SDK，不带源码；生成应用暂保留独立 SDK workspace 的自构建，M3-04 才统一为固定包产物。 |

锁因改依赖声明必须更新。保留 pnpm lockfile-only 首次原始解算，它会引入非本任务的已有 picomatch/source-map/postcss/tinyglobby/yaml 解析漂移；仅采纳五个批准的 importer 补丁，[锁边界](v3-monorepo-m3-foundation-20261228/lock-scope-verification.json)证明 packages/snapshots 字节级不变，暂保留未引用旧快照以避免漂移。实际冻结安装成功。未变更现有主题/布局版本或 root 别的 importer。

## 二、独立实际包验收及原始失败

真实 `pnpm pack` 的五个 tarball，分别在仓库外新空目录、hoist=false、auto-install-peers=false 安装，冻结重装；通过实际安装后的 dist JS/d.ts 校验，包内无根 src/工作区源码，许可存在。[五包实测](v3-monorepo-m3-foundation-20261228/foundation-pack-retry.txt)：

- Utils 原生 Node22/24 Crypto/clone/nanoid、严格消费类型和实际浏览器 local/session/localforage 存取；保留 false/0 正例。Hooks 实际普通 Vue reactivity、计时结束和卸载、table data、图标、严格类型、无隐式 utils 依赖。
- Uno 实际原生 `createGenerator` + presetMini 生成 flex-center、absolute-lt、nowrap-hidden CSS。初次严格测试 [TS2307](v3-monorepo-m3-foundation-20261228/foundation-pack.txt)：官方锁定 Uno core66.7.0 发布声明引用 unconfig/magic-string，却只写开发依赖。独立夹具显式安装固定版本之后 [实际TS2304](v3-monorepo-m3-foundation-20261228/uno-peer-diagnostic.txt)：unconfig7.5.0 声明引用未定义 Args。新增明确类型 peer、保持 Preset&lt;Theme&gt; 公共类型并锁定该组合，严格检查保留仅这一条已知上游负例，再按框架既有 skipLibCheck:true 检查消费代码含负类型和真实 CSS。**上游严格声明仍不通过，不宣称已修复上游或完整 strict 通过。** MEM-0075。
- CLI 首次 [install失败](v3-monorepo-m3-foundation-20261228/frozen-install.txt)：hooks 的函数局部类型不能 emit 声明，同时 bin 尚未编译导致链接 ENOENT。移出同一个类型、提供安装前即可链接的 Node薄 launcher，冻结安装实际复验通过。第一次 [原生CLI](v3-monorepo-m3-foundation-20261228/cli-help.txt) enquirer CJS动态命名导出解析失败，改公共 default import 之后 [help](v3-monorepo-m3-foundation-20261228/cli-help-retry.txt)及版本实测通过，不依赖 tsx。旧参数仍可解析但 release 禁用；help 文本副本仅去行尾空格，原始日志完整保存。独立 Git 合成夹具实际运行旧 release --push 被拒，原根/子版本、HEAD、tag和remote未变，普通导入没有执行命令。MEM-0072/73/74。
- SDK 两个真实外部组合 Zod3.24.4 与4.6.7，Node22/24，原生 SDK main/testing、重复import singleton标识、mock context、原有正例/负例 TypeScript guard 全部通过，SDK3.0.0、接口及 peer range 不改。

## 三、实际宿主/生成及全部 G2 回归

- 实际仓外 [第三方生成插件](v3-monorepo-m3-foundation-20261228/generated-plugin.txt)，独立新空目录、首次安装及冻结重装、编译后的 vendor SDK（无src）、类型/build、manifest entry SHA。实际浏览器非法sdkRange在请求 remoteEntry 之前拒绝，合法 manifest 远程加载实际页面/菜单/动作 ping，卸载活跃插件回首页、清理路由菜单实例；host 57个文件的SHA前后不变，无页面错误。与根M2自身remote demo事务/AE域隔离验证同时通过，尚不是M3-04的两个独立生成应用双向互装。
- 实际 [五包NDS消费](v3-monorepo-m3-foundation-20261228/nds-five-pack.txt)含 SDK、Core、Runtime、Studio、Shell，替换全部相关工作区源为真实 archive 安装 dist；类型/build、/portal菜单、保存刷新和跨壳往返。仓外新生成Screen空格目录首次安装、冻结重装、类型/build，[图](v3-monorepo-m3-foundation-20261228/verified-generated-graph.txt)与[实际 /portal 深链](v3-monorepo-m3-foundation-20261228/verified-generated-browser.txt)无Admin或Studio。原版f5560e61 [同源实际回退](v3-monorepo-m3-foundation-20261228/verified-rollback.txt)通过且存储键和记录不变。
- 根类型/SDK、66单测/10治理及硬门禁、Hybrid/插件生产构建、M1–4、原官方964/8映射/28/54/20及资源/11事务，72真实资源几何、89rail/74tabs/80品牌/20跨壳及RAF/CSV，六布局插件动态导航及 [60实际联合导航](v3-monorepo-m3-foundation-20261228/verified-joint-nav.txt)全部通过。[M5 20轮](v3-monorepo-m3-foundation-20261228/verified-m5.txt)17.23→17.46 MiB、净增0.23、无插件/样式/动作残留。独立Screen [图](v3-monorepo-m3-foundation-20261228/verified-screen-graph.txt)31/1859、禁项/缺项/Admin/Studio均空；真实Screen/Blank配置远程资源0请求；独立 Admin/Screen matrix、普通四类Shell八个入口、原Core/Runtime/Studio/Shell实际pack及全量回归通过。
- 一次实际 [可信iframe关闭的瞬态超时](v3-monorepo-m3-foundation-20261228/verified-navigation.txt)发生在菜单点击后等待首页。保留原失败，不确认未观察到的根因；新诊断仅记录 native pointer事件、路由/Tab及页面错误，不改点击、断言、超时。同一当前产物串行独立12/12次成功（[最后一次](v3-monorepo-m3-foundation-20261228/trusted-nav-diagnostic-12.txt)），上个G2实际产物4/4，后续60联合矩阵全部通过。未复现，未对产品假定修复，继续保留MEM-0076。

## 结论

产品提交 `873aa7344ca1a0aa2d8d4df1a7dae957b6409d93`。[真实退出表](v3-monorepo-m3-foundation-20261228/exits.tsv)67次退出0、5次非零（4次1、1次2：声明/CLI/上游Uno诊断/一次未复现导航），同时保留 Uno 已知严格声明负例与所有真实原始日志。**M3-01 在上述明确兼容边界内通过，19/30项。** 进入 M3-02 宿主装配薄化，保持五共享运行时与AE、插件事务及既有SDK；仅当至少两个真实宿主消费场景证实复用价值时抽取通用平台运行时。独立版本/实际发布与生成应用互为插件待M3-03/04，真实权限仍在G3之后。
