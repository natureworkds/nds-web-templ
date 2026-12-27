# M4-01：独立 Access 授权契约验收

2026-12-28 中国时间 · 源提交 a06be08a8cc7f5759b3772b148f90b998b76e4e1。Linux x64，Node22.22.2 / Node24.24.0、pnpm 10.29.2、Chrome Headless Shell156.0.8078.4。

## 实现

新增 `@nds/access@1.0.0-rc.1` 零运行时依赖 ESM/d.ts 独立候选，主题/Shell/平台 SDK 无依赖方向变化。独立 AuthAdapter 将任意企业权限后台的数据标准化为不可变 AccessSnapshot；授权 pageKey、iframe resourceId、external linkId 必须命中前端可信注册表。菜单只表达导航展示，未出现在菜单中的授权详情页仍可访问。没有后端任意组件、路径或 URL 注入。权限码准确匹配，不支持隐式通配。刷新立即清授权并取消旧异步，统一 epoch 阻断迟到响应；退出失败仍关闭直到明确重新登录。

实际入门示例及边界：[Access 授权契约](../knowledge/v3-access-contract.md)。目前应用宿主仍为原有示例权限，**尚未通过 Access 接入路由/操作权限**；此门禁只验独立契约和消费，下一阶段完成宿主接入。

## 验收证据

| 门禁 | 结果 |
|---|---|
| [独立合同](v3-monorepo-m4-access-contract-20261228/access-unit-initial.txt) | 9/9：两套不同 IAM 模拟数据、可信注册/重复/非授权菜单/隐藏详情、恶意组件和 URL、深冻结、租户切换、延迟/取消/网络失败、退出失败和观察者重入；含 27 类非法快照负对照。 |
| [实际 tarball 消费](v3-monorepo-m4-access-contract-20261228/access-pack-final.txt) | 独立非 workspace 新工程真实 pnpm install、冻结安装同 lock、strict tsc（skipLibCheck=false），Node22/24实际运行及各9合同，全过；归档15成员、不含源码/依赖缓存。SHA256 `26b946a5405bfcf0f569f7f4cd6d36117f5f9b9557a42077588c14e1d12658bb`，独立消费者 lock SHA `fc3ebd4bed9d930c49a00bcef0f3d76c4ff04db3beb422acb04f7936ee28bf98`。 |
| [锁文件边界](v3-monorepo-m4-access-contract-20261228/lock-scope-final.txt) | 冻结安装通过；仅根 dev link 与新 Access importer，已有 settings/patch 与传递图字节保持。 |
| [全仓单测](v3-monorepo-m4-access-contract-20261228/units.txt)、[发布策略](v3-monorepo-m4-access-contract-20261228/release-plan.txt)、[治理用例](v3-monorepo-m4-access-contract-20261228/governance-tests.txt) | 81/81、7/7、10/10，全部零失败/零跳过。全仓类型和硬治理通过。 |
| [宿主 M1 真浏览器](v3-monorepo-m4-access-contract-20261228/host-smoke.txt) | 重新生产构建通过；初始请求源、AI懒加载、深链接刷新、非法配置阻断，pageErrors=0；Git 校验既有 src/build/public 与 G3 九包源码未改变。 |
| [G3 归档门禁](v3-monorepo-m4-access-contract-20261228/previous-candidate.txt) | 原 v4 九包及摘要仍有效；Access 当前 private 暂不进入已冻结九包发布范围，新候选将在宿主与生成器集成后统一登记。 |

[实际退出表](v3-monorepo-m4-access-contract-20261228/exits.tsv) 包含 19 个 exit 0 和两次真实失败：初始 pnpm 解算裁剪三组旧未引用快照，原始 diff 保留，按 MEM-0064 保留旧图后完成实际冻结安装；初始严格 tsc 发现 registry 资源分支未缩窄联合类型，补明确 page 分支拒绝再构建及测试。最终 README 变更后重新打包、消费，未覆盖初次归档。均为本地合成权限与真实独立代码测试，未访问生产 IAM、未发布 registry 或推送远端。

**M4-01 通过，累计 26/30（86.7%）。** M4-02 将接入授权路由、菜单、搜索、标签、面包屑、动态路由及会话资源；生产真实 IAM 仍按 M4-04 独立验证。
