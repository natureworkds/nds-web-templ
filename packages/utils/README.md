# @nds/utils

NDS 既有工具包 · v2.2.0 · M3-01 本地编译候选（未发布）。

导入 `@nds/utils` 可使用 Crypto、createStorage、nanoid、jsonClone、createLocalforage。ESM JS 与 TypeScript 声明从 dist 公开，Crypto/nanoid/clone 可在 Node 中消费；createStorage 和持久化驱动需要相应的浏览器存储环境，避免在 SSR 或 Node 直接调用。保留原API；本包不是认证安全边界，不把密钥/业务凭据写入前端或使用浏览器存储作为安全隔离。原许可证随包。
