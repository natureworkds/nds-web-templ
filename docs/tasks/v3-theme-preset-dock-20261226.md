# 官方推荐主题面板视觉与交互对齐

版本 v1.0 · 2026-12-26 · 已推送基线 `7c70f326fbcf87cf4806e6c0544673dcd92a8523`。

## 问题与证据

从底部调色盘打开「官方推荐」。使用 Linux x64、Node 22.22.2、pnpm 10.29.2、Chrome Headless Shell 156.0.8078.4，在 1920×1080 CSS 像素下先构建基线，再用两套预设的明暗模式逐项测量。参照 [官方发行包 @tdesign/theme-generator 1.3.0](https://registry.npmjs.org/@tdesign/theme-generator/-/theme-generator-1.3.0.tgz) 的实际 Web 挂件；独立页面加载未经修改的 JS（仅补生产环境 process.env.NODE_ENV）。

| 项目 | 原 NDS 实测 | 官方实测 |
| --- | --- | --- |
| 容器 | 独立 Popup，业务主题选择器影响 | 工具条内置上展开区域，圆角32px |
| 标题 | 34px / 40px，垂直 margin 45.22px | 14px / 22px，字重600 |
| 卡片 | 102 × 108px（默认），102 × 106px（腾讯云） | 90 × 96px，圆角18px |
| 色块 | 78 × 62px，圆角9px | 78 × 62px，圆角12px |
| 名称 | 默认11.2px / 腾讯云9.6px | 12px / 20px |
| 选择状态 | 小型文本勾号 | 36×36px SVG 角标，top30px/right0，色块裁剪 |
| 完整展开工具条 | Popup 分离 | 高212px（推荐区含8px上移共148px、操作区48px、上下各8px） |

根因：独立 Popup 中裸 h4 被 Quasar 全局排版 `font-size:2.125rem; line-height:2.5rem` 和标题默认边距命中；small 受业务主题字体与全局 80% 规则影响。之前导航品牌测试只验证推荐图形够大，未校验推荐区实际结构、标签几何及文字可见性。官方包推荐面板并非 Popup。

官方包 tarball SHA-256 `b641bb16f7e7a5f202254c8a2e07fad9217c5095a1f722d8391043f662bf7a99`；dist/td-theme-generator.js SHA-256 `09d7eb754964b45cb2fa587866625e1974c0e0081669eb6a0669ee8981a30d09`，与冻结安装的依赖文件一致。

## 整改

- [ThemeDock](../../src/layouts/admin/ThemeDock.vue) 仅负责工具条、展开/收起、拖动/视口约束和现有动作。抽取 [ThemePresetPanel](../../packages/theme-studio/src/studio/ThemePresetPanel.vue) 负责两推荐卡、语义按钮、稳定的排版、绘制与选中态；避免第三次实质调整继续叠加 Popup 选择器。
- 面板独立排版，明暗跟随 Admin 实际 mode，但不接收用户自定义字号、密度、圆角或业务弹层 CSS。展开工具条采用官方半透明背景、32px圆角；原 SVG 标识按官方固有尺寸绘制，选中角标来自上述官方 MIT 发行包 RecommendThemes 的 tX SVG。色块、卡片、标题与标签的绘制尺寸遵循同一版本实测。
- NDS 特有拖动把手与既有设置、导出、重置入口保留，故展开宽度允许比官方456px更宽（实测494px）。关闭态工具条和编辑器底部操作保留其原有主题契约。推荐卡选择仍走 NDS 草稿预览，点击保存才落盘；关闭/取消不提交。点击外部、Escape 和再次点击调色盘关闭推荐区，键盘焦点及 aria-pressed/expanded 均有语义。
- 不升级任何依赖、不改变 CSS Token 数据或全局 Quasar 样式、不接管 Screen/Hybrid 路由或插件运行时。

## 验收方法

在仓库根目录执行（需安装本机 Chrome；Linux 可通过 NDS_TEST_EXECUTABLE 指定浏览器）：

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm typecheck
pnpm test:unit
pnpm test:theme:studio
pnpm test:theme:stability
pnpm test:governance
pnpm check:governance
```

[新增对照测试](../../tests/e2e/theme-preset-dock.mjs)使用官方真实挂件作为独立参考：六布局 × 两预设 × 明暗 24 组，1024×768 极小字体与尺寸/圆角另4组。实际测量标题、卡片、色块、图形、标签、选中角标与操作行坐标尺寸、标题和标签实际字体/颜色、卡片及色块背景/圆角、工具条整体高度与边界；允许 NDS 保留额外把手造成的宽度差。另测键盘、外部点击、拖至视口边界、预览取消、保存刷新；页面异常0。结果见 test-results/preset-dock-parity.json 及四态截图。原品牌测试由人为设定的大于50px图形改成官方固有 46×28、49×26px 的真实约束，同时由新增测试严格匹配实际官方边界。

生产构建通过、类型检查通过、37/37 单测通过（云端通过 `node --import tsx --test tests/unit/*.test.ts` 执行同一测试文件）、10/10 治理测试通过。28组推荐面板对照与交互通过。完整主题工作室通过，其中上游四态964根Token与额外规则零漂移、真实官方编辑操作及 CSS 导出、20轮主题操作、243项Screen Token不变、页面异常0。首轮并发稳定性测试通过89组导航轨及74组标签滚动后，官方侧栏折叠宽度断言超时（预期64px，5s内仅观测232px与156.094px），保留退出1原始日志。未更改侧栏产品代码或放宽断言；等待主题工作室退出后以同一最终 dist、独立静态服务执行原测试剩余段，余下全部检查退出0：两个预设官方尺寸、明暗四级菜单、80组品牌与图标几何、六布局实际导航、真实CSV、配置及rAF竞态、大屏助手隔离、20轮主题往返均通过，页面异常0，最终样式节点1/监听器0/活动图表0/观察器0。并发资源影响仅为推断，原失败原因未确证。Windows/macOS 本机、托管 CI、推送与发布不在本轮已完成范围。
