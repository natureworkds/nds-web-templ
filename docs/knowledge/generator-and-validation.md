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
