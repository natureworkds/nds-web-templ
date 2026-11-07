# 生成器使用与边界

## 修订记录

| 版本 | 日期 | 修订内容 |
| --- | --- | --- |
| v1.0 | 2026-11-07 | 从本次实质修改起补记；生成器识别新boot入口、默认精确alpha.6和示例配置/基线，整套生成工程矩阵仍待复验。 |

固定 Node 22.22.2、pnpm 10.29.2；在模板根目录安装依赖后执行：

    pnpm exec node tools/create/index.mjs ../my-app --name my-app --product 我的应用 --ae-tarball vendor/nds-request-api-3.0.0-alpha.6.tgz --ae-version 3.0.0-alpha.6

本分支未发布registry版本，当前必须显式传入上方同包归档。生成器5项本地回归已通过；本轮没有执行完整新工程安装/双UI/平台矩阵。请求接入见[宿主使用说明](request-api-v3.md)。

默认使用 create-quasar 5.0.32 官方 app 骨架，随后覆盖 NDS 白名单内容。官方生成器使用固定版本的内部创建入口；升级版本时必须单独审查该入口和生成结果，不能直接改 latest。源码见 tools/create/official.mjs。

## 参数与初始化顺序

- --ui naive|antd：默认 naive，写入构建默认库，UI_LIB 可显式覆盖。
- --base /path/：构建资源与路由 base，必须以 / 开始和结束；不会修改运行时 API origin。
- --name、--product、--description、--author：工程元数据；继承版权不因改作者而删除。
- --repository：可选 HTTPS/HTTP 仓库 URL，只写元数据和本地 origin，不创建远端或推送。
- --proxy-target：可选开发代理目标；默认关闭开发代理。
- --ae-version：精确 registry 版本，生成前查询可获取性。
- --ae-tarball：显式内部验收模式，复制到输出工程 vendor/request 包路径并记录 SHA256；没有 workspace/link 或跨仓源码引用。未公开 AE 时必须显式提供此参数。
- --no-install：跳过实际安装，但仍生成/更新锁文件，需要依赖解析条件。
- --no-git：跳过本地 Git 初始化。默认创建 main；已有本地身份时提交初始化并创建/切换 dev，缺身份则打印后续步骤，不修改全局身份。

顺序为检查版本/输出目录与供给 → 官方骨架（不安装）→ NDS overlay/补丁/配置 → 更新验证过的锁图 → frozen 安装 → 本地 Git。首次实际安装前补丁和 workspace 必须齐全。生成器自己的 tools workspace 不进入输出。

已有非空目录、文件、源树/其祖先/其内部目录和指向源树的链接均拒绝覆盖。overlay 只删除本次官方创建的明确目录；无递归删除任意输入目录的能力。参数通过 argv 传递，不拼接成 shell 命令。

## 内部候选验收

    pnpm test:generator
    pnpm test:generator:integration /absolute/path/request-candidate.tgz

集成验收在模板 workspace 外创建含空格目录，分别生成 naive 根路径、antd 子路径；实际安装、类型、治理、浏览器契约、构建和生产测量。新工程记忆/知识/任务为空，不复制模板的历史计数、迁移行数豁免、源 Git、构建缓存或本地验证日志。项目级 .vscode 只含团队设置/推荐扩展，不写个人配置。

公开供给前必须将模板宿主的内部 file: 候选切换成已验证 registry 版本并重新生成锁文件、验证默认命令；本地 tarball 验收不替代这一门禁。输出中的 vendor 二进制默认忽略，不把内部模式直接称为可公开模板。

依据：[Quasar 官方脚手架](https://quasar.dev/start/quasar-cli)、[App Extension](https://quasar.dev/app-extensions/introduction)、项目 tools/create 与 scripts/verify-generator.mjs。固定版本和阈值是本项目验证基线。
