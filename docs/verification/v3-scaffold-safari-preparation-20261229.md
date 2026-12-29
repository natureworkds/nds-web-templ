# S5-03 macOS/Safari 原生补验准备（阶段记录）

版本 v1.0 · 2026-12-29。目标：补齐既有原生矩阵在 Darwin 端只自动运行 Chrome 的实际覆盖缺口。**本记录不是 macOS 已验收证明。** 现有里程碑仍为 23/27；真实 macOS 不在当前连接设备列表。

## 1. 测试路径与边界

- 将 Node 22.22.2、pnpm 10.29.2、完整 v3 候选和原证据冻结；在独立中文/空格目录完成根 frozen install 和 `packages:check`，不得修改用户已有工程或全局工具链。
- 先用既有 [原生矩阵](../../tests/native-scaffold-matrix.mjs) 完成 macOS Chrome 全量实际测试：三产品、冷/热安装、类型与生产构建、深链、HMR、AE、纯插件与装卸及完整产物摘要。
- 新增 [Safari 原生驱动](../../tests/safari-native-driver.mjs) 和 [Safari 探针](../../tests/native-safari-probe.mjs)：使用 macOS 内置 `/usr/bin/safaridriver`、W3C WebDriver HTTP，仅连接本机回环端口；严格校验 Darwin、Safari 能力及浏览器 UA，不把 Playwright WebKit 或 Linux Chrome 当作 Safari。无新 SDK 或运行时依赖，不改业务源码或冻结候选。
- 探针复用三产品实际原生生成工程和不可变生产基线。检查真实 preview config.js MIME、深链与刷新、Screen 无 Admin Studio、真实 dev CSS/代码 HMR、通过 Vite 代理访问合成 AE Mock（每产品两次，相同授权头），开发 HTML 的提前错误记录器及源文件恢复。生产 host/remote 全文件 SHA 不变。
- W3C WebDriver 不提供可靠的通用页面首次启动 console 事件流；**Safari 原生 preview 初始控制台还需单独检查**。剩余 Safari 纯插件 playground SFC/样式 HMR、计数/模拟动作、App+Plugin 四类拒绝、样式/SVG/跨域动作、卸载清理与无凭据通过实际 Safari 补验后方可完成 S5-03。不能用 Chrome 的结果为 Safari 补齐这些断言。
- 原生 Safari WebDriver 需要该 Mac 的用户启用 Safari 的开发者设置中 Allow remote automation（允许远程自动化）。不自动改用户安全设置，不要求禁用 CORS、证书或其他浏览器安全检查。

参考官方 [Apple 启用 WebDriver](https://developer.apple.com/documentation/safari-developer-tools/macos-enabling-webdriver)、[Safari WebDriver](https://developer.apple.com/documentation/safari-developer-tools/webdriver)、[W3C WebDriver](https://www.w3.org/TR/webdriver1/)。

## 2. macOS 运行步骤（在独立源码检出根目录，真实 Mac 到位后执行）

候选 ZIP 解压后保留 `candidate/` 和原始 `original-v9-evidence.tsv`。先核对远端 2cefb1ac 与本次测试专用增量，根目录执行以下命令。环境变量中的路径必须换为实际绝对路径；`NDS_TEST_PNPM` 必须指固定 pnpm 的 JS CLI（不使用 shell 包装器）。

```sh
node -v   # v22.22.2
pnpm -v   # 10.29.2
sw_vers
uname -m
/usr/bin/safaridriver --version
pnpm install --frozen-lockfile
pnpm packages:check /path/to/candidate /path/to/original-v9-evidence.tsv
pnpm check:governance
pnpm exec node --test tests/safari-native-driver.test.mjs

export NDS_PACKAGE_CANDIDATE="/path/to/candidate"
export NDS_NATIVE_EXPECT_PLATFORM=darwin
export NDS_NATIVE_WORK="/isolated/new Mac work"
export NDS_TEST_PNPM="/path/to/pnpm/bin/pnpm.cjs"
# 目录须全新，不能指向已有工程。
pnpm test:scaffold:native

# 使用同一 Chrome 原生矩阵中真实生成的产物，新增 Safari 证明目录。
export NDS_GENERATED_MATRIX_DIR="$NDS_NATIVE_WORK/生成工程 matrix"
export NDS_SAFARI_PROOF_DIR="/isolated/new Safari proof"
unset NDS_SAFARI_PREP_TEST
pnpm exec node tests/native-safari-probe.mjs
```

Safari 证明必须包含 `nativeSafari:true`、`complete:true`、真实浏览器版本、三产品结果与全 SHA 证明；保留失败原始日志。不在 Mac 上运行且不满足能力/UA/实际结果时，一律不得登记原生通过。随后逐项补齐前述手工或继续自动化 Safari 断言，记录版本、证据及异常，不关闭测试断言掩盖失败。

## 3. 目前可实际执行的独立复核

Linux 准备模式只复验测试流程（`NDS_SAFARI_PREP_TEST=chromium`）；JSON 明确 `nativeSafari:false`、`preparationOnly:true`。旧 Linux fixture 缺少后续原生全远程摘要字段，准备模式只测远程前后字节，真正 Safari 必须读完整原生基线，绝不放宽。

单独测试 WebDriver HTTP 传输、错误返回与非 Mac 拒绝。初次 Linux 准备运行因历史 fixture 缺 remoteFiles 字段在浏览器前阻断，保留事实；限定为仅准备模式测远程前后字节，真实 Safari 缺字段继续拒绝。实际复验后再登记证据。本记录不会增加总任务通过项；S6-01/02/03 仍依赖真实 macOS 的 S5-03。

2026-12-29 实际准备复验：Node 22.22.2、Linux x64、Chromium 158.0.8127.0。WebDriver 传输/错误以及非 Mac 拒绝 2/2 单测通过；非 Darwin 原生入口拒绝。三类实际生成工程的 preview MIME/深链/刷新、Screen 隔离、CSS/代码 HMR、合成 AE 共6次、零 dev 观测错误、开发索引恢复、host/remote SHA 前后不变。见 [实际准备证据](./v3-scaffold-safari-preparation-20261229/linux-preparation-final.json)、[驱动单测](./v3-scaffold-safari-preparation-20261229/driver-unit.txt)、[初始部分结果](./v3-scaffold-safari-preparation-20261229/initial-partial.json)。早期 HMR 完整刷新使后置监听器消失，明确不视为零错误；最终改为只在隔离 dev HTML 前置监听并跨刷新保留，恢复文件后复验通过。完整 v3 候选再次校验通过、治理通过。未启动真实 Safari、未修改产品源码，未改变 23/27 结论。
