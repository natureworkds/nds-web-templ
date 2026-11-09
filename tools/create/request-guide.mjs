/** Generated-project instructions use its options; template verification stays in the template repo. */
export function generatedRequestGuide(options) {
  const dependency = options.aeTarball
    ? '内部测试归档位于vendor/nds-request-api.tgz，真实版本和SHA256见config/local-artifact.json。'
    : `本工程配置的精确依赖版本为${options.aeVersion}，以package.json和锁文件为准。`;
  return `# 在本工程使用请求AE

## 修订记录

| 版本 | 日期 | 内容 |
| --- | --- | --- |
| v1.0 | 2026-11-09 | 说明模板机制和本工程参数；生成配置/来源见config/generated-with.json，本工程验收结果须自行记录。 |

本工程尚未验收，不继承模板仓库的安装、类型、浏览器或平台结论。${dependency}
SDK未发布的版本需维护者交付并核验归档，不能把模板测试结果当作registry可安装证明。
使用Node22.22.2和pnpm10.29.2，以下命令都在本工程根目录执行。

## 1. 两份配置各做什么

nds-api.config.json声明source、逻辑origin和生成目录；它是开发期输入，不填写token。
public/config.js提供部署地址，可指向宿主代理；src/nds-request.config.ts在客户端将地址、认证材料和可选业务策略交给AE。
生成来源与运行地址独立，OpenAPI servers不自动改部署路由。
模板中的demo是本地协议样例；ruoyi是可选的本机配置，请按自己的规范和地址核对或删除，不能假定8080可达。

AE客户端boot等待初始化，业务import src/api中的静态api，只传参数；普通宿主无需再手写默认实例初始化、接口路径或method。
默认返回规范声明的完整业务响应体；withResponse:true额外提供body/data/status/headers。错误由宿主捕获展示，认证与业务规则由宿主显式提供。

## 2. 安装与生成

先核验package.json、归档或registry精确版本，执行pnpm install。保留有效锁文件时使用pnpm install --frozen-lockfile。
运行期模块缺失时可用pnpm exec quasar ext invoke nds-request-api创建模板，再填写origins；已有配置不会由invoke覆盖。

保留模板已采用基线时，执行pnpm exec nds-api generate --source demo重新生成。
改成自己的来源后，先执行pnpm exec nds-api pull --source <sourceId>，再diff并审阅，确认后apply。
只有pull/check读取当前来源；generate使用已采用基线，不能代替拉取或自动采用。多个source保持显式选择。

所有生成API位于src/api/<sourceId>/；不手改受管文件，不补手写DTO掩盖规范缺失。
来源没有接口元数据时可显式使用AE http，响应从unknown开始；业务策略和高级unwrap按SDK规范选择，不要求默认解包。

## 3. 本工程验收

安装成功后执行pnpm typecheck、pnpm typecheck:api、pnpm build:naive、pnpm build:antd和pnpm check:governance。
真实浏览器和协议服务必须另行启动并记录；公开token、ticket和有效业务数据不得写入Git。
使用本地样例时显式启动pnpm dev:request-demo，它不代表真实后端；生产代理和CORS由宿主部署方负责。
本工程没有有效凭据、目标浏览器或平台时列未验证，不继承模板的通过结论。

更多API与准确签名见实际安装包的README。工程组织见[目录指南](./directory-guide.md)。
`;
}
