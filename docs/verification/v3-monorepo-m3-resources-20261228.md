# Monorepo M3-06：独立消费者远程资源与降级矩阵

2026-12-28 中国时间 · M3-05 基线15d80587fed04b1adab1e3be8bf1c6eac2f3be7d，产品与相同未发布v4九包源2b1c2559d8a0d5fc3276958b7375e0dbe5694301。Linux x64、Node22.22.2、pnpm10.29.2、Chrome Headless Shell156.0.8078.4。此阶段未改产品API或版本，mock CDN 本地实际浏览器证据，不向真实CDN发请求或使用真实认证凭据。

## 一、普通独立 Vue/Vite 对真实包的双来源核验

新建仓外空格目录，实际同批 Theme Core/Runtime tgz（SHA校验源与拷贝）、关闭hoist、首次安装和frozen离线重装，安装路径在自己的 node_modules/编译dist、严格消费类型、实际Vite build与 /portal/ 浏览器。使用公开 parseAssetPolicy、provideThemeAssetScope、useThemeAssetUrl，测试没有模板源码或Quasar。[真实独立最终报告](v3-monorepo-m3-resources-20261228/ordinary-resource-final.txt)：
- 默认local无需远程，显示本地SVG；真实延迟响应先显示本地，后续已核验 Blob。2个组件请求同一语义ID只发1次资源请求，真实blob字节摘要与预期一致。
- 同源HTTP相对base cdn/ 在/portal正确解析 /portal/cdn/v1/ 与 /portal/cdn/v2/，本地真实HTTP服务发送 cache-control max-age；version v2实际请求不同路径、实际新字节，旧v1缓存不会当新资源。另以HTTPS mock CDN真实浏览器CORS流程加载，且没有cookie/authorization。
- 真实远程字体加载及scope释放，Blob在scope关闭后全部回收；迟到账号旧请求被取消、实际下一账号重新请求、晚到响应不能再创建Blob/覆盖新图。
- 实际 CORS错误、404、非法redirect（目标0请求）、超时、中断、MIME错误、主动SVG、摘要不符、限额超限9种负控均回退既有本地SVG，无未释放Blob；无效策略回退local。所有真实pageErrors为空。
- 后台主题资源语义名不允许转化为任意URL；缓存边界保留每owner/账号/产品/版本的明确职责，不承诺跨任意版本自动共享缓存。

## 二、独立生成工程真实产品资源一致性

使用M3-04已经独立初装、冻结、构建的真实A Admin/B Hybrid/D Screen的相同dist与固定归档，不借根node_modules或重建宿主：
- [B Hybrid actual /portal/](v3-monorepo-m3-resources-20261228/generated-hybrid-shell.txt) 与 [A Admin actual /portal/](v3-monorepo-m3-resources-20261228/generated-admin-shell.txt) 各36真实几何（六布局 × 2预设 × 明暗 + 隐顶栏、紧凑等，共72），本地与受控Logo、语义图标同几何/颜色；插件语义icon合法与任意URL拒绝、错误图片/404/摘要/离线远程模式降级，账号切换释放、旧迟到取消、Screen/Blank无新资源请求、无页面错误。
- [B实际Theme Studio /portal](v3-monorepo-m3-resources-20261228/generated-theme-assets.txt) 真实官方工具条与色彩/字体/圆角/阴影/尺寸图标缺失、CORS、MIME、超时、非法redirect、完整性、大小各负控、真实远程font加载、失败回退和离开Admin后的回收，实际凭据不泄露；scope切换取消/默认local、无效策略正常启动。
- [D Screen /portal](v3-monorepo-m3-resources-20261228/generated-screen-assets.txt) 明确远程策略开启，Screen和Blank远程资源请求0、配置iframe请求0、远程Admin字体不存在、页面错误0。未加载后台主题编辑器。

## 三、根消费及交付边界

共享测试用product-dist-server只统一实际/与/portal部署路径，不改受测业务/主题包。根 Hybrid和独立Admin再次[36](v3-monorepo-m3-resources-20261228/root-hybrid-shell.txt)+[36](v3-monorepo-m3-resources-20261228/root-admin-shell.txt)真实几何；[根主题资源](v3-monorepo-m3-resources-20261228/root-theme-assets.txt)、[根独立Screen](v3-monorepo-m3-resources-20261228/root-screen-assets.txt)、[真实事务](v3-monorepo-m3-resources-20261228/root-transactions.txt)、72单测10治理、硬门禁及[最终候选摘要](v3-monorepo-m3-resources-20261228/final-candidate.txt)均通过。

证据提交64b08c06d0905d0894f62a70a2a5bfc5ac64e78c。[退出表](v3-monorepo-m3-resources-20261228/exits.tsv)17项0。之前已确认的上游声明限制仍保持。**M3-06通过，累计24/30项（80%）。** 进入G3框架本地交付综合验收；真实企业私服、生产CDN、Mac/Windows原生平台及真实权限仍未验证。
