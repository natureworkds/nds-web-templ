# NDS v3 生成器专项阶段验收报告
**2026-12-29｜23/27（85.2%）｜阶段性交付、尚未最终放行**

## 1. 结论
`scaffold:app`、`scaffold:plugin`、`tools/create` 的独立消费合同、真实产物、应用互装、生产与开发模式已完成实际 Linux/Windows 验证。原主仓 src、packages 相对 85252e29 无改动，原 Hybrid 生产 11 个 CSS 文件名及字节保持一致；不是只测命令成功。未覆盖原迁移分支，未推送、未发布 npm、未启动托管 CI。真实 IAM 联调 M4-04/G4 仍按原约定暂缓。

| 范围 | 实际结果 |
|---|---|
| S0–S4 | 20/27，原有门禁 44/44、额外9项、冻结冷/热安装15项；9个独立生成工程、Admin/Hybrid/Screen六种路径真实浏览器 |
| Linux | S5-01 通过；Node22.22.2/24.24.0，pnpm10.29.2，Chromium158；普通 Vue、基础包、SDK Zod3/4、Access 双 Node 独立消费 |
| Windows | S5-02 通过；Windows x64 10.0.26300，固定 Node22/pnpm10，Chrome159/Edge159；双浏览器各三产品，真实 HMR/深链/刷新、12次合成 AE 请求、装卸、纯插件 playground |
| 统一质量入口 | S5-04 本地通过；unit 六子门禁（97根单测、7生成器、9发布策略、10治理等）；consumer 六；composition 五。release 聚合包装命令未重复执行，实际三个模式分别通过，不代表生产发布资格 |
| 兼容回归 | 六布局导航60/60、28官方主题预设、54文件面板、89 rail、74固定标签、80图标几何/20切换；Screen 无 Admin/Studio 泄露；原版真实回退 |
| 生命周期 | 单根100轮净增1.18MiB，双插件100轮/200次装卸2.10MiB；统一入口重复2.13MiB，均低于4MiB；实际释放、零页面异常 |
| S5-03 | macOS 未连接，原生 Chrome/Safari 尚未验收 |
| S6-01/02/03 | 综合最终门禁、手册最终确认、最终交付放行依赖 macOS。已经编制源码/候选/手册/证据的阶段性交付，不计为已完成项 |

## 2. 冻结与恢复
- 原迁移基线：85252e29a809fddf6aba0cc4542a2931c8abc320（未改）。
- 本地专项分支 fix/v3-scaffold-hardening，源码 56b0e8ddd5aaedb0ddea69f8ebbb390d179460ff（最后为文档）；真实 Windows 测试入口 b3c2ecf4354fc3f6a78405bfbda786e7d39d5a6d。生成器实际源 ee74f84e。
- 源码 bundle SHA256：dba71e9d78369c03d04364fef616ebdfc6f155f368673d3adaac7a9c119caac5；完整历史含专项分支与原 feat/v3-rebuild 本地祖先引用 f5560e61，已 git bundle verify。
- 完整候选 ZIP SHA256：10c48b93dd78076402a600f1a583198c917efd25cbcbe7a2f30377f05cb333fe；原 v9 21 个核心文件逐字节不变，追加双锁和封装至 24 文件；原包 manifest sourceCommit d3953c7540102bfc699c1acaa49b5394a74bd310。
- 封装 SHA256：d2d3d513cb5ef4c02befaa2e1b717abb90e576c2d512bb98bf80e8dd7be205ae；生成器指纹 3c9fa7f447a81644fb61fe3a523a8bde410e41387e8e773d7599faffc76b0bfa。
- app lock ea8039860d5c745883f5c5b1be4f924b742f452bf7d7d82cb295eb8154dfa482；plugin lock 99c4494f4599f1a6ecdc87543c83688d0ac77528f71f344ee894fd026a09f0e5。
- 完整 v3 封装在最终 56b0e8dd 源码上再次实际校验：valid=true, packages=10, evidenceVerified=true, format=full-scaffold，退出0。日志见 final-candidate-check.log。

在独立新目录恢复，不覆盖用户原有工程；Windows 检出时可配置本地 clone 的 core.autocrlf=false 保持精确源码字节：
`git clone -c core.autocrlf=false -b fix/v3-scaffold-hardening "NDS-v3-生成器专项阶段源码-56b0e8dd.bundle" nds-scaffold-hardening`
解压完整候选 ZIP 至独立目录。固定 Node 22.22.2、pnpm 10.29.2，进入源码根目录执行：
`pnpm packages:check <解压目录>/candidate <解压目录>/original-v9-evidence.tsv`
参阅源码内 S0–S5 报告与 V2.2 手册执行冻结安装/生成/统一测试，不将未发布候选等同正式发行。保持原分支与 v9 可回退。

## 3. 初始失败与复验
- Linux 双列标签关闭超时原始产物未随云恢复快照保存，保留当时事实；相同目标复测4次及完整60通过。generated B 素材初始超时原日志保留，三次独立复验均通过，未降低断言或延长超时掩盖问题。
- Linux 统一单测阻断为 tsx IPC 环境权限，调整为 node --import tsx --test，原断言无改变。
- Windows bsdtar CRLF 清单导致严格许可证校验失败：修正行分隔解析，不改变归档、路径或完整性校验；原候选通过。
- 原生记录器遗漏生产指纹：保留初始失败、先完整重新构建再进行两浏览器全部矩阵，实际通过。
- bundle-only clone 缺 Changesets 原基线 ref：核对 f5560e61 后只在隔离 clone 补齐；本地诊断 pack/check 10 包成功，不替换冻结候选、更不发布。
- 详细命令、原始日志/JSON、台账、原生证据 ZIP、文件 SHA 清单均附。最终未通过和未执行事项明确保留。

## 4. 下一步
同一冻结完整候选在真实 macOS 上验证 Node/pnpm、固定锁、中文与空格路径、原生 Chrome/Safari、三产品、真实 SFC 与互装、HMR、产物 SHA 及回归；完成后才执行 S6-01 最终综合门禁、更新 V2.2 最终状态、S6-03 最终交付。未用其他平台替代 macOS，不声明生产私服、真实 IAM 或托管 CI 已验收。
