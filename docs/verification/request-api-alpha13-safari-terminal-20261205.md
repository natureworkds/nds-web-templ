# alpha.13：Terminal 驱动会话实测与原生控制

后续：6102ace/babe37bc已推送；同alpha.13确认普通Safari因非自动化启动模式拒绝会话。经授权退出后由驱动启动，共享/每UI新建/保留旧标签反序12UI全过（432HTTP/300WS、6会话各DELETE一次）。退出前固定origin7次Naive模块导入失败保留，原生控制9过7败（324HTTP/225WS）；RL30仍未达标，Windows最后。 [新实测](request-api-alpha13-safari-modules-20261205.md) 本页旧机器JSON保持原字节；此前“会话未验证”由本轮本机三模式证据接续，普通进程失败仍保留。

本轮已实际连接用户在Terminal启动的官方Safari27.2驱动，完成两种入口的前置复测；8次创建全部由驱动返回HTTP500，未能完成真实共享/新建会话的页面调用及释放验收。[机器摘要](request-api-alpha13-safari-terminal-20261205.json)绑定AE完整证据及精确SHA256，旧失败不覆盖，Windows原生留到最后。

仍使用同一`3.0.0-alpha.13`，SHA256 `5f6f94854fcb96e8b900cba8f90a78fdca3f5b420dc5e28b1b90155ee1e94cea`；69个安装客户端、真实生成sample API与templ@8aba5b04双UI生产文件保持冻结身份。宿主源码、依赖、生成API和基线未改，没有重打候选。

WebDriver会话指验收工具与Safari之间的控制连接，和AE请求实例是不同层。`/status` ready=true并不证明能创建会话。本轮首次30秒客户端取消与驱动约30秒错误响应竞争；测试工具仅把创建等待改45秒后，实际收到HTTP500、`session not created`及“请求创建自动化会话超时”。其余WebDriver命令仍30秒，AE超时和15秒/100秒UI门槛保持不变；修改只补齐诊断。

| 对照 | 实测 | 状态 |
| --- | --- | --- |
| 共享入口与独立复验 | 未取得会话ID，驱动约30秒返回500 | 创建、复用ID及真实DELETE未验证 |
| 每UI新建，两轮四次 | 每次500，30012–30014ms，AE协议0，夹具结束active全0 | 页面生成API及卸载断言未执行 |
| 界面前置已有Safari窗口后再创建 | 同样500，30014ms | 未支持“只需前置窗口即可解决”的猜测 |
| 原生固定origin，Ant→Naive | Ant通过；Naive15秒后runChecks未挂载，协议0 | 本轮真实启动失败保留 |
| 原生每UI独立origin | 两套均通过 | 独立控制通过，不替代固定origin或WebDriver会话 |

8条驱动POST与8次500包括首次客户端取消、45秒共享入口、四次新建和两个额外控制。四个有summary的轮次共8次UI尝试另计为3通过、1失败、4预检未验证；不要将两个分母混用。三个通过的原生UI合计108HTTP/75WS，核对32MiB、共享64B、卸载前16B与卸载后六项资源归零。

新失败首次保留iframe快照：Naive文档readyState=complete、visibility=visible、checks=undefined，入口script/preload列表与冻结Naive相同；记录的静态响应均200，HTML和资源摘要一致。它能收窄“返回了错误UI入口”的猜测，但不证明模块已完整执行，也不确认缓存、运行期阻塞或SDK根因。此前Safari iframe、固定origin、Firefox headers-only和lazy失败继续保留。

驱动日志仍有GUI bootstrap访问错误，但不能单凭它认定因果。8次失败后官方日志均记录回到Disconnected，才继续下一条控制；未删除未知会话、退出Safari、清缓存或改权限。用户的外部驱动最终仍ready，由启动者持有；没有验证外部驱动退出，启动者可在专用Terminal窗口Ctrl+C结束它。

Node22执行器16/16、两仓治理测试各10/10通过，台账v1.155的155份唯一证据无缺失，冻结包25个导出/8份声明一致。上述工程检查不代替真实会话；RL01–RL44仍43已达标/1未达标（RL30），项内Windows、完整平台及真实共享/新建行为仍未验证。DEV-16/17/18开发中，alpha.13长期堆、入口预算和有效token鉴权本轮未重验。

详细日志SHA、逐UI结果和本机复现命令位于AE仓库`docs/verification/dev16-alpha13-safari-terminal-20261205.md`及同名JSON。原始系统日志仅留AE被Git忽略的工作目录，入库片段已脱敏，不含用户浏览资料或会话跟踪UUID。

## 修订记录

| 版本 | 日期 | 内容 |
| --- | --- | --- |
| v1.1 | 2026-12-05 | 关联本机驱动启动模式解决与共享/新建通过，不覆盖普通进程失败和历史JSON。 |
| v1.0 | 2026-12-05 | 同步Terminal两种入口失败、30秒诊断竞争修正、固定origin失败快照和独立origin通过，验收边界保持明确。 |
