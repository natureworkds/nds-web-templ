# alpha.13：历史任务上下文与JS/CSS失败归属

6afa3f7/fc696e2f已推送；同alpha.13十UI九过一败（324HTTP/225WS）。修正旧CSS未覆盖边界，新JS/CSS404精确归属后续失败Ant根iframe；历史Task2514及6750/6751获父页URL上下文佐证，上层Page/Frame仍未验，RL30未达标，Windows最后。

先推送AE6afa3f7、templ fc696e2f，两仓exit0。仍使用3.0.0-alpha.13，SHA256 `5f6f94854fcb96e8b900cba8f90a78fdca3f5b420dc5e28b1b90155ee1e94cea`；Node22.22.2/Safari27.2，复用templ@8aba5b04冻结生产、69个安装文件和真实生成API。宿主代码、依赖、基线、vendor归档不变，没有重构建或重打包。

更正：前轮CSS观察其实未覆盖，不能把旧CSS404称为已观察未匹配。AE观察器现在声明version2及JS/CSS范围，实际校准五个响应ID、样式计算值ready和模块执行1次均通过；旧数据不回填。

本轮反序新失败中，Naive阶段Ant入口JS及样式CSS的两个404响应ID精确对应后续Ant根iframe文档2fb1f4f0-c47f-46da-9bdb-efd1f4971f8c，并有SCRIPT/LINK错误；runChecks未挂载，协议请求0。它是新事件，不能代替前轮两条旧404归属。

原生日志配合十三次已知URL校准：Task2514/C3658得到Naive父页URL上下文佐证；6750/C9730及6751/C9731得到Ant父页及对应JS/CSS路径佐证。没有完整Task到上层loader链接，活动ID为0、记录回溯单帧；具体Page/Frame、首次SpeculativeLoad对象仍未验证。相同父页URL可存在多个标签，散列仍可能碰撞。

本轮十UI为九过一败，324HTTP/225WS；同源URL校准在SDK复验前执行，可能改变浏览器历史/缓存，本轮为诊断序列；原树八UI七过一败、稳定托管两UI全过。失败和校准首次歧义保留，成功不覆盖反例。36项相关Node回归通过，治理/同候选审计以AE机器证据finalChecks为准。

台账v1.162，RL30继续未达标，DEV-16/17/18开发中。旧Safari iframe、Firefox headers-only、lazy反例保留；有效token、alpha.13长期堆/入口预算、完整平台和Windows原生继续未验证，Windows最后。[本仓机器摘要](request-api-alpha13-safari-ownership-20261206.json)绑定AE完整`docs/verification/dev16-alpha13-safari-ownership-20261206.md/.json`摘要。原始系统日志只在AE忽略目录，不提交散列值、账号字段或指针。

## 修订记录

| 版本 | 日期 | 修订 |
| --- | --- | --- |
| v1.0 | 2026-12-06 | 更正旧CSS未覆盖，记录新JS/CSS精确失败文档、历史父页URL佐证和上层未验边界。 |
