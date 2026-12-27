# Monorepo M3-02：宿主装配与通用平台运行时验收

2026-12-28 中国时间 · M3-01 基线 58ab3c3ca8499b27a52357776b4f7a4f0618d5b5；原远端 f5560e61。Linux x64 / Node22.22.2 / pnpm10.29.2 / Chrome Headless Shell156.0.8078.4，仅本地候选，非 Mac 或 Windows 原生验收，无真实权限、远端推送或 registry 发布。

## 一、职责与依赖

实际新增私有候选 @nds/platform-runtime@1.0.0-rc.1，迁出已有插件 host、manifest 预检、依赖图、加载、样式/卸载事务，以及 AI dispatcher、确认、上下文和 block registry。不是复制或另写一套运行时；旧通用实现从应用移出。NodeNext ESM JS 与声明，公开 main 和纯 routing 子入口，受控 dist/README/LICENSE。SDK 3.0.0 ABI 不变。

根 Quasar boot 仍负责配置、AE 逻辑 origin 客户端、Pinia、会话、主题/壳、返回首页与打开助手；通过可选 getFallbackRoute、openAssistant 连接原有行为。启动顺序不变。Platform 不依赖应用 src、Quasar、Shell、Theme、AE 或 IAM；五共享名称与 MF runtime 底层实例保持一致，不再增加主题/壳共用单例。Remote 仍属于可信插件模型，不是恶意代码沙箱。[接入指南](../knowledge/v3-platform-runtime.md)。

锁只更新根 importer 和 Platform importer，packages/snapshots 字节相等，[实际正例](v3-monorepo-m3-platform-20261228/final-lock-scope.txt) 与 [未过滤负例](v3-monorepo-m3-platform-20261228/lock-scope-negative.txt)。第三次无关锁解析漂移已记录 MEM-0064，添加可重用核对脚本并拒绝非批准范围。

## 二、两个实际宿主与六包消费

1. [独立普通 Vue/Vite 宿主](v3-monorepo-m3-platform-20261228/platform-pack-ui-verified.txt) 在仓库外空目录安装真实 SDK 和 Platform 两 tarball，关闭 hoist，冻结重装，检查安装内容为 dist、无根源码、无 Quasar/Shell/AE。实际 /portal 内静态路由、host service/assistant/shell/theme 接入回调。模拟危险动作确认、许可撤销、重放拒绝，非法路由升级失败保留旧路由/动作；实际生成第三方 remote 页面、动作 ping、活跃页卸载返回自定义首页、disposeAll 移除实例和动作，pageErrors 0。独立无 UI 的 Zod3/4 原生作用与严格 TypeScript 均通过。
2. 普通宿主及 [真实 NDS 宿主](v3-monorepo-m3-platform-20261228/generated-plugin-identity.txt) 使用实际生成、独立安装/build 的远程插件（仅测试夹具加身份探针），五共享 SDK runtime identity、Vue.ref、Pinia.createPinia、Router.createRouter、TDesign 默认对象与当前实际 Pinia 实例均为严格引用相等；不是仅比较版本。NDS 不兼容 SDK 范围在请求 entry 之前拒绝，合法路径/动作与活跃卸载清理通过；57 个宿主产物 SHA 不改变，无页面错误。此证明通用提取具备两个实用消费场景；不是两个生成 App 的双向互装（M3-04）。
3. [六包实际 NDS 消费](v3-monorepo-m3-platform-20261228/nds-six-pack.txt) 安装 SDK/Platform/Theme Core/Runtime/Studio/Shell 六 archive 而非工作区 src，真实 type/build、/portal、主题保存刷新、Screen 回返和 Shell 导航，全部通过，无 pageErrors。

## 三、保留失败与兼容边界

- 初次 [冻结安装](v3-monorepo-m3-platform-20261228/frozen-install.txt) TS4058，内部 RegisteredBlock 推导泄露至公开返回类型；第一次 [显式返回修订](v3-monorepo-m3-platform-20261228/platform-build-retry.txt) 仍失败，导出已有同一记录类型后 [声明编译](v3-monorepo-m3-platform-20261228/platform-declaration-retry.txt) 和冻结、类型成功。MEM-0077。
- [独立消费首轮](v3-monorepo-m3-platform-20261228/platform-pack.txt) ENOSPC，实际 /tmp inode 几乎耗尽（仍有字节空间）；[诊断](v3-monorepo-m3-platform-20261228/inode-exhaustion-diagnostic.txt) 保留，仅删除五个已完结本测试夹具 node_modules，保留源码、锁、dist 与证据；新 TMPDIR 转至隔离工作盘，未清理真实项目。MEM-0078。
- [UI严格声明原反例](v3-monorepo-m3-platform-20261228/platform-pack-retry.txt) 352 个上游诊断（TDesign1.21.1 350、Icons0.4.12 2，非 Platform 或消费源码）；独立 UI 按现有框架 skipLibCheck:true 验消费代码类型；另验证无 UI 的 Platform/SDK 在 Zod3/4 下严格类型与实际运行。**未修复上游，不将 UI 全依赖严格声明检查称为通过。** MEM-0079。一次 [测试命令环境错误](v3-monorepo-m3-platform-20261228/platform-pack-ui-diagnostic-retry.txt) pnpm exec node 未提供 npm_execpath，恢复标准 pnpm 脚本成功。所有原始日志保留。
- 本期只测试前端模拟权限、原有 AE 接入回调和已有域隔离，不证明生产认证与真实后端授权。未扩宽 SDK ABI 或加入额外 federation singleton。

## 四、完整回归与交付

根类型、SDK、[66单测](v3-monorepo-m3-platform-20261228/unit.txt)、[10治理](v3-monorepo-m3-platform-20261228/governance-tests.txt)及硬门禁，Hybrid、插件生产、M1–4、官方964/8映射/真实主题面板/文件事务，原资源和[11事务](v3-monorepo-m3-platform-20261228/verified-transactions.txt)通过。[72实际资源矩阵](v3-monorepo-m3-platform-20261228/verified-hybrid-assets.txt)（Hybrid 36 + 独立 Admin 36，独立 Admin 不包含 Screen，见[独立 Admin](v3-monorepo-m3-platform-20261228/verified-admin-assets.txt)），以及[60组联合导航](v3-monorepo-m3-platform-20261228/verified-joint-nav.txt)、[89rail/74tabs/80品牌/跨壳和既有稳定性](v3-monorepo-m3-platform-20261228/verified-stability.txt)通过；[20轮 M5](v3-monorepo-m3-platform-20261228/verified-m5.txt)17.27→17.46 MiB，净增0.19 MiB，插件/样式/动作残留0。Core/Runtime/Studio/Shell/普通 Admin 与[非 Admin](v3-monorepo-m3-platform-20261228/verified-non-admin-pack.txt)实际独立档案包消费确认。

[独立 Screen 图](v3-monorepo-m3-platform-20261228/verified-screen-graph.txt) 31 chunks/1860 modules，包含真实 Platform dist，Admin/Studio 禁项与缺项0；[实际远程资源负控](v3-monorepo-m3-platform-20261228/verified-screen-assets.txt) Screen/Blank 请求0；[独立产品矩阵](v3-monorepo-m3-platform-20261228/verified-products.txt)通过。生成 Screen 仓外空格目录首次安装、冻结重装、类型与实际 build，[图](v3-monorepo-m3-platform-20261228/verified-generated-graph.txt) 同为31/1860；[实际 /portal 深链](v3-monorepo-m3-platform-20261228/verified-generated-browser.txt) 无 Studio、无 Admin 样式/Store、配置有效、pageErrors0。原版 f5560e61 [真实回退](v3-monorepo-m3-platform-20261228/verified-rollback.txt)通过。生成器仍为当期过渡方式，固定包消费在 M3-04 改造。

产品提交 7f04ddf7cd87b0c517b0f1e6ebbc91e22aa07896。[真实退出表](v3-monorepo-m3-platform-20261228/exits.tsv) 49次0、5次1，初始失败和诊断限制未隐去。**M3-02 在以上边界通过，累计20/30项（66.7%）。** 进入 M3-03 独立版本与离线候选发布流程；不自动升版、发布、推送或接入真实权限。
