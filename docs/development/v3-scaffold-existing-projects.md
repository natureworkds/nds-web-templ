# NDS v3 已生成工程的最小迁移指南

版本：V1.0；日期：2026-12-29。用途：已经使用历史 V3 生成器建立业务系统的维护者，选择性应用专项 S1/S2 修复，不覆盖已有业务。前提：先提交或备份自己的工作，确认现有候选和 Node/pnpm 版本；不要直接重新执行 scaffold 命令到原目录。

## 1. 完整应用：修复子路径预览

1. 从本模板取得 [preview.config.mjs](../../build/preview.config.mjs)，复制到既有应用的 build 目录。
2. 只调整该应用 package.json 的 preview 命令为 `vite preview --config build/preview.config.mjs`。Quasar 构建和 preview 使用同一个 VITE_BASE_URL（prod mode）。保留原 .env、应用 ID、业务插件 ID、菜单与服务配置。
3. 在应用根目录运行 `pnpm install --frozen-lockfile`、`pnpm typecheck`、`pnpm build`、`pnpm preview`。例如 /portal/ 部署，/portal/config.js 应返回 JavaScript，页面深链和刷新均可访问，不能把返回 HTML 的 200 当配置加载成功。
4. 旧版本也可暂时用 `pnpm preview --base /portal/`（替换为实际构建 base）。不要同时设不同 base。

## 2. 纯插件：修复组件类型与 CSS 清单

1. 为现有插件增加固定开发依赖 vue-tsc@3.2.8（不批量升级其他依赖），将 typecheck 调整为 `vue-tsc --noEmit`。TypeScript 依旧使用现有与候选相匹配的版本。
2. 在 src/vite-env.d.ts 写入 `/// <reference types="vite/client" />`，tsconfig include 包含 src/**/*.ts、src/**/*.vue、src/**/*.d.ts。不要添加把全部 .vue 声明为 any 的 shim。现有组件正例、故意填错属性及缺少模块负例需实际类型验证。
3. 将 [共享 manifest helper](../../build/scripts/plugin-manifest.mjs) 放入现有插件 scripts，原 emitter 调用 emitPluginManifest，显式传入原插件 id、version、outDir、rawBase、requiredHostCapabilities、shells，保留现有路径和 ABI。不得把未生成的 CSS 虚构进 manifest。
4. 保留原业务组件、权限、动作、路由和生产入口，不强行替换为示例。确实需要本地交互时，可参考由新版本 scaffold:plugin 在另外一个空目录生成的 playground；仅使用开发 mock，生产入口与 playground 分离。

## 3. 验收与回退

改动依赖后由项目维护者审查自己的 lock diff，再进行冻结安装、类型、生产构建。实际部署与可信宿主联调，并检查相对/绝对资源地址、CSS 计算样式、动作、卸载、失败回退和浏览器错误。开发调试成功不能替代权限与真实宿主验证。

任何原有功能回归失败时，回到此前独立提交及其对应的 lock/候选，禁止在当前业务工作区执行破坏性重置。真实 IAM、生产 CDN 和私服发布仍需要各自的验收及授权。
