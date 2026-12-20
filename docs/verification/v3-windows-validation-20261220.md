# NDS 3.0 Windows 11 原生验证报告（2026-12-20）

## 修订记录

| 版本 | 日期 | 修订内容 |
| --- | --- | --- |
| v1.0 | 2026-12-20 | 完成 Windows 11（Node `22.22.2`、pnpm `10.29.2`、Chrome `159.0.8154.108`）对 `feat/v3-rebuild`（`db4834208418528f10944df25b6d9cfe3a595317`）的全量构建、单测、治理、M1–M4 E2E、M5 100 轮压测及空目录脚手架独立构建抽测，保留所有原始日志与发现。 |

## 1. 用途与验证前提

本文记录 `nds-web-templ 3.0` 在 **Windows 11 原生环境** 下的首轮全量实测结果，用于补齐 macOS 实测报告（[M5 发布基线](v3-m5-release-baseline-20261220.md) 与 [三方整改复核](v3-review-remediation-20261220.md)）中列出的 Windows 跨平台待验项，不修改或覆盖任何 macOS 既有记录。

> 术语说明：**热插拔（Module Federation）**指宿主应用在运行期动态加载远程插件包（`remoteEntry.js` + `manifest.json`）而无需重新构建宿主；**脚手架（Scaffold）**指用命令在空目录一键生成新插件或新应用骨架的工具。

### 1.1 机器、工具链与浏览器环境（实测）

| 项目 | 实测版本 / 值 |
| --- | --- |
| 操作系统 | Windows 11（`Microsoft Windows NT 10.0.26300.0`，`DisplayVersion: 26H2`，`Build: 26300.10251`） |
| Node.js | `v22.22.2`（符合固定工具链要求） |
| pnpm | `10.29.2`（仓库根 `packageManager` 锁定） |
| 默认测试浏览器（Chrome） | `159.0.8154.108`（Playwright `@playwright/test@1.64.1` 默认通道） |
| 本机 Edge（备用通道，本轮未切换） | `159.0.4402.55` |
| 验证分支与提交 SHA | `feat/v3-rebuild` @ `db4834208418528f10944df25b6d9cfe3a595317` |
| 仓库本地 Git 署名 | `natureworkds <natureworkds@gmail.com>` |
| 关键依赖版本 | `@quasar/app-vite@3.10.2`（含 `patches/` 补丁）、`vite@8.3.4`、`@module-federation/vite@1.26.1`、`@module-federation/runtime@2.9.7`、`tdesign-vue-next@1.21.1`、`@tdesign-vue-next/chat@0.7.0`、`quasar-app-extension-nds-request-api@3.0.0-rc.1` |

## 2. 验收结果总览

| 序号 | 验证项 | 执行目录与命令 | 结果 | 关键指标 / 备注 |
| --- | --- | --- | --- | --- |
| 1 | 冻结依赖安装 | 仓库根目录：`pnpm install --frozen-lockfile` | **通过** | `45.4s`，`quasar prepare` 与 Git hooks 安装成功 |
| 2 | SDK 严格类型检查 | 仓库根目录：`pnpm typecheck:sdk` | **通过** | 退出码 `0` |
| 3 | 全仓类型检查 | 仓库根目录：`pnpm typecheck` | **通过** | `vue-tsc` 0 错误 |
| 4 | 单元测试 | 仓库根目录：`pnpm test:unit` | **通过（16/16）** | 全部 16 项通过，耗时 `899.656 ms` |
| 5 | 治理硬门禁 | 仓库根目录：`pnpm check:governance` | **通过** | 首次因从旧分支切换残留被忽略的 `packages/color/node_modules`、`packages/materials/node_modules` 触发未登记目录提示；清理后通过，保留既有 1 项行数提示（`plugin-host.ts: 349 行`） |
| 6 | 宿主 SPA 构建 | 仓库根目录：`pnpm build` | **通过（一次通过）** | `10176 ms`，产出 `dist\spa`（JS 33 文件 / CSS 5 文件 / HTML 1 文件） |
| 7 | 远程插件构建 | 仓库根目录：`$env:NDS_PLUGIN_BASE="http://127.0.0.1:19541/"; pnpm build:plugin` | **通过（一次通过）** | `4.10 s`，产出 `dist/plugin/manifest.json`（`demo_map__v3_0_0`，`sha256-SIUpx0g5SjAtCUi0DA+S/n7znX40/K8PUT4qdH8DsM4=`） |
| 8 | M1 宿主 E2E | 仓库根目录：`pnpm test:m1:e2e` | **通过** | `preAiChatReqs: 0`、`postAiChatReqs: 1`、`deepLinkReloadOk: true`、`invalidConfigBlocked: true`、零 `pageErrors` |
| 9 | M2 插件与热插拔 E2E | 仓库根目录：`pnpm test:m2:e2e` | **通过** | `demo-map@3.0.0` 同入口三模式一致、`aeSsoIsolationVerified: true`、零 `pageErrors` |
| 10 | M3 多 Shell 与 6 布局 E2E | 仓库根目录：`pnpm test:m3:e2e` | **通过** | 6 布局全测、1080p/4K × `scale`/`fluid-hud` 弹层矩阵全绿、跨 Shell 状态保持、活跃卸载重定向、零 `pageErrors` |
| 11 | M4 AI 安全链 E2E | 仓库根目录：`pnpm test:m4:e2e` | **通过** | `preChatReqs: 0`、模拟模型服务脱敏断言、流中止/500 降级、切换用户拒认、卸载占位、零 `pageErrors` |
| 12 | M5 100 轮压测 | 仓库根目录：`pnpm test:m5:stress:release` | **通过** | `warmupHeapMiB: 6.8`、`finalHeapMiB: 7.51`、`deltaMiB: 0.71`（`<= 4 MiB`）、`residualStyleLinks: 0`、`residualRemoteAction: false`、零 `pageErrors` |
| 13 | 空目录脚手架抽测（`scaffold:plugin` / `scaffold:app`） | 临时空目录生成并独立 `pnpm install` + `pnpm build` | **生成通过 / 独立构建未通过** | 暴露脚手架自身独立运行缺口（非 Windows 路径专属故障），详见第 4 节 |

## 3. M5 100 轮动态装卸无泄漏压测详情（Windows 11 + Chrome）

执行命令（仓库根目录）：`pnpm test:m5:stress:release`（10 轮预热 + 100 轮连续 `demo-map` 远程热插拔装卸 + CDP 强制 GC）。

| 采样节点 | Windows 11 `JSHeapUsedSize` | 对比 macOS 基线（参考） |
| --- | --- | --- |
| 预热后基线（10 轮） | `6.80 MiB` | `6.79 MiB` |
| 第 20 轮 | `6.97 MiB` | `6.96 MiB` |
| 第 40 轮 | `7.10 MiB` | `7.04 MiB` |
| 第 60 轮 | `7.17 MiB` | `7.13 MiB` |
| 第 80 轮 | `7.46 MiB` | `7.21 MiB` |
| 第 100 轮 | `7.51 MiB` | `7.25 MiB` |
| **100 轮净增长 (`deltaMiB`)** | **`+0.71 MiB`（通过，阈值 `<= 4 MiB`）** | `+0.46 MiB` / `+0.50 MiB` |

- **零残留校验**：`postState = { activePluginIds: [], residualStyleLinks: 0, residualRemoteAction: false }`，`pageErrors = []`。

## 4. 空目录脚手架抽测详情（生成 vs 独立构建）

在独立临时空目录分别执行：

```powershell
pnpm scaffold:plugin --dir <scratch>\plugin-demo --id win-demo-gis --version 1.0.0 --title "Win GIS 插件"
pnpm scaffold:app --dir <scratch>\app-demo --name win-demo-portal --base-path /portal
```

### 4.1 脚手架生成阶段（通过）

- `scaffold:plugin` 正常退出（exit 0），产出 `remoteName: 'win_demo_gis__v1_0_0'` 与 `package.json`、`vite.config.ts`、`src/index.ts`、`src/actions/index.ts`、`scripts/emit-manifest.mjs`、`playground/index.html`、`plugin-skill.md`。
- `scaffold:app` 正常退出（exit 0），产出 `name: 'win-demo-portal'`、`basePath: '/portal/'`、`copiedFiles: 14`。

### 4.2 独立空目录安装与构建阶段（未通过，记录真实缺口）

以下问题为脚手架当前实现缺口（与 Windows 路径分隔符或 Quasar 补丁无关），已如实记录以便后续迭代修复：

1. **两个脚手架均未在生成 `package.json` 中写入 `"packageManager": "pnpm@10.29.2"`**：在空目录执行 `pnpm install` 时触发 Corepack 拉取最新 `pnpm@12.30.1`。
2. **`scaffold:plugin` 无法在空目录独立 `pnpm install` / `pnpm build`**：
   - `pnpm install` 报错：`ERR_PNPM_FETCH_404` — `Failed to resolve @nds/plugin-sdk@^3.0.0`（`@nds/plugin-sdk` 尚未公开发布至 npm，脚手架也未支持本地 tarball/workspace 覆盖）。
   - 生成的 `package.json` 仅有 `peerDependencies`，未包含 `devDependencies`（`vite`、`@vitejs/plugin-vue`、`@module-federation/vite` 等构建依赖）。
3. **`scaffold:app` 无法在空目录独立完成 `pnpm install` 与 `pnpm build`**：
   - 在 `pnpm@12.30.1` 下 `pnpm install` 因未配置构建脚本白名单返回 `ERR_PNPM_IGNORED_BUILDS`（`Ignored build scripts: @parcel/watcher@2.6.0`），但依赖已落盘至 `node_modules`。
   - 随后执行 `pnpm build` 报错：`[UNRESOLVED_IMPORT] Could not resolve './build/config/proxy' in quasar.config.ts`。
   - 原因：`tools/create/app-scaffold.mjs` 目前仅拷贝 14 个配置文件，未拷贝 `build/config/proxy.ts`、`src/boot/`、`src/layouts/`、`src/plugins/` 宿主源码、`src/router/`、`src/stores/`、`src/features/`、`src/styles/`、`patches/` 与 `vendor/nds-request-api-3.0.0-rc.1.tgz`，且 `package.json` 缺少 `@nds/plugin-sdk`、`@nds/uno-preset`、`quasar-app-extension-nds-request-api`、`unplugin-vue-components`、`unplugin-icons`、`vite-plugin-progress` 等依赖。

## 5. 完整命令行实测日志摘要

### 5.1 分支与环境核对

```text
Switched to a new branch 'feat/v3-rebuild'
branch 'feat/v3-rebuild' set up to track 'origin/feat/v3-rebuild'.
db4834208418528f10944df25b6d9cfe3a595317

v22.22.2
10.29.2
Microsoft Windows NT 10.0.26300.0
ProductName: Windows 10 Pro for Workstations / DisplayVersion: 26H2 / CurrentBuild: 26300 / UBR: 10251
Chrome: 159.0.8154.108
Edge: 159.0.4402.55
```

### 5.2 依赖安装、类型检查、单元测试与治理门禁

```text
> pnpm install --frozen-lockfile
Scope: all 7 workspace projects
Lockfile is up to date, resolution step is skipped
Packages: +257 -330
. postinstall$ quasar prepare --silent -> Done
. prepare$ quasar prepare --silent && node scripts/setup-hooks.mjs -> Done
Done in 45.4s using pnpm v10.29.2

> pnpm typecheck:sdk
tsc -p packages/plugin-sdk/tsconfig.json --noEmit -> exit 0

> pnpm typecheck
vue-tsc --noEmit --skipLibCheck -> exit 0

> pnpm test:unit
tsx --test tests/unit/*.test.ts
# tests 16 / pass 16 / fail 0 / duration_ms 899.656

> pnpm check:governance (清理旧分支残留 packages/color/node_modules 与 packages/materials/node_modules 后)
治理检查：1 项拆分提示、0 项迁移基线、25 条错误记忆
提示 src/plugins/host/plugin-host.ts: 349 行，修改时评估职责
治理硬门禁通过；提示不等于硬失败，语义审查仍需人工判断。
```

### 5.3 宿主与插件双构建

```text
> pnpm build
 Build mode............. SPA
 Pkg quasar............. v2.35.0
 Pkg @quasar/app-vite... v3.10.2
 Pkg vite............... v8.3.4
 App •  DONE  • Vite • Compiled SPA UI • 10176ms
 Total JS (33 files): 5932.08 KB | Total CSS (5 files): 694.65 KB | Total HTML (1 file): 2.02 KB
 Build succeeded -> D:\natureworkds\web-research\nds-web-templ\dist\spa

> $env:NDS_PLUGIN_BASE = "http://127.0.0.1:19541/"; pnpm build:plugin
vite v8.3.4 building client environment for production...
✓ 3917 modules transformed.
✓ built in 4.10s
Emitted dist/plugin/manifest.json (demo_map__v3_0_0, sha256-SIUpx0g5SjAtCUi0DA+S/n7znX40/K8PUT4qdH8DsM4=)
```

### 5.4 M1–M4 E2E 与 M5 100 轮压测

```text
> pnpm test:m1:e2e
ALL M1 E2E CHECKS PASSED! {
  originsText: 'Origins: api',
  preAiChatReqs: 0,
  postAiChatReqs: 1,
  deepLinkReloadOk: true,
  invalidConfigBlocked: true,
  pageErrors: []
}

> pnpm test:m2:e2e
ALL M2 SAME-ENTRY 3-MODE & AE REQUEST CHECKS PASSED! {
  samePluginId: 'demo-map@3.0.0',
  staticAndRemoteBehaviorIdentical: true,
  aeSsoIsolationVerified: true,
  hostSpaFileCount: 40,
  pageErrors: []
}

> pnpm test:m3:e2e
ALL M3 E2E CHECKS PASSED! {
  layoutsTested: [ 'top', 'mix', 'dual-column', 'mix-vertical', 'mix-horizontal', 'side' ],
  matrixResults: [
    { viewport: '1080p', mode: 'scale', selectOk: true, dialogOk: true },
    { viewport: '1080p', mode: 'fluid-hud', selectOk: true, dialogOk: true },
    { viewport: '4K', mode: 'scale', selectOk: true, dialogOk: true },
    { viewport: '4K', mode: 'fluid-hud', selectOk: true, dialogOk: true }
  ],
  crossShellStatePreserved: true,
  activeUnloadRedirectedToHome: true,
  pageErrors: []
}

> pnpm test:m4:e2e
ALL M4 FULL-CHAIN LLM & AUTH E2E CHECKS PASSED! {
  preChatReqs: 0,
  llmServerAssertedRedactedPayload: true,
  streamAbortAnd500Degraded: true,
  midConfirmationUserSwitchRejected: true,
  historicalCardDegradedOnUnload: true,
  pageErrors: []
}

> pnpm test:m5:stress:release
ALL M5 STRESS CHECKS PASSED (100 rounds)! {
  warmupRounds: 10,
  totalRounds: 100,
  warmupHeapMiB: 6.8,
  finalHeapMiB: 7.51,
  deltaMiB: 0.71,
  samples: [
    { round: 20, heapMiB: 6.97 },
    { round: 40, heapMiB: 7.1 },
    { round: 60, heapMiB: 7.17 },
    { round: 80, heapMiB: 7.46 },
    { round: 100, heapMiB: 7.51 }
  ],
  postState: { activePluginIds: [], residualStyleLinks: 0, residualRemoteAction: false },
  pageErrors: []
}
```

### 5.5 空目录脚手架抽测日志

```text
> pnpm scaffold:plugin --dir ...\scratch\win-scaffold\plugin-demo --id win-demo-gis --version 1.0.0 --title "Win GIS 插件"
Created 3.0 plugin scaffold: { id: 'win-demo-gis', version: '1.0.0', remoteName: 'win_demo_gis__v1_0_0' }

> (in plugin-demo) pnpm install
Error: ERR_PNPM_FETCH_404
  Failed to resolve dependency tree: GET https://registry.npmjs.org/@nds%2Fplugin-sdk: Not Found - 404
  Failed to resolve @nds/plugin-sdk@^3.0.0

> pnpm scaffold:app --dir ...\scratch\win-scaffold\app-demo --name win-demo-portal --base-path /portal
Created 3.0 app scaffold: { name: 'win-demo-portal', basePath: '/portal/', copiedFiles: 14 }

> (in app-demo) pnpm install
Error: ERR_PNPM_IGNORED_BUILDS
  Ignored build scripts: @parcel/watcher@2.6.0

> (in app-demo) pnpm build
[UNRESOLVED_IMPORT] Could not resolve './build/config/proxy' in quasar.config.ts
App • ⚠️   FAIL  Could not compile the quasar.config file because it has errors.
```

## 6. 尚未验证与后续建议

- **已验证**：Windows 11（Node `22.22.2` / pnpm `10.29.2` / Chrome `159.0.8154.108`）下根仓 3.0 全部 12 项门禁（依赖安装、SDK/全仓类型、16/16 单测、治理、`pnpm build`、`pnpm build:plugin`、M1–M4 E2E、M5 100 轮压测）一次全绿。
- **待修复 / 待补验**：
  1. 补齐 `tools/create/plugin-scaffold.mjs` 与 `tools/create/app-scaffold.mjs` 的独立构建能力（锁定 `packageManager`、补全构建依赖与模板源文件拷贝、`@nds/plugin-sdk` 本地或私服解析策略、继承 `patches/`），并在修复后重跑空目录独立构建；
  2. Windows Edge（`NDS_TEST_CHANNEL=msedge`）浏览器通道、3.0 RL30 联合压测与远端 GitHub Actions CI 实跑仍待验证。
