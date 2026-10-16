# V1 UI 行为契约

范围是当前静态页面/布局真正使用的白名单，不是 Naive 与 Ant 的全量 API 等价承诺。最新机器清单为 ../verification/ui-usage.json：36 个标签、132 处静态调用，列 props/emits/slots 和来源位置。公共类型在 src/ui-libs/types.ts；包装行为以 src/ui-libs/naive、antd 和同一套 tests/e2e 为证据。

- 装配：UiProvider 接 dark、locale、colors、settings、按库 overrides；Naive/Ant 各自转换 provider 和亮暗算法。消息/通知/确认/loadingBar 与该 provider 的上下文绑定。
- 表单：NInput.value/update:value、focus/blur；NSwitch.value/update:value 与自定义 checked/unchecked 值；NCheckbox.checked/update:checked；NInputNumber 的 number/update:value；NSelect 的 value/options/update:value。选项、尺寸和组件差异在包装层转换。
- 导航：NMenu 的静态 options、value、expanded-keys 与对应 update；NDropdown 的 options/select/clickoutside、位置/触发；NTabs.value/update:value 与 NTab 的 name/tab/default slot；面包屑随静态路由更新。目录清单是最小使用面，不能只靠 Naive 原生声明认为 Ant 支持任意新字段。
- 浮层：NDrawer/NModal 的 show/update:show、关闭、footer/default、尺寸、after-leave；NTooltip/NPopover 的 trigger/default slot 与必要 placement；NPopconfirm 的 trigger/default、正/负按钮和真实 positive-click。关闭必须清理反馈的 pending 状态。
- 反馈：confirm 返回 Promise<boolean>，确认 true、取消/关闭/销毁 false；message、notification 与 loadingBar 只提供公共接口列出的行为，不暴露整库内部实例。卸载清理注册；页面不用按库分支。
- 表格：现用 columns/data/rowKey、size、striped、bordered、single-line/single-column/bottom-bordered 由适配器明确映射；实际双库横/竖/底边测试断言样式。新排序、选择、展开、分页字段不因透传而自动列入 V1 保证。
- 水印：共享转义 SVG，content、cross、font/line-height、x/y offset、rotate、fullscreen；pointer-events:none。主题/页面 settings 类型约束其展开字段。
- 其他展示：按钮、图标/徽章、头像、卡片、分隔/空状态/加载、tag、ellipsis 与 scrollbar 的实际 attrs/slot 见调用清单。ref 方法本轮只承诺已用的输入 focus/blur；不存在的原生方法不作虚构适配。

清单中 (spread) 的字段须结合所在调用与包装器显式 props 阅读；它不是任意参数的通行证。新增能力先更新契约/声明，再实现两库转换和对应交互断言。构建拒绝非法 UI_LIB/未知 N\*，模块审计证明未选库没有进入产物；类型检查不能代替真实交互。

同一套 8 项测试覆盖输入/开关/选择、表格边线、确认/反馈、六布局与五预设、菜单/tab/cache/refresh/search/语言、错误页/iframe、配置失败与延迟；不把它表述为每个原生库 API 的穷举验证。相关架构取舍见 ../decisions/ADR-0002-ui-contract-boundary.md。
