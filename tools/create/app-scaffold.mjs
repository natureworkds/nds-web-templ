import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { verifyTarget, withScaffoldTarget } from './target.mjs';
import { validSlug, normalizeBasePath } from './identity.mjs';
import { sourceFiles, copySourceFiles } from './source-files.mjs';
import { APP_PACKAGES, readCandidate, installCandidate } from './candidate.mjs';
import { APP_COPY_FILES, APP_WORKSPACE, appPackageManifest } from './package-specs.mjs';
import { appDescriptor, writeAppBusiness } from './app-business.mjs';
import { verifyScaffoldEnvelope } from './scaffold-locks.mjs';
import { parseV3Options, appHelp, isExactVersion } from './v3-options.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const templateRoot = path.resolve(__dirname, '../..');

export async function createAppScaffold({ targetDir, name, basePath = '/', productKind = 'hybrid', candidateDir, legacyCandidate=false, appId = name, pluginVersion = '1.0.0', pluginId }) {
  if (!targetDir || !name) throw new Error('targetDir and name are required');
  if (!validSlug(name)) throw new Error('App name must be lowercase kebab-case');
  if (!['admin', 'screen', 'hybrid'].includes(productKind))
    throw new Error('Product kind must be admin, screen or hybrid');
  if (!validSlug(appId)) throw new Error('App id must be lowercase kebab-case');
  if (!isExactVersion(pluginVersion)) throw new Error('Plugin version must be exact semver');
  const outputRoot = await verifyTarget(path.resolve(targetDir), templateRoot);
  const normalizedBase = normalizeBasePath(basePath);
  const descriptor=appDescriptor({name,appId,pluginId,pluginVersion,productKind});
  const candidate = await readCandidate(candidateDir, APP_PACKAGES, {allowLegacy:legacyCandidate});
  if(candidate.envelope)candidate.verifiedScaffold=await verifyScaffoldEnvelope(candidate,templateRoot);
  return withScaffoldTarget(outputRoot, templateRoot, root => writeAppScaffold(root, { name, appId, normalizedBase, productKind, descriptor, candidate }));
}

async function writeAppScaffold(root, { name, appId, normalizedBase, productKind, descriptor, candidate }) {
  const dirs = ['public', 'config', 'patches', 'vendor'];
  await Promise.all(dirs.map(d => mkdir(path.join(root, d), { recursive: true })));

  // Copy complete self-contained 3.0 template config, build scripts, host/feature src, SDK, patch & AE tarball

  const copiedFiles = await copySourceFiles(templateRoot, root, [...APP_COPY_FILES, ...sourceFiles(templateRoot)]);
  await installCandidate(root, candidate, 'app');
  await writeAppBusiness(root,descriptor);

  await writeFile(
    path.join(root, 'pnpm-workspace.yaml'),
    APP_WORKSPACE
  );

  const pkg = appPackageManifest({ name, version: descriptor.version, candidate });

  await writeFile(path.join(root, 'package.json'), JSON.stringify(pkg, null, 2) + '\n');
  await writeFile(
    path.join(root, '.env'),
    `VITE_BASE_URL=${normalizedBase}\nVITE_APP_TITLE=${name}\nVITE_APP_ID=${appId}\nVITE_ROUTER_HISTORY_MODE=history\nVITE_NDS_PRODUCT_KIND=${productKind}\n`
  );
  await writeFile(
    path.join(root, 'public/config.js'),
    `window['__NDS_CFG__'] = {
  requestDemo: false,
  access: { mode: 'demo' },
  origins: [{ tag: 'api', baseURL: window.location.origin + '/api/', authDomain: 'host-sso' }],
  allowedPluginOrigins: [window.location.origin],
  hostCapabilities: ['canvas-webgl', 'web-worker', 'storage-indexeddb'],
  assetPolicy: { mode: 'local' },
  navigationResources: { allowedOrigins: [], frames: {}, links: {} }
};
`
  );
  await writeFile(
    path.join(root, 'README.md'),
    `# ${name}

基于 \`nds-web-templ 3.0\` 生成的 TDesign + AI 原生应用工程。

- 包来源：已验证未发布候选，见 vendor/nds-packages/candidate.lock.json。
- 应用 ID：${appId}；插件 ID：${descriptor.pluginId}；版本：${descriptor.version}
- 业务入口与插件导出共享 config/nds-app.json + src/features/generated-business。
- 部署路径：\`${normalizedBase}\`
- 产品形态：${productKind}（通过 VITE_NDS_PRODUCT_KIND 配置）
- 独立应用构建：\`pnpm build\`
- 插件导出构建：\`pnpm build:plugin\`

## 本地开发与部署

${candidate.verifiedScaffold ? '在本目录首次直接运行 \`pnpm install --frozen-lockfile\`。锁文件随验证候选交付。' : '历史 core-only 兼容模式：首次运行 \`pnpm install --prefer-offline\` 解析依赖，再使用 \`pnpm install --frozen-lockfile\`，不是完整可复现候选。'}运行 \`pnpm typecheck\` 与 \`pnpm dev\`，
浏览器访问控制台给出的本地地址。运行 \`pnpm build\` 后使用 \`pnpm preview\` 检查生产构建；
preview 自动读取与 Quasar prod 构建一致的 VITE_BASE_URL，非根部署也无需重复指定 base。
如手动提供 --base，必须与构建一致。运行实际远程插件时部署 dist/plugin 并按宿主的可信来源及授权契约加载 manifest.json。
演示授权不代表真实 IAM/生产授权。
`
  );

  return { root, name, appId, pluginId:descriptor.pluginId, version:descriptor.version, basePath: normalizedBase, productKind, copiedFiles };
}

export async function runAppScaffoldCli(args) {
  const options=parseV3Options(args,'app');
  if(options.help){console.log(appHelp);return;}
  const result=await createAppScaffold(options);
  console.log('Created 3.0 app scaffold:',result);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await runAppScaffoldCli(process.argv.slice(2));
