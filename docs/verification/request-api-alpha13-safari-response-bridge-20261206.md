# alpha.13：直接响应关联与历史回溯边界

aee861e/a09769d0已推送；同alpha.13十UI全过（360HTTP/250WS），本轮未复现自然404。六个受控响应以唯一MIME直接绑定原生Page/Frame/Task；历史响应缺标记，不能回填上层对象，旧JS/CSS失败链保留。RL30仍未达标，Windows最后。

已先推送AE aee861e、templ a09769d0，两仓exit0。仍为3.0.0-alpha.13，SHA256 `5f6f94854fcb96e8b900cba8f90a78fdca3f5b420dc5e28b1b90155ee1e94cea`，Node22.22.2/Safari27.2。复用冻结生产树、69个安装文件和真实生成API；宿主代码、依赖、基线及归档不变，没有重构建或重打包。

两个独立origin的父页和两个iframe共六个普通Fetch控制响应，利用唯一MIME响应标识、浏览器响应ID和原生日志四元身份，直接关联到NetworkResourceLoader、Page/Frame和完整Task。普通404控制也通过；这些合成请求不加载SDK，不计API请求数。

它们不能补到历史任务上。旧JS/CSS唯一响应ID仍对应失败Ant消费文档；Task2514等的URL/父页散列只属佐证，历史响应缺新MIME标记，首次上层对象和原生Page/Frame继续未验证。

AE增加仅诊断的trace-native-404：有完整观察前置时只改变静态404 MIME，状态及15字节正文不变，默认plain不变。本轮原模式四UI、诊断四UI和稳定两UI均通过，共360HTTP/250WS、自然404零；所以真实自然404直接关联仍未验证，不能把诊断开关运行成功当成关联成功。

42项相关Node回归通过，治理及审计见AE机器证据finalChecks。台账v1.163，RL30仍未达标，DEV-16/17/18开发中。旧失败不删除；有效token、alpha.13长期堆/入口预算、完整平台和Windows原生保持未验证，Windows最后。

[本仓机器摘要](request-api-alpha13-safari-response-bridge-20261206.json)绑定AE完整报告`docs/verification/dev16-alpha13-safari-response-bridge-20261206.md/.json`。原系统日志、账号字段和指针留忽略目录，不提交。

## 修订记录

| 版本 | 日期 | 修订 |
| --- | --- | --- |
| v1.0 | 2026-12-06 | 同步六个直接关联控制、十UI未复现、显式404诊断及旧任务不可回填边界。 |
