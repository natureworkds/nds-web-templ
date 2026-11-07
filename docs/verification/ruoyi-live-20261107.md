# RuoYi 恢复后的真实后端补验

本页补齐此前DEV-15因8080未启动而没有执行的真实后端检查。原夹具记录仍描述当时事实，不把历史HTTP000改成200；本页保存恢复后的新证据。

## 修订记录

| 版本 | 日期 | 修订内容 |
| --- | --- | --- |
| v1.0 | 2026-11-07 | 同alpha.6真实拉取/生成RuoYi两个接口，双UI类型/生产/浏览器及Naive开发代理留证；缺凭据、原始响应与宿主策略分开，仍未验证有效token和平台矩阵。 |

## 固定输入

- templ起点`3bef4948`，AE实现`759c79c`；SDK仍为原alpha.6同归档，SHA256为`26d7861cb78def5676684376d1c08836cfad3fd95b91fe462ca404badd384d97`，未改SDK或重打包。
- 真实服务：`http://127.0.0.1:8080/v3/api-docs`，OpenAPI3.1.0、288个path，当前没有security/securitySchemes；原文摘要在机器证据中。
- 实际生成只选择`getCode`和`getInfo_6`，通过显式alias公开为`api.ruoyi.default.getCaptcha/getCurrentUser`。288个path读取成功不表示288个接口全部生成或调用通过。
- 运行包application.yml声明Authorization，嵌套common-satoken.yml声明Bearer前缀；本轮只读取这两个非秘密字段用于fallback配置依据，证据只保存这两个非敏感字段。
- 运行期origin=ruoyi，使用宿主`/ruoyi/`代理；规范来源URL与运行期地址独立。原始规范只保存在忽略的工作目录，采用的canonical基线/报告按既定规则入Git；未保存token、验证码图片或uuid值。

[机器证据](./ruoyi-live-20261107.json)、[命令日志](./ruoyi-live-20261107-logs.txt)保存来源、类型/构建退出码、浏览器原值、代理元信息、源码/生产资源摘要和回归。截图：[Naive](./ruoyi-live-20261107-naive.png)、[Ant](./ruoyi-live-20261107-antd.png)。

## 实测结果

| 范围 | 结果 | 边界 |
| --- | --- | --- |
| 真实生成 | 安装包的pull/apply实际读取8080，Orval生成所选两项函数及规范模型 | Vue宿主影响CLI仍不可用，单独用真实vue-tsc验证 |
| 双UI类型/构建 | Naive和Ant各自prepare、宿主类型、生成类型正反例、生产构建8条命令全部退出0 | 保留skipLibCheck；类型忠实于接口文档，不承诺文档错误也能推断真实类型 |
| 公开接口 | 两UI生产页都获得HTTP200/code200的真实验证码响应 | 仅显示captchaEnabled、是否有uuid、图片长度，不保存验证码内容 |
| 发网前检查 | 两UI缺凭据按钮均AUTH_CREDENTIAL_MISSING，代理请求计数仍0 | 缺认证声明由宿主明确配置Bearer fallback；不猜该接口匿名 |
| 原始响应 | 显式匿名只读探测并关闭局部策略，返回HTTP200/code401 | 保留完整原体语义，未登录不表示鉴权通过 |
| 宿主策略 | 同一真实业务码由宿主显式source策略转成AUTH_REJECTED，保留HTTP200和code401 | SDK没有新增默认业务码判断，刷新仍关闭 |
| 双UI回归 | 生产资源上的原有套件各8/8，0跳过/0异常 | 含配置阻断/延迟、布局/iframe/表格；代理记录仍各仅3次真实请求，无自动业务调用 |
| 开发代理 | Naive真实Vite开发页复验4个按钮，/ruoyi前缀重写到8080有效 | Ant开发代理未额外重跑，不把共享代码推断成其实际证据 |
| 工程回归 | 治理10/10、生成器5/5；治理硬门禁另行检查 | 完整新生成工程安装矩阵仍未执行 |

生产两组各3次请求，HTTP均200，业务码依次200/401/401；缺凭据步骤不发请求，4步累计计数0/1/2/3。开发页首次采集的响应正常，但Resource Timing列表已满250条、后续计数为0；真实网络记录有3次调用。扩大并清空测量缓冲后显式重复，累计计数0/1/2/3。开发合计6次（包含测量复验），加生产6次共12次浏览器真实后端读取；不是SDK自动重放。三个页面的控制台采集均Errors=0/Warnings=0，认证错误由组件捕获展示。

## 已识别的服务端文档边界

真实未登录响应为HTTP200、code401、data:null；规范却声明HTTP401为string，并将200成功体data引用UserInfoVo而未声明允许null。因此不能宣称全部真实响应符合成功schema，也不能修改生成类型来掩盖上游文档差异。本轮只读取错误体的code/msg，没有把它作为用户数据消费；实际成功的受保护返回尚未验证。宿主策略确保常规错误进入异常分支；局部responsePolicy:false仅用于明确的诊断。

后端后续应准确声明security、公开接口例外以及成功/错误状态和nullable。这里记录待对齐点，没有修改RuoYi源码或以猜测替后端完成认证定义。

## 如何复验与状态

在templ根目录先启动RuoYi，再按[宿主说明](../development/request-api-v3.md)执行`pnpm exec nds-api pull --source ruoyi`、审阅、`apply --source ruoyi`。已采用版本的生成/构建不在运行时拉取规范。开发启动使用`NDS_RUOYI_PROXY_TARGET=http://127.0.0.1:8080 pnpm dev`；生产由部署代理负责。QA静态服务可显式指定`--ruoyi-target http://127.0.0.1:8080 --static <生产目录>`，它真实转发、不伪造RuoYi响应。

本轮采集器`node scripts/verify-ruoyi-evidence.mjs --prepare`先生成带prepared状态的资料，运行治理后不带参数严格核验为verified-local；不运行/伪造浏览器。旧夹具采集器只允许其原始单demo配置，避免当前新源覆盖旧证据。

DEV-15继续已实现待验收；当前“8080不可达”限制已解除，并新增上述真实接口证据。有效token登录/受保护成功、真实刷新、Windows/Linux/其他架构、最低与稳定浏览器矩阵、SSR客户端、完整生成器矩阵及后续流/投影仍未验。测试服务和浏览器已关闭，用户要求启动的RuoYi8080及MySQL/Redis保持运行。没有CI、发布或推送。
