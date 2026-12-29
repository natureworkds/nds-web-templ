# S5 原生平台验收准备（未执行）
前置：只有 S4 全部门禁真正通过、且当前候选源指纹无变化后开跑。
- 隔离 Windows 工作区。现有本地仓库不变，不改系统/用户 Git 配置，不删除任何目录。不使用 WSL。
- 以保存的最终 Git bundle + candidate ZIP 两个精确 Library backing ID 传输至单独临时目录，验证先前 SHA256；在新 clone 中使用 repository-local `git -c core.autocrlf=false clone -b fix/v3-scaffold-hardening <bundle> <new-path>`；确认 HEAD、源文件字节与候选绑定。
- Node 22.22.2、pnpm 10.29.2 使用已有准确版本或在隔离 tooling 目录安装；通过当前进程 PATH、不全局修改。Chrome、Edge 用实际可用安装路径；两者记录 browser.version()，不可假定为云端 158。
- root frozen install，candidate full verify、类型与治理、Win32 junction 安全、中文/空格路径、新建目录、已存在目录拒绝且 sentinel 内容不变。
- 3个产品真实生成：Admin /，Hybrid /portal/，Screen /；锁精确、首次 frozen online、热 offline、已装 verification、typecheck、production SPA + remote、Chrome 和 Edge 分别真实 preview、config.js MIME、深链 reload、dev、CSS/代码 HMR、AE mock 调用，Screen 不加载 Admin Studio；纯插件真实 frozen + type + build + local playground HMR + App+Plugin；原宿主/远端字节不变。统一 Node process.execPath + pnpm CLI path 兼容Windows，不使用 pnpm.cmd 的 spawnSync 不兼容调用。
- 原生 Windows 真实失败必须保存原始日志并定位，未达标不能宣布通过。只输出原有批准的合成数据与环境版本，不能读取真实 IAM、密钥或私服凭证。
- macOS 若设备不在列表，明确"未验收"等待连接，绝不用 Linux 代替。S5-04 本地统一命令需实际执行，CI 只提供审阅建议、不开启 hosted workflow。Node24 包消费者安装准确24.24.0后实际执行 Node24 兼容（非生成器版本放宽）。
