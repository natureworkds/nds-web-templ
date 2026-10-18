# 维护架构图解

用途：当源码关系变化时，让新手看到的图与工程保持一致。前提：能够运行 Node，并已取得 [Archify](https://github.com/tt-a1i/archify)；本次使用 3.1.0。无需将它加入应用依赖，也不要安装全局规则。

## 保存了什么

- index.html：导读入口，手工维护。
- README.md：面向新手的解释、源码导航与启动步骤。
- architecture.html、startup.html、plugin.html、http.html：生成产物，不能直接手改其中的 SVG 或脚本。
- sources/\*.json：四张图的结构、文字、位置、源码引用与固定提交信息。
- evidence/\*.json：原生成现场的验收记录；distribution.json 对应分发拷贝的字节校验。
- ARCHIFY-LICENSE：第三方模板的 MIT 许可证。

自动生成的 HTML、候选 JSON 与验收 JSON 已在 .oxfmtrc.json 按本目录的精确范围排除格式化，避免改动经过验收的字节及哈希。手写 Markdown 仍参与格式检查；生成文件必须通过重新生成更新。

Archify 模板含少量行尾空格，四份生成 HTML 在 .gitattributes 中仅排除 blank-at-eol 检查，以保留与验收记录一致的字节。其他文件与其他空白检查保持原规则。

本次完整工作目录在工作区根 .archify/architecture-nds-onboarding-20261018-144712。review-2 是最终生成记录。早期记录和截图可能对应旧图例，应按产物 SHA-256 区分。

## 修改顺序

1. 在目标仓库根目录读取 AGENTS.md，确认实际版本、入口与本次改动。将图中引用与源码逐项核对；不要仅凭旧文档改图。
2. 在工作区根目录新建一份带日期的 .archify 工作目录，把 sources 中相关 JSON 复制进去。更新 meta.output 为新 HTML 相对路径，meta.repository.revision 为核实过的固定提交；更新节点或参与者的 sources 行号。
3. 修改相关职责、消息或条件。保持“构建选择 UI”“配置先校验”“宿主显式 init/destroy”“无默认业务请求”与当前代码一致。若代码改变了这些前提，也要同步修改新手说明。
4. 在工作区根目录按下方命令生成。所有参数先替换为真实路径；sequence 对应插件和 HTTP 图，workflow 对应启动图，architecture 对应整体图。

```text
node <Archify目录>/bin/archify.mjs finalize <类型> <新JSON路径> <新HTML路径> --repo-root <证据仓库根目录> --quality showcase --json
```

5. 成功意味着 validate、deliver、严格 check、真实 browser-check 四项通过；退出码非零必须看诊断。修改已产生浏览器证据的候选时，使用新的 --out-dir 保存新一轮记录。额外截图用 visual-check，并实际查看截图后才能声称视觉审阅完成。
6. 将通过检查的原 HTML 和对应 JSON 复制回本目录，保留与它们哈希匹配的原始记录，更新 distribution.json。检查每个文件的 SHA-256，不要把复制后的地址冒充原始验收地址。
7. 浏览 index.html，打开四个链接，检查明暗主题、窄窗口和完整时序；再更新 README、知识索引与当前任务中的日期、证据和限制。

## 溯源前提

Archify 要求证据目录是配置了 origin 的 Git 仓库，引用文件与指定提交一致。本次请求包原仓库未配置 origin，因此从本地提交创建了独立副本，在副本中设置包内声明的仓库身份。副本没有联网拉取，不能据此认定远端可用。不要为画图修改开发仓库或个人的 Git 配置。

本次实际源码核对逻辑保留在工作区 .workbuddy/build-onboarding-diagrams.mjs，分发脚本是 .workbuddy/package-onboarding.mjs。它们是这次工作的辅助文件，不是仓库产品命令；重画时应以本目录最终 JSON 为起点，旧辅助生成器中的初始图例不是最终版本。

## 验证范围

文档变更运行项目的 pnpm check:governance 和 git diff --check，并检查 Markdown 链接与 HTML 导航。只有同步修改了产品代码，才按受影响模块补跑类型、构建或产品测试。图解通过不代表迁移、托管 CI 或公开发布全部完成。
