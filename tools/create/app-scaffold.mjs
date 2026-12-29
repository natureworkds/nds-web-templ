import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { verifyTarget, withScaffoldTarget } from './target.mjs';
import { validSlug, normalizeBasePath } from './identity.mjs';
import { sourceFiles, copySourceFiles } from './source-files.mjs';
import { APP_PACKAGES, readCandidate, installCandidate, compatibilityVersion } from './candidate.mjs';
import { appDescriptor, writeAppBusiness } from './app-business.mjs';
import { parseV3Options, appHelp, isExactVersion } from './v3-options.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const templateRoot = path.resolve(__dirname, '../..');

export async function createAppScaffold({ targetDir, name, basePath = '/', productKind = 'hybrid', candidateDir, appId = name, pluginVersion = '1.0.0', pluginId }) {
  if (!targetDir || !name) throw new Error('targetDir and name are required');
  if (!validSlug(name)) throw new Error('App name must be lowercase kebab-case');
  if (!['admin', 'screen', 'hybrid'].includes(productKind))
    throw new Error('Product kind must be admin, screen or hybrid');
  if (!validSlug(appId)) throw new Error('App id must be lowercase kebab-case');
  if (!isExactVersion(pluginVersion)) throw new Error('Plugin version must be exact semver');
  const outputRoot = await verifyTarget(path.resolve(targetDir), templateRoot);
  const normalizedBase = normalizeBasePath(basePath);
  const descriptor=appDescriptor({name,appId,pluginId,pluginVersion,productKind});
  const candidate = await readCandidate(candidateDir, APP_PACKAGES);
  return withScaffoldTarget(outputRoot, templateRoot, root => writeAppScaffold(root, { name, appId, normalizedBase, productKind, descriptor, candidate }));
}

async function writeAppScaffold(root, { name, appId, normalizedBase, productKind, descriptor, candidate }) {
  const dirs = ['public', 'config', 'patches', 'vendor'];
  await Promise.all(dirs.map(d => mkdir(path.join(root, d), { recursive: true })));

  // Copy complete self-contained 3.0 template config, build scripts, host/feature src, SDK, patch & AE tarball
  const rootFilesToCopy = [
    'index.html',
    'quasar.config.ts',
    'uno.config.ts',
    'tsconfig.json',
    'config/directory-policy.json',
    'patches/@quasar__app-vite@3.10.2.patch',
    'vendor/nds-request-api-3.0.0-rc.1.tgz'
  ];
  const copiedFiles = await copySourceFiles(templateRoot, root, [...rootFilesToCopy, ...sourceFiles(templateRoot)]);
  const packageSpecs = await installCandidate(root, candidate);
  await writeAppBusiness(root,descriptor);

  await writeFile(
    path.join(root, 'pnpm-workspace.yaml'),
    `packages: []
onlyBuiltDependencies:
  - '@parcel/watcher'
  - esbuild
  - lightningcss
  - rolldown
shamefullyHoist: true
linkWorkspacePackages: false

patchedDependencies:
  '@quasar/app-vite@3.10.2': patches/@quasar__app-vite@3.10.2.patch
`
  );

  const pkg = {
    name,
    version: descriptor.version,
    private: true,
    type: 'module',
    packageManager: 'pnpm@10.29.2',
    engines: {
      node: '^22.22.0',
      pnpm: '>=10.29.2'
    },
    scripts: {
      dev: 'quasar dev',
      build: 'quasar build',
      'build:plugin': 'vite build -c build/vite.plugin.config.ts && node build/scripts/emit-plugin-manifest.mjs',
      preview: 'vite preview --config build/preview.config.mjs',
      postinstall: 'quasar prepare --silent',
      typecheck: 'vue-tsc --noEmit --skipLibCheck'
    },
    dependencies: {
      ...packageSpecs,
      '@iconify/vue': '5.0.1',
      '@module-federation/runtime': compatibilityVersion(candidate, '@module-federation/runtime'),
      '@tdesign-vue-next/chat': '0.7.0',
      '@vueuse/core': '14.3.0',
      dayjs: '1.11.20',
      echarts: '^6.1.0',
      nprogress: '0.2.0',
      pinia: compatibilityVersion(candidate, 'pinia'),
      quasar: '2.35.0',
      'quasar-app-extension-nds-request-api': 'file:vendor/nds-request-api-3.0.0-rc.1.tgz',
      'tdesign-icons-vue-next': compatibilityVersion(candidate, 'tdesign-icons-vue-next'),
      'tdesign-vue-next': compatibilityVersion(candidate, 'tdesign-vue-next'),
      'tvision-color': compatibilityVersion(candidate, 'tvision-color'),
      vue: compatibilityVersion(candidate, 'vue'),
      'vue-i18n': '11.4.2',
      'vue-router': compatibilityVersion(candidate, 'vue-router'),
      zod: '3.24.4'
    },
    devDependencies: {
      '@module-federation/vite': '1.26.1',
      '@quasar/app-vite': '3.10.2',
      '@tdesign-vue-next/auto-import-resolver': '0.1.8',
      '@types/node': '25.7.0',
      '@types/nprogress': '0.2.3',
      '@vitejs/plugin-vue': '6.0.6',
      less: '4.3.0',
      typescript: '6.0.3',
      unocss: '66.7.0',
      '@unocss/core': '66.7.0',
      '@unocss/preset-mini': '66.7.0',
      'magic-string': '0.30.21',
      unconfig: '7.5.0',
      'unplugin-icons': '23.0.1',
      'unplugin-vue-components': '32.0.0',
      vite: '8.3.4',
      'vue-tsc': '3.2.8'
    },
    pnpm: { overrides: packageSpecs }
  };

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

在本目录运行 \`pnpm install --prefer-offline\`（历史候选首次解析依赖）后保留锁文件，
后续使用 \`pnpm install --frozen-lockfile\`。运行 \`pnpm typecheck\` 与 \`pnpm dev\`，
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
