# NDS 3.0 M0 生产级热插拔原型实测报告（2026-12-19）

## 修订记录

| 版本 | 日期 | 修订内容 |
| --- | --- | --- |
| v1.0 | 2026-12-19 | 首次记录 M0 生产级热插拔原型在 macOS（Node 22.22.2 / Chrome）下的全量 V1–V7 实测结果、锁定版本与回填基线。 |

## 1. 用途与前提

本文记录 `nds-web-templ 3.0` 架构升级首阶段（**M0 生产级热插拔原型**）的真实验证结果，用于满足改造方案第七节的 M0 退出门禁，为后续 M1 契约冻结与宿主搭建提供可追溯的实测基线。

- **分支与隔离目录**：`feat/v3-m0-prototype`，原型位于 `tests/m0-prototype/`（独立子工作区，未改动 2.2.0 根目录锁文件与业务源码）。
- **验证环境**：macOS（arm64）、Node `v22.22.2`、pnpm `10.29.3`、本机 Chrome（Playwright `@playwright/test@1.64.1`）。
- **术语说明**：
  - **Module Federation（模块联邦）**：一种让主应用（宿主）在浏览器运行期动态拉取远程独立构建模块并共享同一份基础库（如 Vue、Pinia）的技术。
  - **SRI（Subresource Integrity，子资源完整性）**：通过比对远程脚本的 `sha256-...` 摘要，防止远程插件在传输或托管环节被篡改。
  - **Shadow Staging（影子暂存）**：热更新插件时，先把新版本加载到独立暂存槽位校验通过，再原子切换活动指针，失败时保留旧版本不受影响。

## 2. M0 实测锁定的工程基线（回填 M1 前置项）

### 2.1 锁定版本矩阵

| 组件 / 依赖 | 实测锁定版本 | 实测结论 |
| --- | --- | --- |
| `quasar` / `@quasar/app-vite` | `2.35.0` / `3.10.2` | 生产 SPA 构建通过（3.3s），无需预设历史补丁，纯 Less 零 SCSS |
| `vite` | `8.3.4`（Rolldown） | 与 `@module-federation/vite@1.26.1` 兼容通过 |
| `@module-federation/vite` | `1.26.1` | 正式支持 Vite 8；无需触发 Remote ESM 回退 |
| `@module-federation/runtime` | `2.9.7` | 动态 `registerRemotes` + `loadRemote` 运行期热插拔通过 |
| `tdesign-vue-next` | `1.21.1` | 与宿主及远程插件共享单例通过 |
| `@tdesign-vue-next/chat` | `0.7.0` | **必须移出 MF `shared` 列表**，改由宿主 `src/ai/engine.ts` 独占动态 `import()`，实测首屏零加载 |
| `quasar-app-extension-nds-request-api` | `3.0.0-rc.1`（`vendor/` 同归档） | 作为宿主 boot 序列节点接入通过 |

### 2.2 远程容器暴露命名规范（M0 关键发现）

- **问题现象**：若同一插件的 `v1.0.0` 与 `v1.1.0` 共用同一 Module Federation 容器名（如 `nds_plugin_map`），`@module-federation/runtime` 的内部 `moduleCache` 会复用旧版本容器，导致运行期无法在同一会话热切换新版本。
- **锁定规范**：远程插件构建时必须使用**版本限定容器名** `<normalized_plugin_id>__v<normalized_version>`（非字母数字字符替换为 `_`，例如 `nds_plugin_map__v1_0_0`、`nds_plugin_map__v1_1_0`），并在 `manifest.json` 的 `remoteName` 字段中显式声明，暴露入口统一为 `./plugin`（`exposedModule: "plugin"`）。
- **收益**：彻底消除跨版本缓存冲突，天然支持 Shadow Staging 双版本并行验证与失败保旧实例（R08/R12）。

### 2.3 共享单例校验方式与实测结论

- `@module-federation/vite` 的 `loadShare` 会为每次 `import * as Mod` 生成独立的 ESM 命名空间包装对象，因此单测与运行时探针应比对库导出的真实运行时引用（`vue.ref`、`pinia.createPinia`、`vueRouter.createRouter`、`tdesign.Button`、`SDK_RUNTIME_IDENTITY`）。
- 宿主 `SHARED_SINGLETONS` 锁定为 5 项（均显式配置 `singleton: true`）：`vue`、`pinia`、`vue-router`、`tdesign-vue-next`、`@nds/plugin-sdk`。
- `@tdesign-vue-next/chat` **不得**放入 `SHARED_SINGLETONS`（避免 `hostInit` 在首屏预加载其 JS/CSS 分块），由宿主 `src/ai/engine.ts` 独占懒加载。

## 3. 复现步骤与预期结果

在 `tests/m0-prototype` 目录执行构建与自动化验证：

```sh
cd tests/m0-prototype
pnpm build:all
pnpm verify
```

在仓库根目录执行治理门禁检查：

```sh
pnpm check:governance
```

预期结果：所有 5 个工程构建退出码为 0；`pnpm verify` 输出 `ALL M0 CHECKS PASSED (V1-V6)!` 且 `pageErrors` 为空数组；`pnpm check:governance` 硬门禁通过且无新增行数警告。

## 4. 实测结果摘要（已验证）

证据文件：`tests/m0-prototype/.artifacts/m0-evidence.json`（本地运行产物）。

| 编号 | 验收项 | 实测结果 | 关键证据 |
| --- | --- | --- | --- |
| **V1** | 宿主免重建热插拔与摘要不变（R01） | **通过** | `host-c/dist/spa` 共 33 个文件在加载 `v1.0.0` → 热更 `v1.1.0` → 加载冲突版 `v1.2.0` → 加载 `plugin-b` → 卸载全程 SHA-256 逐字节不变（`index.html`: `94ad6e5770b56ae39364ce33dfe207c014fdd8caf316ddcb04549c73e0c50601`） |
| **V2** | 共享运行时单例一致（R01） | **通过** | `normal_v100`、`hotSwap_v110`、`conflict_v120`（`vue: ^3.4.0` 冲突声明）三组生产包的 `vue` / `pinia` / `vueRouter` / `tdesign` / `sdkIdentity` 均严格 `===` 为 `true` |
| **V3** | 样式作用域与卸载零残留（R17） | **通过** | 加载后插件面板背景为 `rgb(236, 253, 245)`、宿主顶栏保持 `rgb(255, 255, 255)`；卸载后 `remainingLinksAfterUnload = 0` |
| **V4** | `assetsBase`、Worker 与安全预检（R15） | **通过** | Worker 返回 `OK(2964,501)`、资产 `m0-vector-grid` 加载成功；篡改 SRI 与缺失能力 `quantum-gpu-nonexistent` 均在安装前原子拒绝 |
| **V5** | 跨插件解耦与多后端隔离（R07） | **通过** | `plugin-b` 通过 `ctx.actions.dispatch('map.flyTo')` 驱动 `plugin-a` 成功；`service-a` 收到 `Bearer m0-host-sso-secret-token`，`service-b` 收到 `auth: null`（零凭据泄漏） |
| **V6** | AI 懒加载、流式中断与熔断（R10） | **通过** | 首屏打开前 `preAiChatRequests = 0`；点击入口后按需加载，正常流式输出 `Hello NDS 3.0 AI!`，慢流触发 `STREAM_ABORTED`，500 故障触发 `AI 服务熔断降级：HTTP 500` 且宿主/插件继续正常工作 |
| **V7** | 仓库治理硬门禁 | **通过** | `pnpm check:governance` 通过，0 错误、0 新增拆分提示 |

## 5. 尚未验证范围（待 M1–M5 覆盖）

以下能力超出 M0 原型范围，**尚未验证**：

- Windows 平台构建与浏览器运行（归属 M5 跨平台基线）；
- 100 轮动态装卸内存泄漏压测与 3.0 RL30 资源基线（归属 M5）；
- `AdminShell` 6 种布局与 `ScreenShell` 1080p/4K 弹层矩阵（归属 M3）；
- 完整 `ActionDispatcher` 权限/高危确认卡绑定与 `ContextHub` 异步脱敏截断（归属 M1/M4）；
- 远程插件构建体积优化（当前 M0 远程插件含 fallback shared chunk，M2 正式插件模板将结合 `import: false` 裁剪远程包体积）。

相关架构决策见 [ADR-0003 M0 远程插件运行时标准](../decisions/ADR-0003-v3-m0-remote-plugin-runtime.md)。
