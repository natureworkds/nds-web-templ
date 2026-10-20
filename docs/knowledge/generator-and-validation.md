# 生成器、冷启动与分发验收的可复用经验

日期：2026-10-16；仅适用于当前固定版本。升级 Node/pnpm/create-quasar/CLI/Vite/UI 后重验。

1. create-quasar 5.0.32 的创建入口与参数以实际安装源码为准，不能把文档中其他版本的 --engine 传入。独立官方创建先跳过安装，overlay/补丁/锁文件就绪后才实际 frozen 安装。
2. pnpm exec 不保证 npm_execpath 存在。生成器使用自己依赖的 pnpm 10.29.2，并由 process.execPath 执行；不能凭 PATH 假设 NVS 的 pnpm.cmd 会用该 Node。当前 pnpm 包根解析到 manifest，不承诺 ./package.json 子路径可导出。
3. 不复制已验证锁图会让 caret 依赖漂移。初次输出要复用模板锁图并仅更新供给/删除生成器 importer；空索引和零迁移豁免必须重新生成。官方留下的 PostCSS/env 入口与 NDS overlay 不兼容时应删除，不能靠偶然的宿主依赖补齐。
4. 真正冷启动须每次清 .quasar 与 node_modules/.q-cache；混合首冷和热重启的中位数不能充当冷启动。根/子路径必须跑同一契约套件，page.goto 的路径须保留部署 base。
5. Ant 4.2.6 的整库 barrel re-export 全组件。当前 26 个实际 ESM 入口显式预构建，把相同含空格输出上的冷启动中位数从 15.50s 降至 9.85s（generator-true-cold-antd → antd-deep-import-cold）；不是移除 UI 功能。新深入口需同步清单，并检查首次懒加载没有触发重新优化/页面重置。
6. 样式从 lazy Table JS 导入曾把大块模块提升至首屏；改在选中库稳定入口引入样式后恢复预算。构建模块审计/实际生产请求 gzip 才能验证，不用总 chunk 体积或字符串搜索代替。
7. minified HTML 上贪婪 meta 正则曾导致同版本误通知；用 DOMParser 获取唯一 buildTime，并在真实 dist 中测“同版本安静/新版本提示”。
8. 简单 hook 配置不等于已安装。prepare/生成后安装时只认本工程 Git 根，遇自定义 core.hooksPath/未知 hook 不覆盖；CI 独立检查新增提交和 PR title，继承历史由明确 base 排除。

证据：tools/create、scripts/verify-generated-dev.mjs、scripts/measure-production.mjs、tests/commit-range.test.mjs、对应本地日志；最终结果见 ../verification/progress.md。官方：[Vite dependency options](https://vite.dev/config/dep-optimization-options)、[Quasar boot](https://quasar.dev/quasar-cli-vite/boot-files/)、[Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/)。

补丁文件的上下文空行带结构性标记空格。Git按patches/\*.patch仅关闭blank-at-eol检查；不strip/重写补丁，从而保留pnpm补丁摘要。依据：[Git whitespace属性](https://git-scm.com/docs/gitattributes#_whitespace)及本地cached diff检查。

## 2026-10-18：现有 Windows 环境的复验方法

先盘点 Scoop 安装路径、WSL 发行版、Docker 引擎、桌面工具的内置 CLI，不用 PATH 查不到推断软件未安装。沙箱内访问拒绝须与未安装分开；本次获准沙箱外检查后 Docker 和 OpenCode 均可用。

本机 Scoop Node 22.23.3、PATH pnpm 11.25.0 与基线不同；Windows 用工作区 Node 22.22.2，Linux 一次性容器安装 pnpm 10.29.2。旧 shims/pnpm.cmd 含旧用户绝对路径，不可直接复用。Linux 使用源码副本和自己的 node_modules，真实安装包须核对与 Windows 相同 SHA256。

默认 Windows TEMP 可能含 ADMINI~1 短路径，而 realpath 返回 Administrator 长路径；生成器规范化目标目录后，测试直接比较原始路径会失败。先前设置工作区 TEMP/TMP 仅为定位手段；后续已将测试预期路径基于 realpath(owned) 计算，Windows 默认 TEMP 与 Linux 均 4/4。生产路径/链接拒绝逻辑保持原样，不能通过删除安全断言来规避路径别名问题。

双 UI 浏览器检查共用 9527，必须串行。权限失败的测试进程可能仍占端口；先核对命令行和父子进程，只结束本次拥有的测试树，再重跑。原始错误与最终通过应分别标记。证据及适用版本见 [本轮验收](../verification/environment-20261018.md)；换机、升级工具或改检查器后重验。

Codex CLI 0.163.0-alpha.10.2 的 Windows 只读会话能读取中文文件，但 PowerShell 的文件 UTF-8 解码、控制台输出编码和受限语言模式是不同环节；只加 Get-Content -Encoding UTF8 不保证日志中文可读。构造 UTF8Encoding 或设置 Console.OutputEncoding 可能被限制；本次在不改个人设置的前提下，通过受支持的 UTF-8/转义输出恢复读取。原生加载验证必须检查实际读文件事件和最终内容，保留非终止错误；模型声称“已加载”和命令退出码 0 均不足以覆盖所有情景。证据见 [原生工具记录](../verification/native-tools-20261018.md)，模型/版本/权限变化后重验。
