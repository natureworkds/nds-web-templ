import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

function normalizeBasePath(raw) {
  if (!raw || raw === '/') return '/';
  const trimmed = raw.replace(/^\/+|\/+$/g, '');
  return `/${trimmed}/`;
}

export async function createAppScaffold({ targetDir, name, basePath = '/' }) {
  if (!targetDir || !name) throw new Error('targetDir and name are required');
  if (!/^[a-z0-9][a-z0-9-]*$/u.test(name)) throw new Error('App name must be lowercase kebab-case');
  const root = path.resolve(targetDir);
  const normalizedBase = normalizeBasePath(basePath);
  const dirs = ['public', 'config', 'src/features', 'src/plugins', 'src/router/modules'];
  await Promise.all(dirs.map(d => mkdir(path.join(root, d), { recursive: true })));

  const pkg = {
    name,
    version: '1.0.0',
    private: true,
    type: 'module',
    scripts: {
      dev: 'quasar dev',
      build: 'quasar build',
      'build:plugin': 'vite build -c build/vite.plugin.config.ts && node build/scripts/emit-plugin-manifest.mjs',
      typecheck: 'vue-tsc --noEmit --skipLibCheck'
    },
    dependencies: {
      '@module-federation/runtime': '2.9.7',
      '@tdesign-vue-next/chat': '0.7.0',
      pinia: '3.0.4',
      quasar: '2.35.0',
      'tdesign-vue-next': '1.21.1',
      vue: '3.5.34',
      'vue-router': '5.0.7',
      zod: '3.24.4'
    },
    devDependencies: {
      '@module-federation/vite': '1.26.1',
      '@quasar/app-vite': '3.10.2',
      less: '4.3.0',
      typescript: '6.0.3',
      unocss: '^66.6.8',
      vite: '8.3.4'
    }
  };

  await writeFile(path.join(root, 'package.json'), JSON.stringify(pkg, null, 2) + '\n');
  await writeFile(
    path.join(root, '.env'),
    `VITE_BASE_URL=${normalizedBase}\nVITE_APP_TITLE=${name}\nVITE_ROUTER_HISTORY_MODE=history\n`
  );
  await writeFile(
    path.join(root, 'public/config.js'),
    `window['__NDS_CFG__'] = {
  requestDemo: false,
  origins: [{ tag: 'api', baseURL: window.location.origin + '/api/', authDomain: 'host-sso' }],
  allowedPluginOrigins: [window.location.origin],
  hostCapabilities: ['canvas-webgl', 'web-worker', 'storage-indexeddb']
};
`
  );
  await writeFile(
    path.join(root, 'README.md'),
    `# ${name}

基于 \`nds-web-templ 3.0\` 生成的 TDesign + AI 原生应用工程。

- 部署路径：\`${normalizedBase}\`
- 独立应用构建：\`pnpm build\`
- 插件导出构建：\`pnpm build:plugin\`
`
  );

  return { root, name, basePath: normalizedBase };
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
    basePath: opt('--base-path', '/')
  });
  console.log('Created 3.0 app scaffold:', result);
}
