# NDS 独立包版本与离线候选工作流 V1.2

2026-12-29 · V1.2 生成器专项：完整生成候选在不可变核心包外增加独立锁与输入摘要。

2026-12-28 · V1.1 M4-02 新增 Access 第十包及归档重打摘要差异审查；V1.0 首次建立 M3-03 的版本、归档、审查边界。目标是让普通工程锁定使用已验证的包，不让变更根应用时无意中升级全部基础库。候选不代表 npm 已发布。

## 1. 编写和审查变更

- 公共包发生用户可观察变化时，`.changeset/*.md` 列出 package name 与 patch（修复）、minor（兼容新增）、major（破坏契约），并写明迁移注意事项。模板业务代码、作者工具不发公共包。
- 在仓库根执行 `pnpm release:plan`。固定主题组 Core/Runtime/Studio 总是同版本，SDK/Platform/Shell/Access/utils/hooks/Uno 独立。SDK 主版本变化会显示受影响的 Platform peer 依赖；计划本身并非自动兼容证明。
- 正式版本/预发布标签和发布范围须审查。Changesets 默认对现有 RC 的 patch 可计划为正式版本；不自动执行该转换。确认范围后，在独立版本候选工作树使用固定 `pnpm exec changeset version`，复核实际 changelog、package manifest、依赖与锁，再提交。不要在当前开发工作树直接盲目升版。配置 commit=false、privatePackages.tag=false。不调用 Changesets 发布或上传 Git tag。

## 2. 生成并核对同一批实际产物

在审核后的干净 Git 工作树，已冻结安装且完成相应验收。以下两个路径是工程外的新归档目录与实际验收证据文件：

```sh
pnpm release:prepare /absolute/new/candidate /absolute/evidence/exits.tsv
pnpm packages:check /absolute/new/candidate /absolute/evidence/exits.tsv
```

第一条只会编译并打出当前十个包的真实 tgz（G3 历史九包保留），拒绝非空或已存在输出目录、dirty 源码和待审核非空 release plan。不会修改包版本，不联网发布。第二条读取同一份清单，检查所有 tgz/SBOM/证据指纹、归档 manifest、许可样例、版本组和 SBOM 边。清单记录 source commit、锁 SHA、测试证据 SHA、实际官方组件组合、候选版本、发布状态与包依赖/peer，证据指纹不是外部系统的签名或自动认证；需审核实际测试范围。

每个 CycloneDX 1.6 SBOM 基于实际安装的运行时、optional 与 peer 依赖路径，排除仅开发和无声明 hoist 项；缺失 optional 项显式记录，未知许可证不臆造；包含完整软件清单和依赖边，不是安全漏洞扫描、跨平台全量授权或上游完整许可审计。每包的 LICENSE/NOTICE/SOURCE 指纹与 tarball 一起记录。

实际 M4-02 v5→v6 重打中，九个 tgz 字节一致；Theme Studio 的 package.json 两个依赖键顺序变化，解析后的结构和其他成员全部一致。不要把重打同版本等同于同一 SHA，不因此盲目变更版本；未发布候选各自保持不可变，最终选择完成验收的一批归档，后续只能上传这些确切字节。


### 2.1 维护者：核心候选 → 完整生成候选

`release:prepare` 首先产生核心包候选；若仅变更作者生成器而公共包版本/内容不变，应保留已通过核验的原始 tgz/SBOM/catalog 字节，而不是重打同一版本。完整生成候选另立新目录，不覆盖核心候选。

维护者在固定工具链和干净受审阅源码上，准备一个独立 app 和一个独立 plugin（使用原核心候选显式 `--legacy-candidate`）；两种工程用各自的依赖描述解析/审查锁，并真实冻结安装、类型检查与构建。可复用已经实际验证、依赖描述完全相同的锁，不允许盲目重新解算间接依赖。示例：

```sh
pnpm scaffold:app --dir ../lock-app --name lock-app --base-path /portal/ --candidate-dir /absolute/core --legacy-candidate
pnpm scaffold:plugin --dir ../lock-plugin --id lock-plugin --candidate-dir /absolute/core --legacy-candidate
# 在两工程中分别解析、冻结安装、类型检查、生产构建；审查锁并保留日志，
# 回到模板根执行下列封装和核验。
pnpm scaffold:lock-candidate /absolute/core /absolute/new/full /absolute/lock-app /absolute/lock-plugin
pnpm packages:check /absolute/new/full
```

封装校验两个工程的直接依赖描述、单独 importer、锁引用和 patch、实际安装的包文件、原核心归档，并生成 scaffold-locks.json 及 app.pnpm-lock.yaml / plugin.pnpm-lock.yaml。清单绑定原 catalog SHA、生成器源码指纹、固定工具链、两个依赖与锁摘要；完整封装不得存在额外库存或部分锁。此操作仅在本地复制原始包，不重新发布。常规消费者不需要 legacy 参数，首次即按候选给定的独立锁冻结安装，不由生成器联网重解依赖。空缓存需要联网下载；有完整缓存可冻结离线安装。

封装不等同最终验收；必须从已封装的同一批确切字节再生成真实工程，执行全部消费、互装、压力、产品隔离、跨平台与治理门禁。不能用旧 v9 历史验收替代当前生成器的完整验收。

## 3. 交付限制

当前仅本地候选。不要直接执行 `changeset publish`（其可能自己重打包/发布未发行的新包）。项目 `release:publish` 明确非零拒绝；真实企业 registry、scope、versions、dist-tag 与审批需另确认，上传必须使用之前已验证的相同 tgz 并复核 registry 下载指纹。根和脚本作者工具不属于公共归档。M3-04 使用候选 tarball，而不是默认尝试下载尚未发布版本。

参考：[Changesets 官方配置](https://github.com/changesets/changesets/blob/main/docs/guide/config.md)、[固定组](https://github.com/changesets/changesets/blob/main/docs/guide/fixed-packages.md)、[版本与发布分离](https://github.com/changesets/changesets/blob/main/docs/guide/versioning-and-publishing.md)、[CLI](https://github.com/changesets/changesets/blob/main/docs/guide/cli.md)。本仓固定 CLI 3.2.0，实际 package config 4.1.0，Node22.22.2/pnpm10.29.2。
