# @nds/scripts

NDS 私有作者工具 · v2.2.0 · M3-01 本地编译候选（不发布）。

安装后 `sa --help` 或 `sa --version` 使用 Node JS bin，无需 tsx。命令包括显式 Git 提交/校验、changelog、route 模板、cleanup、update-pkg；后两者会更改文件，仅在确认目标工程和范围后运行。import 不自动执行命令。旧 `sa release` 禁用并非零退出，避免全仓版本提升、打标签、提交或推送；M3-03 将引入独立包 release plan。update-pkg 使用本包已安装的固定 CLI，不自动下载另一版本。
