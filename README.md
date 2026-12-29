# NDS Web Template 3.0

## 修订记录

| 版本 | 日期 | 修订内容 |
| --- | --- | --- |
| v3.7 | 2026-12-29 | macOS 原生 Chrome/Safari 及最终统一质量门禁通过，V2.2 最终本地验收版和三平台证据；真实 IAM 与正式发行仍待验。 |
| v3.6 | 2026-12-29 | 生成器专项 V2.2 使用与开发手册、交互图解及完整实践材料纳入专项源码分支；原生 macOS 与最终门禁待验。 |
| v3.5 | 2026-12-28 | M4-03 本地验收完成；真实 IAM 联调按项目负责人决定暂缓，明确发布边界。 |
| v3.4 | 2026-12-28 | 新增独立 Access 与宿主授权路由；缺少 access 配置默认关闭。 |
| v3.3 | 2026-12-26 | 主题文件和编辑事务职责拆分，导入草稿确认与工具条扩展。 |
| v3.2 | 2026-12-24 | 对齐官方 Web 主题生成器 1.3.0，全量五类参数、v2配置与双CSS导出。 |
| v3.1 | 2026-12-24 | 增加 Admin 主题工作室与大屏主题边界。 |
| v3.0 | 2026-12-20 | 全新升级至 3.0.0：全面收敛至 TDesign + 纯 Less + 显式模块化路由 + Vite Module Federation 热插拔 + AI 原生运行时；同步 M0–M5 macOS 实测基线与 Windows 待验交接边界。 |

## 1. 项目定位与前提

`nds-web-templ 3.0` 是基于 **Quasar (`@quasar/app-vite`) + Vue 3.5 + Pinia + Vue Router 5 + TDesign (`tdesign-vue-next` / `@tdesign-vue-next/chat`) + `nds-request-api-ae`** 全新建设的 AI 原生插件化前端基座：

- **单一 UI 与纯样式体系**：全面使用 `tdesign-vue-next@1.21.1` 与 Less + CSS Variables（`--td-*` / `--nds-*`），彻底移除 2.x 双 UI、SCSS 与隐式路由生成；
- **同底座多 Shell 与 6 种导航布局**：内置 `AdminShell`（`side` / `top` / `mix` / `dual-column` / `mix-vertical` / `mix-horizontal` 6 种布局）、`ScreenShell`（`scale` / `fluid-hud` 双模式暗色大屏壳）与 `BlankShell`；
- **独立插件生态与免重构建热插拔**：基于 `@nds/plugin-sdk` 与 Vite Module Federation（[ADR-0003](docs/decisions/ADR-0003-v3-m0-remote-plugin-runtime.md)），支持同一业务入口（`src/features/<domain>/` + `src/plugin-export.ts`）以独立应用、静态组装、运行期远程热插拔三种方式运行；
- **工业级 AI 原生运行时**：内置独立于聊天引擎的 `ActionDispatcher`（高危人工确认票据绑定与 `callId` 幂等去重）、`ContextHub`（300ms 异步取消与自动脱敏截断）、`BlockRegistry`（白名单卡片防越权与卸载占位降级）及宿主独占懒加载 `ChatEngine` 适配层。

环境要求：Node `^22.22.0`（实测 `22.22.2`）、pnpm `>=10.29.2`。

## 2. 快速开始（仓库根目录执行）

```sh
pnpm install --frozen-lockfile
pnpm dev                 # 启动开发服务 (http://127.0.0.1:9527)
pnpm typecheck:sdk       # 校验 @nds/plugin-sdk --strict 正反例
pnpm typecheck           # 全仓 vue-tsc 类型检查
pnpm test:unit           # 运行单元测试
pnpm build               # 构建独立部署 SPA (dist/spa)
pnpm build:plugin        # 构建远程热插拔插件包与 manifest.json (dist/plugin)
pnpm check:governance    # 仓库目录政策、文件行数与文档链接硬门禁
```

### 授权配置（M4）

模板演示的 public/config.js 明确设置 `access: { mode: 'demo' }`，仅用于合成用户和样例功能。旧部署如果缺少 access 字段，默认不开放业务路由；真实系统应接入受管 AE AuthAdapter，不能将演示模式作为生产认证。菜单、直接路径和操作码是独立授权维度；见[独立 Access 授权契约](docs/knowledge/v3-access-contract.md)。**实际 IAM 联调尚未完成，自 2026-12-28 暂缓。** 当前只完成本地受控模拟授权与操作/数据拒绝链验证（M4-03），并非真实后端鉴权或生产授权通过。M4-04 与 G4 未验收（累计 28/30）。恢复联调时参见[真实 IAM 联调准备清单](docs/development/v3-iam-integration-checklist.md)。

### 中后台主题设计

通用 Admin Shell 与内部路由、语义资源 ID 的 iframe/外链接入，见 [Shell 与可信导航配置](docs/knowledge/v3-shell-admin.md)。

主题资源默认随包本地加载。部署方可以通过 `config.js` 中的 `assetPolicy` 选择版本化远程资源；仅允许受控来源、校验及作用域内加载，失败回退本地。配置与独立消费者见 [主题资源加载指南](docs/knowledge/v3-theme-assets.md)。

底部官方主题工具条提供默认/腾讯云推荐主题及「主参数调节」：调整色彩（含中性色及功能色全部色阶）、字体、圆角、阴影和尺寸时即时预览；保存后才写入当前用户配置。右侧编辑器仅保留撤销、保存与状态提示；底部「主题文件」统一导入/导出 JSON、通用官方 theme.css 与 NDS Admin 专用 CSS。导出遵循当前已保存/预览状态；导入已有未保存草稿时先确认，保存才落盘。大屏不继承 Admin 自定义主题，也不加载编辑器。构建时通过 VITE_NDS_PRODUCT_KIND=hybrid|admin|screen 选择产品形态（默认 hybrid）；生成新应用时使用 scaffold:app 的 --product-kind admin|screen|hybrid 参数。详见 [官方主题对照整改与验收](docs/tasks/v3-theme-official-parity-20261224.md) 与 [主题文件和编辑事务](docs/tasks/v3-theme-file-workflow-20261226.md)。

## 3. 自动化验收与 3.0 脚手架

```sh
# 浏览器端到端验收（默认使用本机 Chrome，可用 NDS_TEST_CHANNEL 指定通道）
pnpm test:m1:e2e             # M1: 首屏、深链接刷新、配置错误阻断与 AI 首屏零加载
pnpm test:m2:e2e             # M2: 拓扑装配、跨模块动作调度与免重建远程热插拔
pnpm test:m3:e2e             # M3: 6 种布局、跨 Shell 状态保持、1080p/4K 弹层矩阵与活跃卸载
pnpm test:m4:e2e             # M4: ContextHub 脱敏、卡片越权阻断、高危确认卡与卸载占位
pnpm test:theme:studio      # 官方主题功能及四态根Token对照
pnpm test:theme:stability   # 六布局、主题和大屏隔离
pnpm test:m5:stress:ci       # M5 CI: 20 轮动态装卸压测
pnpm test:m5:stress:release  # M5 发版前: 10 轮预热 + 100 轮动态装卸无内存泄漏压测

# 3.0 脚手架：一键创建独立插件或新应用骨架
pnpm scaffold:plugin --dir ../nds-plugin-demo --id demo-gis --version 1.0.0 --title "GIS 插件" --candidate-dir /path/to/verified-candidate
pnpm scaffold:app --dir ../my-portal --name my-portal --base-path /portal --candidate-dir /path/to/verified-candidate
```

`pnpm release:prepare` 只生成 core-only 公共包候选；维护者用 `pnpm scaffold:lock-candidate` 将经过真实冻结/消费验证的 app/plugin 锁绑定到同一原始归档，生成完整封装。普通消费者直接使用完整24文件候选，首次即 `pnpm install --frozen-lockfile`。具体流程见 [V3 生成器指南](docs/development/generator.md)。未发布候选不尝试 registry、不复制公共源码。

## 4. 验收状态与尚未验证边界

- **已验证（macOS arm64 · Node 22.22.2 · Chrome）**：M0–M5 全量 11 项门禁均已实测通过（含 100 轮动态装卸堆内存净增仅 `0.46 MiB`），详细证据见：
  - [M0 热插拔原型实测](docs/verification/v3-m0-hotplug-prototype-20261219.md) 与 [ADR-0003](docs/decisions/ADR-0003-v3-m0-remote-plugin-runtime.md)
  - [M1 契约与宿主实测](docs/verification/v3-m1-sdk-and-host-20261219.md)
  - [M2 App-as-a-Plugin 与事务装卸实测](docs/verification/v3-m2-app-as-a-plugin-20261220.md)
  - [M3 多 Shell 与 6 布局实测](docs/verification/v3-m3-multi-shell-and-layouts-20261220.md)
  - [M4 AI 安全链联合验收](docs/verification/v3-m4-ai-runtime-security-20261220.md)
  - [M5 发布基线与 100 轮压测报告](docs/verification/v3-m5-release-baseline-20261220.md)
- **最新 Monorepo 候选（Linux 云端、v9）**：本地 M4-03 已验收，44/44 最终门禁、95 单测、6 个独立生成工程及 100 轮压测通过，见 [M4-03 验收报告](docs/verification/v3-monorepo-m4-access-operations-20261228.md)。旧 macOS 基线不能替代当前候选的原生平台验收。
- **生成器专项（完整v3候选，Linux + 原生 Windows/macOS）**：原44/44、额外9、冷/热15；三平台实际浏览器、九独立工程、六路径、Windows Chrome159/Edge159、Mac Chrome159/Safari27.3、独立包诊断；最终统一本地入口18/18、双插件100轮净增2.15MiB（<4MiB）；见 [最终验收报告](docs/verification/v3-scaffold-final-20261229.md) 与 [Mac原生验收](docs/verification/v3-scaffold-s5-macos-20261229.md)。生成器专项27/27限于本地及原生实际验收，不是生产 IAM 或发行验证。
- **尚未验证**：真实 IAM 联调（已明确暂缓）、企业生产操作与数据权限、M4-04/G4；真实托管 CI 与实际 registry/CDN 生产发布。不将 Git 源码分支推送作为生产发布或最终验收证明。

## 5. 文档与协作入口

- 智能体工作约定：[AGENTS.md](AGENTS.md)
- 目录与业务编码规范：[docs/development/directory-guide.md](docs/development/directory-guide.md)
- V2.2 使用与开发手册、架构图解、源码地图与完整实践材料：[docs/development/v3-handbook-v2.2/README.md](docs/development/v3-handbook-v2.2/README.md)
- 独立框架接入与开发实践：[docs/development/v3-framework-consumer-guide.md](docs/development/v3-framework-consumer-guide.md)
- 当前实施状态：[docs/tasks/current.md](docs/tasks/current.md)
- 知识与架构决策：[docs/knowledge/index.md](docs/knowledge/index.md)、[docs/decisions/index.md](docs/decisions/index.md)
- 许可证与来源归属：[LICENSE](LICENSE)（继承上游 MIT 许可证与原作者归属）
