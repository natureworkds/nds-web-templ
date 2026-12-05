# alpha.13：Safari 启动模式解决与模块失败边界

AE `6102ace`、templ `babe37bc` 已推送。同一alpha.13本轮确认普通Safari因非自动化启动模式拒绝会话；经用户授权退出后由官方驱动启动，三种模式12次UI全部通过。普通进程固定origin模块失败仍保留。[机器摘要](request-api-alpha13-safari-modules-20261205.json)绑定AE两份完整证据的路径及SHA256，Windows原生留到最后。

候选仍为 `3.0.0-alpha.13`，SHA256 `5f6f94854fcb96e8b900cba8f90a78fdca3f5b420dc5e28b1b90155ee1e94cea`。69客户端、真实生成sample API与templ@8aba5b04双UI生产文件保持冻结身份；宿主源码、依赖、基线、SDK和tarball未改。原15秒入口与100秒回传预算不变。

Safari端对匹配的驱动跟踪ID明确记录“Safari was not launched for automation”；约30秒后驱动才返回HTTP500。用户授权退出后，以进程查询确认无Safari，再只由WebDriver创建请求启动新进程79255，没有手动重开普通窗口。退出流程两次Cmd-Q及首次界面检查出现起始页的边界在机器记录中说明，不声称单凭界面观察就证明退出。

| 新自动化进程，同固定origin | UI结果 | 会话与释放 |
| --- | --- | --- |
| 共享，两轮Naive→Ant | 4通过 | 一个ID，最终DELETE |
| 每UI新建，两轮Naive→Ant | 4通过 | 四个不同ID，各自DELETE |
| 共享并保留旧标签，两轮Ant→Naive | 4通过 | 一个ID，窗口计数2/3/4/5，最终DELETE |

12次UI共432HTTP/300WS，32MiB、共享64B、卸载前16B及卸载后六项归零通过。六个独立会话ID均与日志DELETE逐一哈希关联，每个恰好删除一次；用户的Terminal驱动仍ready，没有停止外部驱动或删除未知会话。这是在本机当前启动模式下解决会话创建问题，不能泛化所有500或自动退出用户Safari。

退出前新增的模块观察器在原结果/快照之后工作，不重试runChecks。首版消息桥校准失败（把成功模块也判pending）保留，未用于产品结论；目标iframe自己的JavaScript环境（realm）观察器两次三类校准通过，模块执行均1次。若CSP拒绝该观察，记录失败而不更改策略，观察器不是SDK或宿主业务。

普通进程固定origin共七次Naive15秒未挂载，事后入口import均拒绝`TypeError: Importing a module script failed.`。四次独立fetch同入口返回200、360805B、text/javascript、no-store且SHA完全匹配；27个共有路径中仅预期不同的HTML字节不同。简单静态Connection:close两轮仍失败，未采用为修复。独立origin双UI通过，不覆盖原失败。

退出前8轮/16UI为9通过7失败、324HTTP/225WS；退出后6轮/12UI全过。整轮合计28次UI、21通过7失败、756HTTP/525WS，校准及前置探针另计。进程重置、自动化模式及受控页面生命周期共同变化，不能把普通进程模块失败也宣布同因解决。

RL01–RL44保持43已达标/1未达标（RL30）。本机共享/新建/保留标签模式已验证；普通进程模块加载机制、原Safari iframe、Firefox headers-only、lazy失败保留，完整平台与Windows、alpha.13长期/入口预算及有效token仍按范围未验证。DEV-16/17/18继续开发中。

AE完整记录位于 `docs/verification/dev16-alpha13-safari-modules-20261205.md`、同名JSON及 `dev16-alpha13-safari-launch-20261205.json`。原始系统日志只留本地，入库片段已脱敏。相关命令需本机冻结生产样本；不是Windows新克隆安装指令。

Node22相关回归17/17、两仓治理各10/10通过；台账v1.156的156份唯一证据无断链，25导出与8声明一致。原机器证据与两份tarball SHA不变，检查通过不升级未验证平台。

## 修订记录

| 版本 | 日期 | 内容 |
| --- | --- | --- |
| v1.0 | 2026-12-05 | 确认启动模式拒绝并完成6会话/三模式验收；普通进程七次模块失败、校准失败与负对照保留。 |
