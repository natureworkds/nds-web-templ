# Monorepo M1-05 与 G1：资源管理和主题独立验收

2026-12-27 · Linux x64 / Node 22.22.2 / pnpm 10.29.2 / Chrome Headless Shell 156.0.8078.4。产品提交 `64fdd7ef4bdaf29080f4d8c2aa8008f52ac0fd26`；上阶段恢复点 `b6adc43e0a671ad2fc3aa6d60df972c3dbc1ab3f`；原应用基线 `f5560e61`。独立候选工作树，未推送、未发布、未触发托管 CI。

## 改动与边界

- Runtime 提供独立 `@nds/theme-runtime/assets` 和 `assets-vue` 入口；部署配置 `assetPolicy` 控制本地/远程/混合策略。默认不请求远程。资源 ID、准确来源、版本、类型、路径、摘要、大小及超时有界。图片校验及解码成功才使用，字体通过 FontFace 加载并仅选用于 Admin；不接收任意 URL 或 JS/CSS。禁凭据、重定向、恶意 SVG 主动内容、非 HTTPS 外域。错误脱敏，保持本地兜底。每个活动 scope 任务和字节预算有界，失败缓存避免重复请求。
- Studio 图片、图标与字体通过窄 provider 使用资源，独立消费者无 provider 则走本地。同步注销旧 scope、延后到 nextTick 且仅活动 watcher 创建新 resolver。账号切换与卸载释放 FontFace、Blob URL 和请求。Screen/Blank 没有该 provider。Theme Core 不加载资源；Shell brand/menu 的语义资源接入属于 M2-06，真实企业 CDN 与独立发布矩阵属于 M3-06。
- 新生成工程明确默认 local；旧配置缺字段走 local；错误远程策略警告并 local，不阻塞产品。部署配置与实际同版本 dist 一起回退；不改主题用户存储结构。
- 具体配置、限制、独立 Vue 消费和回退步骤见 [资源加载指南](../knowledge/v3-theme-assets.md)。

## 真实专项验证

[真实 Chrome 资源报告](v3-monorepo-m1-assets-20261227/assets-real-browser-scope-fix.txt)：默认 0 个远程请求，受控合成远程政策成功发出 11 个无凭据资源请求，重定向目标未请求，2 个有效图像、真实 WOFF2 字体加载与注销通过；404、错误 MIME、主动 SVG、超时、256KiB 限额、错误 SHA-256、重定向与错误 CORS 八类图片失败回退，另字体 digest 失败回退。账号切换在迟到请求期间取消，严格计数 requests=1,created=0,revoked=0，非法部署策略保持本地，pageErrors=[]。合成响应来自 Playwright 控制，字体来自已安装依赖的测试夹具，仅用于本地测试，不代表生产 CDN 或企业 CSP 已验收。

原始反例保留：
1. 首次 SizePanel 类型检查 TS2339（group.key 不存在），引入显式语义 ID 后复验 typecheck 及 50 项单测通过。
2. 两轮实际浏览器 CORS 夹具不稳定（预期 8 观测 7），明确错误 ACAO 后 8 类均出现；另诊断发现失败后的临时 Blob URL 已释放，不能以历史累计创建数 3 代替应该保持的活动资源 2；通过 created-minus-revoked 活跃计数及卸载后全部释放验证，非降低断言。
3. 实际生产候选切换账号，旧 Studio 在旧 resolver 注销后、卸载前触发新 scope 请求，诊断 requests=2,created=1,revoked=0。修正即时旧 scope release、nextTick 后新 scope，与 watcher cleanup 联动；同一严格场景复验 requests=1,created=0,revoked=0 并通过全部资源专项。MEM-0060–62。
4. 仓库外全新脚手架不含 lockfile，验收脚本误用首次 frozen install，实际 ERR_PNPM_LOCKFILE_CONFIG_MISMATCH；保留日志。按正常首次安装生成 lockfile 后，同目录 frozen reinstall、类型、构建、实际浏览器及图门禁全部通过。未修改产品以掩盖失败。

## G1 全量复验

| 门禁 | 实际结果 |
| --- | --- |
| 类型、治理 | 宿主/SDK 类型通过，50/50 单测、10/10 治理测试；硬门禁通过、无跳过/失败。 |
| 三主题包 | Core 24 Token map/36 文件，与原 oracle 一致，实际 Node22 ESM/NodeNext（M1-01 另有历史 Node24 证据）；Runtime/Core 真实本地 tgz 独立 Node ESM/SSR、类型、assets local no-fetch、CSS；Studio 三真实 tgz 普通 Vite/Vue/TDesign，/portal、保存、取消、设置事件、导出、CSS、零错误。 |
| 实际 NDS 消费 | 生成工程用三份 tarball 而非主题 workspace 源码；实际安装 dist、类型、构建；/portal、保存刷新、Screen 往返、零错误。 |
| 官方主题 | 默认/腾讯云明暗 964 根 Token；额外规则、源、版本零未批准漂移，8 个 Screen 映射无缺项、负对照通过；28 推荐面板、54 文件工具条、主题参数逐项、20 往返、Screen 243 Token、pageErrors=[]。 |
| 持久化和生命周期 | 实际 11 组双 Tab（两顺序及并发、预览不隐式落盘、UI 冲突留草稿、切号/关闭取消等待、读/写失败、单标签降级、owner dispose），全部通过。 |
| 六布局/插件 | M1–M4 原测试、生产与 plugin build、89 导航轨/74 Tab 滚动/80 品牌几何、六布局导航、20 完整往返、RAF/Screen/CSV、单 style owner、监听/图表/observer 归零；无页面错误。 |
| 压力 | 20 轮 M5 净增 0.17 MiB（16.99 → 17.16），无 activePlugin、style link、action 残留或 page error。 |
| 产品隔离 | 独立 Screen 真实生成图 30 chunks / 1852 rendered modules，禁项/缺项/Studio assets/Admin CSS 皆空，远程策略开启仍 Screen+Blank 0 请求且没有 Admin font；独立路由、深链、历史、Dialog、插件/深色、零 Admin Store。独立 Admin 生产 + 真实产品矩阵、恢复 Hybrid 均通过。 |
| 独立脚手架 | 仓库外带空格新目录生成 354 文件，首次安装、冻结复装、类型和构建退出 0；真实 Screen 图 30/1852、禁项皆空，/portal/screen/command 深链刷新、configLoaded、Admin CSS/Store 与 Studio assets 缺席，零错误。 |
| 真实发布回退 | 分离构建原始 f5560e61（冻结安装、build），在同 origin 独立浏览器中实际 old→new→old→new，记录/key/设置保持完整，保留 old+new config 错配拒绝反例；整套发布目录与原 config 原子回退即可，不清除用户存储。 |

命令 [exits.tsv](v3-monorepo-m1-assets-20261227/exits.tsv)：45 次退出 0、7 次原始非零（首次类型、资源夹具诊断/实际 scope 反例、生成首次冻结安装误用），后续正确门禁均实际通过。其余原始日志、实际构建图及完整回归证据随阶段验收包保全；独立产品、实际 pack、生成和回退关键小日志随仓。环境与日期如上，不混为原生 Mac/Windows 验收。

## 结论

**M1-05 和 G1 通过，主题独立阶段完成，可进入 M2-01。** 主题三个本地候选保持独立版本及可实包消费，不是 registry 已发布。保留无 Web Locks 环境只保证单标签安全的限制；真实 CDN/CSP、M2 Shell 品牌/菜单、M3 独立版本发布和互为插件、M4 真实权限对接、原生 Windows/macOS、托管 CI 与 100 轮 release 仍为后续各自验收项。无远端改动。
