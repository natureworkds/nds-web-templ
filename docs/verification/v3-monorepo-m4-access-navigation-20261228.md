# M4-02：授权路由、导航与会话生命周期验收

2026-12-28 中国时间 · 最终产品源 2964a73b8eec87e4f3d1437da4fd362519125903。Linux x64、Node22.22.2/24.24.0、pnpm10.29.2、Chrome Headless Shell156.0.8078.4。本阶段的权限后台是受控本地模拟服务，真实 IAM、实际 registry 和生产 CDN 没有连接或发布。

## 1. 实现思路：授权不掺杂到主题与布局

- 应用将企业权限数据转换为独立 AccessSnapshot，统一的 epoch（授权会话代次）管理初始化、刷新、切号/租户、撤权、退出及取消旧请求。缺 access 配置默认关闭业务功能；模板明确启用 demo，仅作合成示例；managed 使用既有非匿名 AE origin 的规范化 API。
- 可信前端 catalog 将 stable pageKey 映射为本地路由。例如主工程 `workspace-detail` 与插件 `demo-map:demo-map.view`；许可数据不携任意组件、URL 或 JS。授权菜单可独立排序、命名和分组；明确授权的隐藏详情页可直接访问。iframe/外链分别授权可信资源 ID，iframe grant 不隐式授予 fallback 外链。
- Router beforeEach/beforeResolve 和渲染层共同防护。未授权动态插件路由物理移除，记录所有权仍保留，以检测重名、冲突、非法注册；未授权命名父路由不能靠子路由授权绕过。Screen/Blank/Custom 也需显式 grant；安全 403/404 不承载业务。
- Shell 仅接收授权 NavTree、搜索和面包屑，标签页在授权变化时实际清理，即使转入 Blank；撤权当前页面退至允许首页或 403。真实 managed 模式取消旧账号/租户主题 scope、请求，撤销所有旧人工确认票据，阻断旧响应重新授权。同一用户不同租户持久化隔离。合成 demo 的瞬时本地插件拓扑更新保持样例显示不闪烁；managed 加载状态不渲染保护业务。未承诺前端成为后端安全边界。
- 业务组件/操作权限和 API 数据授权将在 M4-03 落实。当前实际使用 AE 传送受控假令牌并验证本地模拟授权 API；未接入真实 RuoYi、其他企业 IAM 或生产接口。

## 2. 独立包与固定生成器

Access 与 Platform 各升级为 1.0.0-rc.2（未发布），其余版本不变，依赖方向不变；Platform 仅接收宿主的路由准入窄回调，不导入 Access 或 IAM；保持主题三包固定版本组。最终 v6 十个真实 tgz + SBOM 归档来自上述源提交，compatibility.json SHA256 `d4e41d39e6a5ff88f0ae6a21cc8b8fb3e57e9b37e1db51bf4fc1fce38a2b6b1b`，校验通过。[候选检查](v3-monorepo-m4-access-navigation-20261228/root-v6-candidate-final.txt)。v5→v6 九包字节不变；Studio 的实际 pack JSON 字段顺序改变（两项内部依赖顺序），解析结构及其他归档成员全部相同。不虚称十包字节一致，不为非语义改动提升版本；后续从**精确已验收 v6 tgz**交付，不能重新打包上传。G3 v4、M4 初始 v5 均保留历史证据。

六个独立生成工程（A、B、C、D、升级、冲突夹具）用同一 v6 安装、冻结、类型检查并真实构建，无公共 packages 源码/工作区依赖；锁 SHA256 全部 `603dda0b6ccbbefe70a8be4f96edcf3c6432196c658a3c155965a25344d71375`。A/B/C 各59 SPA文件、D37，六个插件各23文件；A↔B、C 同时装配、五共享对象、宿主 AE、相对 manifest、主题、冲突/升级/样式失败回滚、D 独立大屏、所有实际产物 SHA 未变。[真实生成/互装/压力](v3-monorepo-m4-access-navigation-20261228/generated-v6-composition-stress100.txt)。

## 3. 权限实证（受控模拟，不代表生产鉴权）

| 验收 | 实际结果 |
| --- | --- |
| 根 hybrid 和真实生成 B (/portal/) | 各 12 组实际场景、6 布局；19/19 次授权请求携合成 bearer，2 次旧授权响应取消，1 次退出失败仍关闭、2 次 iframe/1 次外链无 bearer；隐藏详情刷新、未授权直接路径、显式 Screen/Custom、拒绝/403 后恢复、实际 tabs 清理、同用户跨租户、缺配置零 IAM 请求，pageErrors=0。[根](v3-monorepo-m4-access-navigation-20261228/managed-v6-source.txt)、[生成B](v3-monorepo-m4-access-navigation-20261228/generated-v6-b-managed.txt) |
| 根独立 Screen 与真实生成 D (/portal/) | 各 6 次真实授权调用，3 组场景；明确授权通过、撤权直接/重定向路径拒绝、无效权限拒绝与刷新恢复，Admin Theme 请求0、pageErrors=0。[根](v3-monorepo-m4-access-navigation-20261228/root-v6-screen-managed.txt)、[D](v3-monorepo-m4-access-navigation-20261228/generated-v6-d-managed.txt) |
| 完整合成互装和长周期 | 根单插件100轮净增1.13MiB，C 双插件100轮净增2.11MiB；均低于4MiB阈值，未残留动作/实例/样式、无浏览器错误。并非声称无堆增长。[根](v3-monorepo-m4-access-navigation-20261228/root-v6-stress100.txt) |
| 六布局、资源、原产品 | 新源 hybrid/admin 导航60组，根和实际生成 A/B 各资源36组（生成72组），非法插件 URL 本地图标回退，账号与迟到资源取消，Screen/Blank 零后台资源/iframe 请求。独立 Admin/Screen 生产构建及图验证：Screen 无后台 Studio JS/CSS，真实 domain 和授权边界通过。[矩阵](v3-monorepo-m4-access-navigation-20261228/root-v6-nav-matrix.txt)、[产品](v3-monorepo-m4-access-navigation-20261228/root-v6-product-matrix.txt) |
| 官方主题 | v6 真实官方推荐面板28组、主题文件54组、实时官方Token与组件样式、CSS 双导出、拖拽键盘、20轮，226官方规则/214作用域规则、Screen243 Token、无页面错误。[官方实际](v3-monorepo-m4-access-navigation-20261228/root-v6-studio-official.txt) |
| 全仓与回退 | 87/87单元（同批v6）、7/7发布策略、10/10治理测试、严格类型、实际 Node22/24 Access pack 消费。原f5560 配置与产物一起回退、新旧用户记录保持；旧程序严格拒绝新配置，对照保留。最终源 M1–M4 均通过；真实主题稳定性89项导航轨几何、74项固定标签滚动、20轮完整跨域、pageErrors=0；原 f5560 [回退](v3-monorepo-m4-access-navigation-20261228/root-v6-rollback.txt)与[最终跨审计](v3-monorepo-m4-access-navigation-20261228/v6-final-audit.json)通过。 |

## 4. 真实失败及整改过程

- pnpm 局部 importer 更新意外裁掉旧未使用传递锁；保留原解算、只合入已批准 importer，最终冻结安装且旧图字节不变（MEM-0064）。
- 初始 M2 远程安装实际完成且路由可用，但演示拓扑刷新造成组件卸载、状态提示消失。保持明确合成演示视图的局部刷新连续性，真实 managed 仍立即禁止旧业务显示。
- 浏览器夹具曾错误期待默认开启面包屑、在 sandboxed iframe 注入 sessionStorage、在顶部导航布局期待不存在的搜索框；保留原日志，按实际布局入口/开关、仅顶层文档注入重试，原安全断言不放宽。
- **v5 真正产品回归**：生成 A 在加入带任意 URL 图标的可信插件时，严格 Access 校验拒绝整份 demo 快照（独立实际浏览器诊断：ready→error、snapshot=null、访问受限）。修复 demo Adapter 的前端元数据标准化：合法语义图标保留，非法值映射本地 fallback，异常标题采用稳定 routeName。真实 IAM 输入仍严格拒绝任意 URL。生成 A/B、根资源和新候选均按 fix 源重测。[v5初始失败](v3-monorepo-m4-access-navigation-20261228/generated-a-assets.txt)、[根因实证](v3-monorepo-m4-access-navigation-20261228/invalid-demo-icon-diagnostic.txt)。
- v6 重打包字节严格比较发现 Studio package.json 两个依赖键顺序差异。单独成员 SHA 与 JSON 结构审计确认只有该非语义顺序变化，保持可追溯候选；不把此比较写为全十包字节一致。产品形态构建自动生成 d.ts 的临时差异单独保留并恢复确切 hybrid 声明；原 hybrid dist 文件全部摘要保持不变。

[实际退出表](v3-monorepo-m4-access-navigation-20261228/exits.tsv)记录89个 exit 0与8个真实 exit 1（含整改前重复复现及预设不变量失败）；各最终门禁实际 exit 0，未覆盖原失败。最终 v6 归档与证据、六工程、独立产品与恢复的 hybrid 61 个文件再次跨审核一致。完整原始日志另随验收证据 ZIP 提供。

**M4-02 本地门禁通过，累计 27/30 项（90.0%）。** 进入 M4-03 操作与数据授权、AI/插件同快照、后端独立权限拒绝模拟；真实 M4-04 目标 IAM、实际 registry 和原生跨平台仍待明确环境/授权。
