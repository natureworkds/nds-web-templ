# @nds/shell

NDS 私有迁移候选 · v1.0.0-rc.1（2026-12-27）。

M2-01 公开纯 ESM/TypeScript 子入口 `@nds/shell/layout`（唯一六布局能力表）与 `@nds/shell/navigation`（NavTarget、NavItem、菜单切片及导航端口）。纯入口不依赖 Vue、路由、Pinia、主题或业务数据。M2-02 新增可选 Vue peer 子入口 `@nds/shell/layout-controller`；控制器只通过窄设置 adapter 使用宿主的单一记录，自己只维护标签、窄屏临时折叠、rail 和抽屉运行时状态。无需 Vue 的消费者仍可只使用两个纯入口。

叶子 target 为内部 route、可信 iframe resourceId 或 external linkId + open 策略；分组只有 children。纯切片不执行导航，也不决定权限或解析外部地址。实际 iframe/外链执行与应用资源注册表由后续宿主 adapter 提供，不能直接用任意 URL 替代 ID。现有 NDS 宿主仅接入实际内部路由，行为保持；其余 Shell UI 与生命周期按 M2 后续步骤迁移。此候选未发布。
