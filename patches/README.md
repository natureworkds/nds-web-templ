# 补丁说明：Quasar 扩展资源路径

本目录保存对**第三方依赖源码**的最小修正，让相同版本的依赖在本工程中按已验证方式工作。当前只有 [@quasar\_\_app-vite@3.10.2.patch](@quasar__app-vite@3.10.2.patch)。新手正常安装工程即可应用，不需要手工执行 git apply，也不要直接修改 node_modules。

## 1. 修复对象与问题

| 项目             | 当前内容                                                                           |
| ---------------- | ---------------------------------------------------------------------------------- |
| 依赖             | @quasar/app-vite，固定 3.10.2；这是 Quasar CLI 的 Vite 构建工具                    |
| 修改文件         | 该依赖的 lib/quasar-config-file.js                                                 |
| 修改函数         | resolveAppExtensionAssets                                                          |
| 触发场景         | 应用扩展向 Quasar 配置追加以 ~ 开头的包内资源路径，工具把它解析为 Windows 绝对路径 |
| 本工程的实际入口 | 请求扩展追加 src/runtime/boot.register.ts，由 Quasar 生成应用入口后导入            |
| 修复方式         | 将解析后的路径中每个反斜杠转换为正斜杠，再写回配置                                 |

Windows 文件路径通常含反斜杠。Quasar 的资源解析函数把包内路径解析为绝对路径后，后续模板会把它放入生成的 JavaScript 导入语句。反斜杠在 JavaScript 字符串中有转义含义，例如反斜杠加 t、r、b 会被解释为制表、回车、退格。路径若按原样写入，可能变成错误的导入地址，表现为扩展 boot 无法解析、开发启动或构建失败。

例如，示意路径 `C:\temp\app\node_modules\some-extension\boot.js` 应以 `C:/temp/app/node_modules/some-extension/boot.js` 进入生成代码。这里只演示分隔符，不是要求把工程安装到这个目录。

## 2. 补丁究竟改了什么

核心修正只有一处路径转换：

```js
const posixPath = resolvedPath.replaceAll('\\', '/');
```

随后，字符串形式的资源使用转换后的路径；对象形式的资源保留原有其他字段，仅替换 path。原有的 ~ 标记也保留。完整上下文以补丁文件为准。

这个函数处理扩展新增的 css、boot、ssr.middlewares 资源；因此代码作用范围不只覆盖 boot。本工程实际依赖的是请求扩展 boot 的路径。Linux 本来使用正斜杠时，该转换不改变路径。当前项目没有通过此补丁验收 SSR 功能，不能把函数覆盖范围当成 SSR 支持结论。

## 3. 怎样自动进入工程

需要同时保留以下三部分：

1. patches 中的补丁文件：描述依赖源码的增删行。
2. 根 [pnpm-workspace.yaml](../pnpm-workspace.yaml)：声明哪个依赖版本使用哪个补丁。
3. 根 [pnpm-lock.yaml](../pnpm-lock.yaml)：记录补丁路径、内容摘要和带 patch_hash 的依赖解析结果。

本仓库的注册内容是：

```yaml
patchedDependencies:
  '@quasar/app-vite@3.10.2': patches/@quasar__app-vite@3.10.2.patch
```

这里的包名和 3.10.2 版本是精确匹配。只把文件放进 patches 而不注册，不会因此自动应用；只复制配置而丢失补丁文件，也不是完整的安装输入。pnpm 的注册机制见 [10.x 官方说明](https://pnpm.io/10.x/cli/patch#patcheddependencies)。

实际执行链是：

```text
pnpm install --frozen-lockfile
  → 读取依赖、workspace 补丁配置与锁文件
  → 安装使用该补丁的 @quasar/app-vite@3.10.2
  → 安装生命周期执行 Quasar prepare
  → dev/build 使用已修正的资源解析函数
  → 扩展追加的 boot 路径经转换后进入生成的 client-entry.js
```

pnpm 管理带补丁的依赖安装结果；项目代码通过正常依赖解析使用它。不要手工拼接 .pnpm 内部目录名。补丁的应用不是某个业务页面 import 的动作，也不是浏览器启动后再修改依赖文件。

根 package.json 中 postinstall 执行 quasar prepare，prepare 还会准备本地提交钩子；没有自定义“手工打补丁”的 postinstall 脚本。真正应用补丁的是 pnpm 的 patchedDependencies 机制。

### 新业务工程怎样继承

本仓库 tools/create/overlay.mjs 会复制 patches、pnpm-workspace.yaml 与锁文件；tools/create/index.mjs 先针对新工程的候选包来源更新锁文件，再按选项执行 frozen 安装。因此生成后的工程有自己的补丁配置与文件，不需要通过相对路径读取模板仓库。

选择 --no-install 时，生成器不会完成实际依赖安装，不能把它记作补丁已在该新工程执行通过。若自行复制骨架，也必须一起带上上述三部分，不能只复制 src。

## 4. 日常安装与只读确认

前提：Node 22.22.2、pnpm 10.29.2，以及完整锁文件与候选包来源。工作目录是本仓库根目录。

```powershell
node --version
pnpm --version
pnpm install --frozen-lockfile
pnpm exec quasar prepare --silent
pnpm build
```

预期：版本符合前提，安装及 prepare/build 成功；依赖源码包含 posixPath 转换，生成入口中的扩展路径使用正斜杠。安装日志没有单独打印补丁名称，不足以判断补丁失效；应检查真实依赖内容。

以下 PowerShell 命令只读检查**当前安装**的版本和修复标记，不安装、不修改文件：

```powershell
@'
const fs = require('node:fs');
const path = require('node:path');
const manifest = require.resolve('@quasar/app-vite/package.json');
const pkg = JSON.parse(fs.readFileSync(manifest, 'utf8'));
const file = path.join(path.dirname(manifest), 'lib/quasar-config-file.js');
const code = fs.readFileSync(file, 'utf8');
if (pkg.version !== '3.10.2' || !code.includes('const posixPath = resolvedPath.replaceAll')) {
  throw new Error('版本不符或未发现当前补丁，请核对依赖安装与补丁配置');
}
console.log('已发现 3.10.2 路径修复；仍需实际 prepare/build 验证行为');
console.log(file);
'@ | node --input-type=commonjs
```

如版本不存在，先检查是否在本仓库根目录、是否完成正确安装。检查标记存在只证明安装文件含修复，不能替代真实扩展、Windows 路径及浏览器验证。

## 5. 报错时从哪里查

| 现象                   | 检查顺序                                                                                       |
| ---------------------- | ---------------------------------------------------------------------------------------------- |
| 找不到补丁文件         | 根目录是否正确；补丁是否随仓库取得；workspace 中路径是否拼写一致                               |
| 无法应用补丁           | 实际 app-vite 版本、补丁上下文是否匹配；是否误改补丁结构或换了依赖版本                         |
| frozen 安装拒绝        | 依赖声明、补丁内容与锁文件是否同步；不要为了通过而直接删锁文件                                 |
| 安装成功但仍有错误路径 | 用上面的命令确认实际解析到哪个包；检查当前生成入口中的扩展导入，不只看历史产物                 |
| prepare/build 仍失败   | 保留首次完整错误；路径问题、业务代码、类型或配置错误分别定位，不能假定本补丁能修复所有构建错误 |

补丁是 unified diff：以 +、-、空格开头的行分别有结构含义。不要让格式化工具重写它；.gitattributes 对 patches/\*.patch 的行尾空白例外用于保留合法上下文空格，不代表可忽略补丁应用失败。

## 6. 升级、修改与撤除

普通开发不需要重新生成补丁。需要维护时，在独立变更中进行：

1. 固定实际目标版本，阅读新版资源解析实现，确认问题是否仍可复现。上游版本号变大不能单独证明已修复。
2. 同版本修改可用 pnpm patch @quasar/app-vite@3.10.2，按输出修改临时副本，再用 pnpm patch-commit 加该临时目录生成/登记补丁。命令流程见 [patch](https://pnpm.io/10.x/cli/patch) 与 [patch-commit](https://pnpm.io/10.x/cli/patch-commit) 官方说明；不要把 node_modules 当长期编辑入口。
3. 有意更新补丁或版本后，使用固定 pnpm 更新锁文件，例如 pnpm install --no-frozen-lockfile；审阅补丁、workspace、package.json 与锁文件的完整 diff，然后再执行 frozen 安装验证。此维护步骤不替代日常 frozen 安装。
4. 验证 Windows 与 Linux，真实扩展 boot、开发/生产构建、两套 UI，以及新生成业务工程；必须覆盖含空格等实际安装路径。升级影响分发时同步验证实际候选包。
5. 只有等效修复有源码证据且撤补丁后的矩阵通过，才删除补丁文件及对应 patchedDependencies 项，并重新生成锁文件。不能只删其中一项，也不能开启忽略补丁失败来绕过问题。
6. 更新本文及验收记录。不要因当前依赖改了版本，就把旧补丁文件改名后认定兼容。

## 7. 本次核验与证据边界

2026-10-18 本次实际进行了只读核对：workspace 登记与锁文件一致；补丁文件 SHA-256 为 c4b94b81c5031a97837a083f69476a83df62eda25e262ae6336b53daa35e4f36；当前安装的 3.10.2 源码存在转换语句；既有 .quasar/prod-spa/client-entry.js 中扩展 boot 导入使用正斜杠。

本次为补丁说明补写，没有重新安装、prepare/build 或重跑 Windows/Linux 产品验收。既有实际验收见 [Windows 摘要](../docs/verification/acceptance-windows.json) 与 [Linux 摘要](../docs/verification/acceptance-linux.json)。这些记录验证过当时的完整候选，不能据此宣称所有未来版本或 SSR 都通过。

文中的只读命令本次已实际执行通过，五个仓库内链接目标均存在，补丁文件摘要保持不变。生成器 overlay 的针对性测试 1/1 通过：新工程会保留修复机制说明，并使用自己的待验状态，移除模板的历史验收链接与结论。

项目依据：本补丁、pnpm-workspace.yaml、pnpm-lock.yaml、package.json、tools/create/overlay.mjs、tools/create/index.mjs，以及安装依赖中的 lib/quasar-config-file.js 与 templates/entry/client-entry.js。本文不宣称上游已经接受或发布了这个修复；升级后必须重新核验。

2026-10-18 上游补验：最新稳定版 3.10.3 的问题文件与 3.10.2 完全相同，受控 Windows 路径复现仍失败；本次保留当前版本与补丁。下载校验、源码比较及验证边界见 [上游核验记录](../docs/verification/app-vite-upstream-20261018.md)。
