# M4-03：统一操作、数据、插件和 AI 授权验收

日期 2026-12-28（中国时间）。本地产品源 `e8434c1a2b3eb5f2ee00265f245bd77110fa6063`，候选 v9 封装源 `d3953c7540102bfc699c1acaa49b5394a74bd310`，Linux x64、Node22.22.2/24.24.0、pnpm10.29.2、Chrome Headless Shell156.0.8078.4。所有 IAM/业务 API 与敏感值为受控本地合成夹具；不能代替真实企业权限系统与后端的验收。

## 1. 架构收敛

- `@nds/access` 仍是纯合同与唯一授权快照；应用 adapter 归一真实身份/租户/权限，应用 `can`、`v-can`、`useAccess` 与现有 route/menu 使用同一 epoch。没有把企业角色塞进 Shell 或 Theme。
- `@nds/platform-runtime` 新增可选的 SessionAuthorization 窄端口，绑定用户、租户、epoch、权限、取消信号。action 已声明权限必须全部满足，受管未声明动作要求 `action:<name>`，AI 附加 `ai:open`。上下文、卡片、service、插件装载分别有稳定权限码。不存在授权快照时拒绝；旧的独立普通 Vue 宿主仍能使用原有端口。
- 高危确认与幂等使用完整规范化输入、用户/租户/epoch、实例和 callId，摘要不作为安全凭据；展示预览脱敏，旧票据和缓存清理，过期作用域的结果与服务客户端禁止复用。真实后台仍需独立做身份、资源、数据范围、幂等与危险操作审批。
- Theme/Admin/Screen 的设置入口仅接收能力开关；`ui:settings` 拒绝时既隐藏入口又拒绝实际设置方法，AI 只有明确能力才显示。Screen 不引入 Admin Theme Studio。受管 AI 不接 query 指定原始 SSE，未配置可信 AI 网关时不出站。
- 插件装载先检查全局及插件 ID 权限，再通过既有 manifest/来源/完整性准入进入可信目录；装载不自动授予业务页面和动作。撤权或租户变化时清理远程路由、动作、卡片、上下文和样式；取消入口验证及在途受管资源，旧 instance context 不得拿到新会话请求客户端。可信远程 JS 并非沙箱，完整生产签名/CDN/权限后台仍另验。

## 2. 独立发包候选

仅 Platform 1.0.0-rc.2→rc.3、Shell 1.0.0-rc.1→rc.3（rc.2 为未发布、真实独立 Screen 消费失败的候选）提升版本；SDK、Access 与其余依赖版本不变。十包 v9 精确 tgz/SBOM 与兼容清单已核验，兼容清单 SHA256 `e9ad47f58c71788107baeedc3523d321cc73745150133c55cf45772f02c0f76a`。与 v6 比较，七包字节相同；Studio 仅 package.json 字段顺序变化，JSON 内容语义一致，其他归档成员相同。v8 与 v7 九包字节一致，只有 Shell 经实证修复后改变；v9 与 v8 十包实际归档字节完全一致（仅应用宿主修复），Platform 与 Shell 的实际归档消费结果可精确沿用。保留实际 v9，不重新打包替换。不曾推送、发布私服或公网。

## 3. 最终实际验收

- 95/95 单元（新增八项授权操作专项），7/7 发布策略，10/10 治理测试，应用严格 TS 类型检查（既有 skipLibCheck，保留上游声明诊断）及生产 Hybrid 构建通过。
- 根受管 Chrome 实际操作 4 组，8 次业务 API（4 次服务端判定 HTTP200（1 次在途取消未送达），4 个 HTTP403）：自动验证同账号跨租户请求、tenant-a 不能读 tenant-b，反向同样拒绝，前端 map:admin 不能替代后端独立鉴权；受管无 service grant 时零新增请求，旧客户端和旧凭据不能访问。真实远程入口先两级授权、延迟 entry 验证取消、合规装载、撤回后的实例、票据、UI 清理。3 manifest、11 远程资源请求、越权原始 AI 请求0、pageErrors=0。只有模拟数据。
- 根 M1、M2、M3、M4 全通过；原 M2 静态/远程同入口及 AE SSO origin 隔离实测，原 M5 单插件100轮堆净增1.18MiB、阈值4MiB，零残留实例/动作/样式和 pageErrors。
- 根与独立生成 B (/portal/) 各12组真实受控 IAM 场景、6布局、19/19快照 bearer、2次旧响应取消、1次退出失败仍关闭、iframe2次/外链1次无 bearer、零页面错误；Access 路由/菜单/Tab/同账号跨租户回归通过。
- 实际 v9 六个独立生成工程 A/B/C/D/升级/冲突均首次安装、冻结、类型检查和真实 host/remote 构建；同一 lock SHA256 `b6f2094e33bc7983965637f2ba764bf6ab2fe6c76da8271b8b4f453c99d53543`，A/B/C各60 host文件，D38，六插件各23文件。A↔B 在真实 /portal/ 受管宿主双向装配，通过装载不自动授路由、动作默认拒绝、已批准页面和嵌套动作、host AE 请求与另一宿主 token 隔离、撤权清理/正确回退，远程资源凭据0，pageErrors=0；两轮延迟竞态回归均通过。生成 B 实际操作8次 API 同根，A/B 各36组资源几何/取消/回退，生成 D 实际8次授权调用、Screen UI/AI 权限刷新、零 Admin Theme JS/CSS 请求及产物图/子路径通过。C 实际双插件100轮（10轮预热），堆净增2.05MiB，小于4MiB门禁，动作/实例/样式清理、所有宿主和远程产物 SHA 不变，远程 SSO 凭据0。
- v9 原官方主题专项：推荐主题28组、主题文件54组、实时官方 Token/组件计算样式/CSS导出与回导、默认和腾讯云尺寸例外、20轮编辑操作均通过，不因权限端口重构改变原产品风格。
- 独立实际 v8 Shell tarball 纯子入口和可选 Controller、Admin 消费者、Screen/Blank/Custom 根路径与 /portal/ 六入口全部通过。独立 Platform 实际普通 Vue/Vite 宿主（v7/v8 Platform 与 SDK 字节一致）实际远程装载、五共享对象、Zod3/4 与 Node22/24 原生及无 UI 严格声明均通过，保留 TDesign/Icons 352 条已知上游严格声明诊断；UI 采用既有 skipLibCheck 策略。

## 4. 原始失败保留

- 第一次真实浏览器操作阶段，在连续触发刷新权限时上次 Dropdown 的关闭动画造成 Playwright 点击不稳定、节点移除。原日志保留；夹具明确等待实际菜单关闭，不放宽业务检查。随后 v2、v3、v4 及 v8 根/B 通过；相同菜单过渡现象在旧导航夹具并发回归再次出现，正常 UI 刷新等待真实下拉闭合；刻意并发第二次刷新时，账号/布局 DOM 在 loading 中重建，再点击仍可能超时。第二次改为执行与 UI 同一公开 auth.refresh 操作，并实际断言第一 HTTP 响应仍在途（延迟1800ms）；旧版两次失败原始日志保留，根与生成 B 最终各19次授权请求、2次旧响应取消、零页面错误。验收并发本身不依赖易抖动的菜单动画。
- 第一次本地提交误用执行环境默认 Node24/pnpm11，尝试不可用 pnpm store 后失败；恢复项目锁定 Node22/pnpm10、原治理 hook 后提交通过，未跳过门禁。
- v7 实际独立 Screen 入口：可选 Boolean 属性未传时 Vue 转为 false，默认模式切换按钮消失。v8 明确设置默认 true；真实独立 Screen/Blank/Custom 六入口全部复验，受管显式 false 仍拒绝。
- v7 生成 A↔B 在活动远程页面撤权时曾偶发进入 403，虽 dashboard 授权仍存在。将拓扑引发的第二轮权限快照延迟400ms后可稳定复现（实际 route=nds-access-denied、ready epoch7、dashboard grant 存在、远程实例已清理）。修复为同步 reconcile 引发新 epoch 时旧回调不得决定回退；v8 根和生成 B、真正 A↔B 的延迟回退均通过。
- v7 Platform 独立测试直接用 node 启动时 isolated fixture 多出 Vue compiler-core 的 @babel/types TS2307；按仓库原测试入口、固定 Node22/pnpm10 启动后严格诊断恢复为既有352条 TDesign/Icons，实际无UI strict 与浏览器全通过。没有扩大例外、修改包依赖或宣称修复上游。
- 追加完整远程主题资源测试，在 v6/v7/v8 旧基线均复现账号切换时旧编辑器在新域发起额外慢资源请求（原证据请求2、Blob创建1、撤销0）。宿主改为同步关旧编辑器/设置、资源 scope=null、等待实际 Vue 旧消费者卸载、仅最新账号恢复新作用域。v9 根 Hybrid 与真实独立生成 B /portal/ 资源专项均通过（请求1、创建0、撤销0；不产生旧请求/Blob），Theme 三包和全部归档字节保持与 v8 一致。v8 误把包含 Screen 切换断言的完整主题资源脚本指向 Admin-only 产物也保留日志，Admin 专项仍用 Admin shell-assets，完整主题资源回归以 Hybrid 为正确目标。
- 未完成专项/环境边界：真实 IAM 接口与账号、实际私服发布权限和生产 CDN、原生 Mac/Windows。以上环境不能由本地模拟替代。


## 5. 最终整体回归和可追溯交付

- v9 根独立 Admin/Screen 实际生产构建、产品矩阵、Screen 构建图/真实 domain/授权 UI 与 AI（8 次快照）、Hybrid/Screen/Blank/Custom 路由与资源边界、六布局导航矩阵 60 组均通过。根 Admin 与 Hybrid 的语义资源本地兜底、源白名单、取消与凭据隔离，以及官方主题资源全部回归完成。
- 根稳定性 89 项一级/二级轨几何、74 项固定标签滚动、80 项品牌几何、20 轮跨壳切换，真实 CSV 与大屏弹层通过，无页面错误。原 f5560e61 配置与产物一起回退验证通过；根 Hybrid 产物恢复后逐文件 SHA 相同。
- v9 的十个真实 tgz 与 v8 字节完全一致；因此 v8 独立 Screen/Blank/Custom、Admin、纯 Shell/Controller，v7 独立 Platform/SDK 实际消费证据对应同一归档字节，并未使用不同归档替代。当前最终进入 M4-04 所需真实 IAM 版本/测试入口/账号权限和数据范围尚未明确。

最终要求的 **44/44 项 v9 实际门禁 exit 0**。跨审计确认 10 包 + 6 独立生成工程实际 archive/lock/vendor/dist 与 ZIP SHA 完全可追溯；根恢复 Hybrid 62 文件、独立 Admin 62 文件、Screen 40 文件。累计试验退出表截至跨审计时 147 次 exit0、16 次非零（含整改前真实失败、诊断复现和错误夹具调用），不覆盖原失败。

关键证据（同仓可复核）：

- [实际门禁与历史退出表](v3-monorepo-m4-access-operations-20261228/exits.tsv)、[最终跨审计](v3-monorepo-m4-access-operations-20261228/v9-final-audit.json)、[v9 包逐成员比较](v3-monorepo-m4-access-operations-20261228/v9-package-comparison.json)。
- [根操作与 HTTP](v3-monorepo-m4-access-operations-20261228/v9-root-operations.txt)、[生成B 操作与 HTTP](v3-monorepo-m4-access-operations-20261228/v9-generated-b-operations.txt)、[真实生成互装](v3-monorepo-m4-access-operations-20261228/generated-v9-managed-composition.txt)、[生成双插件100轮](v3-monorepo-m4-access-operations-20261228/v9-generated-composition-stress100.txt)。
- [根授权导航](v3-monorepo-m4-access-operations-20261228/v9-root-navigation.txt)、[生成B 授权导航](v3-monorepo-m4-access-operations-20261228/v9-generated-b-navigation.txt)、[根/生成B 主题资源](v3-monorepo-m4-access-operations-20261228/v9-root-theme-assets.txt)、[生成B资源](v3-monorepo-m4-access-operations-20261228/v9-generated-b-theme-assets.txt)。
- [原官方主题](v3-monorepo-m4-access-operations-20261228/v9-root-studio.txt)、[全稳定性](v3-monorepo-m4-access-operations-20261228/v9-root-stability.txt)、[六布局矩阵](v3-monorepo-m4-access-operations-20261228/v9-root-shell-navigation-matrix.txt)、[独立产品](v3-monorepo-m4-access-operations-20261228/v9-root-product-matrix.txt)、[根Screen图](v3-monorepo-m4-access-operations-20261228/v9-root-screen-graph.txt)、[根回退](v3-monorepo-m4-access-operations-20261228/v9-root-rollback.txt)。

**M4-03 本地可执行门禁通过，累计 28/30（93.3%）。M4-04 与 G4 保持未验。** 本阶段未向远端推送、未发布任何包、未访问真实权限后端或生产数据。真实联调准备见 [IAM 环境清单](../development/v3-iam-integration-checklist.md)，需要明确目标系统的版本、可达测试环境与受控测试账号/数据权限后才能继续真实验收。
