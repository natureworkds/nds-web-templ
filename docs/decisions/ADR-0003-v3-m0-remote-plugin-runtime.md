# ADR-0003：3.0 远程插件热插拔采用 Vite Module Federation 及容器命名规范

## 修订记录

| 版本 | 日期 | 修订内容 |
| --- | --- | --- |
| v1.0 | 2026-12-19 | 基于 M0 生产级原型实测结果，正式锁定 Vite Module Federation 为 3.0 唯一远程插件运行时标准。 |

## 状态

已采纳（2026-12-19 · M0 实测签收基线）

## 背景

`nds-web-templ 3.0` 要求实现“宿主免重构建热插拔远程插件”，并同时保证 `vue`、`pinia`、`vue-router`、`tdesign-vue-next`、`@nds/plugin-sdk` 在宿主与插件间严格共享单例。在 M0 启动前，最大的技术不确定性在于 `@module-federation/vite` 是否兼容仓库现有的 `@quasar/app-vite@3.10.2`（Vite `8.3.4` / Rolldown）。按架构方案 R01 规定，需在 M0 实测验证，若不可控则受控回退至 Remote ESM，且严禁同时维护两套运行时。

## 决策

1. **锁定单一运行时标准**：正式采用 **Vite Module Federation**（`@module-federation/vite@1.26.1` + `@module-federation/runtime@2.9.7`），不触发 Remote ESM 回退，也不并行维护第二套远程加载运行时。
2. **锁定版本限定容器命名规范**：所有远程插件构建时必须使用 `<normalized_plugin_id>__v<normalized_version>` 作为 Module Federation 容器 `name`（如 `nds_plugin_map__v1_1_0`），并通过 `manifest.json` 的 `remoteName` 字段显式声明、统一暴露 `./plugin`。
3. **锁定共享单例边界与 AI 懒加载隔离**：
   - 宿主 `shared` 仅包含 `vue`、`pinia`、`vue-router`、`tdesign-vue-next`、`@nds/plugin-sdk`（均显式设置 `singleton: true`）。
   - `@tdesign-vue-next/chat` **禁止**加入 Module Federation `shared` 列表，由宿主 `src/ai/engine.ts` 独占动态 `import()` 懒加载，防止首屏 `hostInit` 提前拉取聊天引擎与 Markdown/Mermaid 依赖。
4. **双键资源归属约束**：宿主 `PluginHost` 维护的所有资源句柄表（路由、动作、槽位 `slotOwners`、`<link>` 样式表与 `onDispose`）必须按 `(pluginId, instanceId)` 双键校验，确保热更新原子切换后旧实例异步清理不会误删新实例资源。

## 依据与实测证据

完整实测命令、版本矩阵、三组生产包单例对比与宿主产物 SHA-256 不变证据见 [M0 生产级热插拔原型实测报告](../verification/v3-m0-hotplug-prototype-20261219.md)。

## 影响与失效条件

- **正向影响**：宿主 C 产出一经构建即可现场免重构建热更新/装卸任意版本远程插件，且天然支持 Shadow Staging 与失败保旧实例。
- **失效重验条件**：当升级 `@quasar/app-vite`、`vite` 主版本或 `@module-federation/vite` 主版本时，必须重跑 M0 等效单例与热切换验证套件。
