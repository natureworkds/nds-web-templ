import { cp, mkdir, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const templateRoot = path.resolve(__dirname, '../..');

function normalizeBasePath(raw) {
  if (!raw || raw === '/') return '/';
  const trimmed = raw.replace(/^\/+|\/+$/g, '');
  return `/${trimmed}/`;
}

async function copyTreeCounting(src, dest, skipNames = new Set(['node_modules', 'dist', '.quasar'])) {
  let count = 0;
  await mkdir(dest, { recursive: true });
  const entries = await readdir(src, { withFileTypes: true });
  for (const entry of entries) {
    if (skipNames.has(entry.name)) continue;
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      count += await copyTreeCounting(srcPath, destPath, skipNames);
    } else {
      await cp(srcPath, destPath);
      count += 1;
    }
  }
  return count;
}

export async function createAppScaffold({ targetDir, name, basePath = '/', productKind = 'hybrid' }) {
  if (!targetDir || !name) throw new Error('targetDir and name are required');
  if (!/^[a-z0-9][a-z0-9-]*$/u.test(name)) throw new Error('App name must be lowercase kebab-case');
  if (!['admin', 'screen', 'hybrid'].includes(productKind))
    throw new Error('Product kind must be admin, screen or hybrid');
  const root = path.resolve(targetDir);
  const normalizedBase = normalizeBasePath(basePath);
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
  let copiedFiles = 0;
  for (const rel of rootFilesToCopy) {
    await cp(path.join(templateRoot, rel), path.join(root, rel));
    copiedFiles += 1;
  }
  copiedFiles += await copyTreeCounting(path.join(templateRoot, 'build'), path.join(root, 'build'));
  copiedFiles += await copyTreeCounting(path.join(templateRoot, 'src'), path.join(root, 'src'));
  // Until approved package publication, vend the same workspace source (M3 replaces this with versioned tarballs).
  for (const pkg of ['plugin-sdk', 'platform-runtime', 'theme-core', 'theme-runtime', 'theme-studio', 'shell']) {
    copiedFiles += await copyTreeCounting(path.join(templateRoot, 'packages', pkg), path.join(root, 'packages', pkg));
  }

  await writeFile(
    path.join(root, 'pnpm-workspace.yaml'),
    `packages:
  - 'packages/*'
onlyBuiltDependencies:
  - '@parcel/watcher'
  - esbuild
  - lightningcss
  - rolldown
shamefullyHoist: true
linkWorkspacePackages: true

patchedDependencies:
  '@quasar/app-vite@3.10.2': patches/@quasar__app-vite@3.10.2.patch
`
  );

  const pkg = {
    name,
    version: '1.0.0',
    private: true,
    type: 'module',
    packageManager: 'pnpm@10.29.2',
    engines: {
      node: '^22.22.0',
      pnpm: '>=10.29.2'
    },
    scripts: {
      'packages:build': 'pnpm --filter @nds/plugin-sdk build && pnpm --filter @nds/platform-runtime build && pnpm --filter @nds/theme-core build && pnpm --filter @nds/theme-runtime build && pnpm --filter @nds/theme-studio build && pnpm --filter @nds/shell build',
      dev: 'pnpm packages:build && quasar dev',
      build: 'pnpm packages:build && quasar build',
      'build:plugin': 'pnpm packages:build && vite build -c build/vite.plugin.config.ts && node build/scripts/emit-plugin-manifest.mjs',
      preview: 'vite preview --outDir dist/spa --host 127.0.0.1',
      postinstall: 'pnpm packages:build && quasar prepare --silent',
      typecheck: 'pnpm packages:build && vue-tsc --noEmit --skipLibCheck'
    },
    dependencies: {
      '@iconify/vue': '5.0.1',
      '@module-federation/runtime': '2.9.7',
      '@nds/plugin-sdk': 'workspace:*',
      '@nds/platform-runtime': 'workspace:*',
      '@nds/theme-core': 'workspace:*',
      '@nds/theme-runtime': 'workspace:*',
      '@nds/theme-studio': 'workspace:*',
      '@nds/shell': 'workspace:*',
      '@tdesign-vue-next/chat': '0.7.0',
      '@vueuse/core': '14.3.0',
      dayjs: '1.11.20',
      echarts: '^6.1.0',
      nprogress: '0.2.0',
      pinia: '3.0.4',
      quasar: '2.35.0',
      'quasar-app-extension-nds-request-api': 'file:vendor/nds-request-api-3.0.0-rc.1.tgz',
      'tdesign-icons-vue-next': '^0.4.12',
      'tdesign-vue-next': '1.21.1',
      'tvision-color': '1.6.0',
      vue: '3.5.34',
      'vue-i18n': '11.4.2',
      'vue-router': '5.0.7',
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
      unocss: '^66.6.8',
      'unplugin-icons': '23.0.1',
      'unplugin-vue-components': '32.0.0',
      vite: '8.3.4',
      'vue-tsc': '3.2.8'
    }
  };

  await writeFile(path.join(root, 'package.json'), JSON.stringify(pkg, null, 2) + '\n');
  await writeFile(
    path.join(root, '.env'),
    `VITE_BASE_URL=${normalizedBase}\nVITE_APP_TITLE=${name}\nVITE_APP_ID=${name}\nVITE_ROUTER_HISTORY_MODE=history\nVITE_NDS_PRODUCT_KIND=${productKind}\n`
  );
  await writeFile(
    path.join(root, 'public/config.js'),
    `window['__NDS_CFG__'] = {
  requestDemo: false,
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

- 部署路径：\`${normalizedBase}\`
- 产品形态：${productKind}（通过 VITE_NDS_PRODUCT_KIND 配置）
- 独立应用构建：\`pnpm build\`
- 插件导出构建：\`pnpm build:plugin\`
`
  );

  return { root, name, basePath: normalizedBase, productKind, copiedFiles };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const opt = (flag, fallback) => {
    const i = args.indexOf(flag);
    return i >= 0 ? args[i + 1] : fallback;
  };
  const result = await createAppScaffold({
    targetDir: opt('--dir', ''),
    name: opt('--name', ''),
    basePath: opt('--base-path', '/'),
    productKind: opt('--product-kind', 'hybrid')
  });
  console.log('Created 3.0 app scaffold:', result);
}
