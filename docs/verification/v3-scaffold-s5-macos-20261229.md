# S5-03 macOS 原生补验报告（2026-12-29）

版本 v1.0。**S5-03 通过，24/27（88.9%）。** S6 最终综合回归、手册与交付依赖本记录，尚未宣称 27/27。真实 IAM M4-04/G4 暂缓；未执行正式 registry 发布或托管 CI。

## 实际环境与候选身份

MacBook Pro，macOS 27.3 26C62 arm64，原生 Chrome159.0.8154.113、Safari 27.3（Apple safaridriver 自带 22626.1.17.11.6）。固定 Node22.22.2、隔离 pnpm10.29.2，用户默认 Node25.6/pnpm10.29.3 不变。独立源码检出 2cefb1ac 后 fast-forward 经验证的 d9420216；本轮只修改 Safari 测试工具/测试文件及验收记录，产品 src/packages、生成器 tools、发布 scripts 不改。冻结 ZIP SHA 10c48b93dd78076402a600f1a583198c917efd25cbcbe7a2f30377f05cb333fe，原十包、24文件、双锁不变；实际 packages:check valid/evidenceVerified=true、10 packages/full-scaffold。

## 实际通过范围

- 独立中文/空格路径根首次冻结安装 933 依赖；三产品（Admin /、Hybrid /portal/、Screen /）各真实冻结首装、热离线、锁字节/安装验证、类型、SPA 与 remote 构建；独立纯插件同样验证。Chrome 原生完整入口退出 0。
- Chrome 和原生 Safari 各三产品的真实预览 config.js MIME、深链与刷新、开发 CSS/代码 HMR、合成 AE 每产品两次，共12次；Screen 无 Admin/Studio；产物完整 host/remote SHA 前后不变。
- Safari 实际 capabilities browserName=Safari、platformName=macOS、useSimulator=false，真实 UA。直连 preview 之外，使用仅注入错误观察器的回环转发实际 preview HTML 响应；JS/CSS/图标等生产文件保持原字节，启动/深链/刷新零观察错误。Dev 独立 fixture 的 HTML、CSS、业务 TS 恢复。Chrome 原始 pageErrors=[]。
- 两浏览器纯插件实际 SFC、点击、mock action、CSS/Vue HMR、计数状态保留、生产不含 playground 且原字节不变；两浏览器应用+纯插件真实互装，4个拒绝分支、3px 样式、24px SVG、typed ping、卸载/路由/动作/样式清理、无跨域凭据。
- Safari 1280px 桌面互装三次连续稳定通过，800px 窄屏额外真实鼠标移出浮层后互装通过；Chrome 两项最终重复验证通过。没有强制 JS 点击；原生 W3C click，收集几何稳定、真实事件命中及 isTrusted=true。
- 根类型、97/97 单测、10/10 治理、9/9 发布策略；独立生成器+Safari transport 8/9 通过，1项跳过是专门在非 Darwin 上验证拒绝启动的断言，原生 Mac 不适用。

证据：[机器可读汇总](./v3-scaffold-s5-macos-20261229/summary.json)、[Safari 三产品](./v3-scaffold-s5-macos-20261229/safari-preview-dev.json)、[Chrome Admin](./v3-scaffold-s5-macos-20261229/chrome-E-preview-dev.json)、[Chrome Hybrid](./v3-scaffold-s5-macos-20261229/chrome-B-preview-dev.json)、[Chrome Screen](./v3-scaffold-s5-macos-20261229/chrome-G-preview-dev.json)、[Safari 纯插件](./v3-scaffold-s5-macos-20261229/safari-pure-playground.json)、[Chrome 纯插件](./v3-scaffold-s5-macos-20261229/chrome-pure-playground.json)、[Safari 窄屏](./v3-scaffold-s5-macos-20261229/safari-native-app-pure-compact-stable.txt)。

## 初次异常与修复复验（原始失败不删除）

1. 初次候选校验误排在依赖安装前，缺少 yaml；保留失败，实际冻结安装后原候选校验通过，未改测试断言。
2. Safari 默认 800×539 进入紧凑菜单，插件内容点击被菜单覆盖（hit SPAN t-menu__content）。桌面矩阵明确设置与 Playwright 同级 1280px；另在真实800px使用 Safari 原生鼠标移出菜单后完整复验，同一原断言通过。不修改 Shell 或放宽产品断言。
3. 桌面菜单过渡中偶现元素不可交互或路由未切换，保留初始日志；Safari adapter 配置真实 hit-test 连续稳定等待并确认 trusted 点击事件到达目标。三次连续完整互装通过，窄屏和纯插件复验通过，Chrome 重复验证通过。
4. 一次诊断命令漏固定 pnpm CLI 参数，纯插件前置拒绝；使用已核验固定工具链重新实际复验成功。
5. 独立 Safari 驱动未替代 Chrome 流程；所有测试修改限定测试文件，无新的产品依赖。完整原始证据单独归档，正式 IAM/registry/生产 CDN 不因本地验证推断通过。
