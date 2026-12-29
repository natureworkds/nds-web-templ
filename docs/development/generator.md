# NDS v3 生成器使用与边界

## 修订记录

| 版本 | 日期 | 修订内容 |
| --- | --- | --- |
| v3.4 | 2026-12-29 | S4/S5：完成Linux/Windows实际验证，严格修复Windows CRLF清单；Mac未验、未发布。 |
| v3.3 | 2026-12-29 | S3 引入完整生成候选清单与 app/plugin 独立锁模板；历史 core-only 须显式兼容。 |
| v3.2 | 2026-12-29 | 生成器专项 S1/S2：真实 SFC、统一远程清单、预览与独立开发、暂存生成和安全校验；固定生成器锁模板另行验收。 |
| v3.1 | 2026-12-28 | 纳入独立 Access 候选，生成模板显式启用合成演示授权。 |
| v3.0 | 2026-12-28 | 仅使用 TDesign V3 路径；固定版本归档、独立应用与插件双产物、稳定应用/插件 ID。 |
| v1.0 | 2026-11-07 | 历史 AE 双UI生成器，留存原分支适用说明。 |

固定 Node22.22.2/pnpm10.29.2。使用包含完整 Git 受控源码的模板检出目录执行。当前候选未实际发布。生成前先使用 [独立包离线候选](../knowledge/v3-release-candidates.md) 流程取得真实的 compatibility.json、tgz、SBOM 及 scaffold-locks.json、app.pnpm-lock.yaml、plugin.pnpm-lock.yaml。不要以未经验证的 registry 版本或工作区源码充当公共包。

```sh
pnpm scaffold:app --dir ../water-app --name water-app --app-id water --plugin-id water-business --plugin-version 1.2.0 --product-kind hybrid --base-path /portal/ --candidate-dir /absolute/verified-candidate
pnpm scaffold:plugin --dir ../gis-plugin --id gis-plugin --version 1.0.0 --candidate-dir /absolute/verified-candidate
cd ../water-app
pnpm install --frozen-lockfile
pnpm typecheck
pnpm build
pnpm preview
pnpm build:plugin
```

`tools/create/index.mjs`（create-nds）与 scaffold:app 使用同一个 V3 实现，支持相同参数；目录可以写为首个位置参数。candidate-dir 也可通过 NDS_PACKAGE_CANDIDATE 指向同一经过核对的不可变候选。生成前拒绝非法身份、路径、非空目录、源树内/祖先及路径逃逸；只复制 Git 受控的应用/build 源码，排除未跟踪文件与敏感配置。先在独立暂存目录完成内容，再交付到目标；若失败或发现目标已被占用，不覆盖既有文件。不自动初始化Git、推送或发布。默认只接受完整生成候选，并写入已验证的独立锁，首次即使用 frozen-lockfile。若仅为历史核心候选兼容或维护者准备锁模板，显式传 --legacy-candidate（不隐式降级）；历史模式自行解析依赖，并非完整可复现候选。生产构建从自身 node_modules 与 dist 进行，不依赖原模板。


## 纯插件与独立调试

在生成的纯插件目录执行：

```sh
pnpm install --frozen-lockfile
pnpm typecheck
pnpm dev
pnpm build
```

`src/components/PluginView.vue` 是真实 Vue 单文件组件；`src/vite-env.d.ts` 提供 Vite 资源类型，`vue-tsc` 负责校验组件与 TypeScript。修改组件或局部样式时，`pnpm dev` 使用独立 playground 与 SDK mock 进行本地交互、动作试验；它没有生产宿主授权，不能代替真实宿主联调。生产 `dist/manifest.json`、`remoteEntry.js` 与真实 CSS/资源由独立构建生成，开发 playground 不进入远程产物。

应用预览使用 `pnpm build && pnpm preview`；preview 读取与 Quasar prod 构建一致的 `VITE_BASE_URL`，例如 /portal/ 下直接访问 /portal/config.js 与业务深链。若显式传入 --base，必须与构建路径相同。

已有生成项目不应重生成覆盖业务代码。按 [既有项目最小迁移指南](v3-scaffold-existing-projects.md) 选择需要的修复，保留现有业务身份和依赖版本。

## 产品、版本与互装

- product-kind 为 admin、screen、hybrid。Screen 独立构建不得含后台 Theme Studio 或 Admin 样式；路由/主题作用域使用对应壳。
- app-id 用于部署主题/设置持久化，与展示名称分离；plugin-id 决定唯一 mountPrefix、动作和远程容器命名空间。两者不盲目从展示标题推导，后续升级保持稳定。
- config/nds-app.json 是独立业务的唯一身份定义；生成工程静态 registry 和 src/plugin-export.ts 引用相同业务实现。独立应用 dist/spa，插件 dist/plugin（manifest、remoteEntry、资源）。远程加载时使用目标宿主提供的路由/Pinia/权限/AE服务与主题，不能启动另一套Shell。插件 ID 和 version 必须与 manifest/实际 export 一致。
- 本期未发布，vendor/nds-packages 保存实际 tgz、SBOM 与 candidate.lock.json（来源 catalog、版本、指纹和兼容组合）。第三方只有其需要的SDK归档；应用用十包（包括 Access；历史 G3 九包保留），与官方基础 UI/AE 固定组合。生成器不复制公共包的 src，不生成跨仓 link。
- 远程部署使用 manifest 所在目录解析相对 entry、styles、assetsBase；宿主在真实配置中显式允许可信来源，并验完整性和版本契约。不要部署任意用户上传的脚本，也不要把真实凭据放进插件或 public/config.js。

生成模板 config.js 明确为 access.mode=demo；生产应替换为实际受管 AuthAdapter，缺 access 默认关闭业务路由。真实 registry 发包、环境授权、权限中心与实际 SSO 联调是后续独立门禁。

## 历史参考（旧 AE 双 UI 分支，不适用于 V3 当前入口）

以下为旧版说明，保留迁移追踪。不使用旧 --ui naive/antd 或 alpha 版本生成当前产品。旧 legacy-index.mjs 为历史保留。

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

## 原生验收补充：当前完整候选 v3

Linux/Windows实际证据见 [S4](../verification/v3-scaffold-s4-20261229.md) 与 [S5](../verification/v3-scaffold-s5-20261229.md)。固定完整24文件，首次frozen，真实preview/dev与组件热更；不将历史v9 core-only混当默认封装。本地统一质量入口 test:scaffold:unit、consumer、composition 实际通过；native Windows两浏览器已通过，Mac未验。维护者仅在本地复验，未启托管CI、未推送/发布。
