# @nds/plugin-sdk

NDS Plugin SDK v3 ABI · v3.0.0 · M3-01 私有编译候选（未发布）。

`@nds/plugin-sdk` 公开既有强类型插件、动作/上下文约定、defineNdsPlugin、SDK_RUNTIME_IDENTITY 及 Schema；`@nds/plugin-sdk/testing` 提供 MockContext。两子入口均编译为 ESM JS 与 TypeScript 声明。宿主与插件共享单例 Vue、Pinia、Vue Router、SDK；Schema peer 保持既有 zod 3.24/4 范围，实际认证的依赖组合另见验收记录。SDK版本和ABI未改；业务插件不应导入包私有源码。生成器未批准 registry 时复制本地已编译 SDK，正式独立发包和真实互为插件归 M3-03/04。
