import { cp, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizeContainer } from '../../build/scripts/plugin-manifest.mjs';
import { verifyTarget, withScaffoldTarget } from './target.mjs';
import { assertPluginId, assertTitle } from './identity.mjs';
import { SDK_PACKAGES, readCandidate, installCandidate, compatibilityVersion } from './candidate.mjs';
import { parseV3Options, pluginHelp, isExactVersion } from './v3-options.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const templateRoot = path.resolve(__dirname, '../..');

export async function createPluginScaffold({ targetDir, id, version = '1.0.0', title, sdkSpec, candidateDir }) {
  if (!targetDir || !id) throw new Error('targetDir and id are required');
  assertPluginId(id);
  const displayTitle = title ?? id;
  assertTitle(displayTitle);
  if(sdkSpec) throw new Error('Use --candidate-dir to select the verified SDK archive instead of an arbitrary sdk-spec.');
  if(!isExactVersion(version)) throw new Error('Plugin version must be exact semver');
  const outputRoot = await verifyTarget(path.resolve(targetDir), templateRoot);
  const candidate=await readCandidate(candidateDir, SDK_PACKAGES);
  return withScaffoldTarget(outputRoot, templateRoot, root => writePluginScaffold(root, { id, version, displayTitle, candidate }));
}

async function writePluginScaffold(root, { id, version, displayTitle, candidate }) {
  const dirs = ['src/components', 'src/ai-blocks', 'src/actions', 'playground', 'scripts'];
  await Promise.all(dirs.map(d => mkdir(path.join(root, d), { recursive: true })));

  const sdkSpecs=await installCandidate(root,candidate);
  const resolvedSdkSpec=sdkSpecs['@nds/plugin-sdk'];

  const pkg = {
    name: `@nds-plugin/${id}`,
    version,
    private: true,
    type: 'module',
    packageManager: 'pnpm@10.29.2',
    engines: {
      node: '^22.22.0',
      pnpm: '>=10.29.2'
    },
    scripts: {
      dev: 'vite --config playground/vite.config.ts',
      'dev:playground': 'vite --config playground/vite.config.ts',
      build: 'vite build && node scripts/emit-manifest.mjs',
      preview: 'vite preview --outDir dist --host 127.0.0.1',
      typecheck: 'vue-tsc --noEmit'
    },
    peerDependencies: {
      '@nds/plugin-sdk': '^3.0.0',
      pinia: '^3.0.0',
      'tdesign-vue-next': '^1.21.0',
      vue: '^3.5.0',
      'vue-router': '^5.0.0',
      zod: '^3.24.0'
    },
    devDependencies: {
      '@module-federation/vite': '1.26.1',
      '@nds/plugin-sdk': resolvedSdkSpec,
      '@vitejs/plugin-vue': '6.0.6',
      pinia: compatibilityVersion(candidate, 'pinia'),
      'tdesign-vue-next': compatibilityVersion(candidate, 'tdesign-vue-next'),
      typescript: '6.0.3',
      vite: '8.3.4',
      'vue-tsc': '3.2.8',
      vue: compatibilityVersion(candidate, 'vue'),
      'vue-router': compatibilityVersion(candidate, 'vue-router'),
      zod: '3.24.4'
    },
    pnpm: {
      onlyBuiltDependencies: ['esbuild', 'lightningcss', 'rolldown']
    }
  };

  await writeFile(path.join(root, 'package.json'), JSON.stringify(pkg, null, 2) + '\n');
  await writeFile(
    path.join(root, 'tsconfig.json'),
    JSON.stringify(
      {
        compilerOptions: {
          target: 'ES2022',
          module: 'ESNext',
          moduleResolution: 'Bundler',
          strict: true,
          noEmit: true,
          skipLibCheck: true
        },
        include: ['src/**/*.ts', 'src/**/*.vue', 'src/**/*.d.ts', 'playground/main.ts', 'playground/*.vue']
      },
      null,
      2
    ) + '\n'
  );
  await writeFile(path.join(root, 'src/vite-env.d.ts'), '/// <reference types="vite/client" />\n');
  for (const file of ['PluginView.vue', 'plugin-view.css', 'status.svg']) {
    await cp(path.join(__dirname, 'plugin-template', file), path.join(root, 'src/components', file));
  }
  for (const [file, target] of [['Playground.vue.template','playground/Playground.vue'], ['playground-main.ts.template','playground/main.ts'], ['playground.config.ts.template','playground/vite.config.ts'], ['production-entry.html','plugin-entry.html']]) {
    await cp(path.join(__dirname, 'plugin-template', file), path.join(root, target));
  }
  await cp(path.join(templateRoot, 'build/scripts/plugin-manifest.mjs'), path.join(root, 'scripts/plugin-manifest.mjs'));
  await writeFile(
    path.join(root, 'vite.config.ts'),
    `import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { federation } from '@module-federation/vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const base = process.env.NDS_PLUGIN_BASE || './';

export default defineConfig({
  base,
  plugins: [
    vue(),
    federation({
      name: '${normalizeContainer(id, version)}',
      filename: 'remoteEntry.js',
      dts: false,
      manifest: false,
      exposes: { './plugin': './src/index.ts' },
      shared: {
        vue: { singleton: true, requiredVersion: '^3.5.0' },
        pinia: { singleton: true, requiredVersion: '^3.0.0' },
        'vue-router': { singleton: true, requiredVersion: '^5.0.0' },
        'tdesign-vue-next': { singleton: true, requiredVersion: '^1.21.0' },
        '@nds/plugin-sdk': { singleton: true, requiredVersion: '^3.0.0' }
      }
    })
  ],
  build: {
    target: 'es2022',
    outDir: 'dist',
    emptyOutDir: true,
    cssCodeSplit: false,
    assetsInlineLimit: 0,
    rollupOptions: {
      input: path.resolve(__dirname, 'plugin-entry.html')
    }
  }
});
`
  );

  await writeFile(
    path.join(root, 'src/actions/index.ts'),
    `import { z } from 'zod';
import type { AiActionSpec } from '@nds/plugin-sdk';

export const pingAction: AiActionSpec = {
  name: '${id}.ping',
  description: ${JSON.stringify(displayTitle+' health probe')},
  risk: 'read',
  allowedCallers: ['user', 'plugin', 'ai'],
  inputSchema: z.object({ echo: z.string() }),
  outputSchema: z.object({ pong: z.string() }),
  handler(input) {
    return { pong: (input as { echo: string }).echo };
  }
};
`
  );

  await writeFile(
    path.join(root, 'src/index.ts'),
    `import { defineComponent, h } from 'vue';
import { defineNdsPlugin } from '@nds/plugin-sdk';
import { pingAction } from './actions';
import PluginView from './components/PluginView.vue';

const MainView = defineComponent({
  name: 'PluginMainView',
  setup: () => () => h(PluginView, { title: ${JSON.stringify(displayTitle)}, identity: '${id}@${version}', testId: '${id}-view' })
});

export default defineNdsPlugin({
  id: '${id}',
  version: '${version}',
  shells: ['admin', 'screen'],
  mountPrefix: '/${id}',
  routes: [{ path: 'view', name: '${id}.view', component: MainView, meta: { title: ${JSON.stringify(displayTitle)}, shell: 'admin' } }],
  actions: [pingAction]
});
`
  );

  await writeFile(
    path.join(root, 'scripts/emit-manifest.mjs'),
    `import { emitPluginManifest } from './plugin-manifest.mjs';

await emitPluginManifest({
  id: '${id}', version: '${version}', outDir: 'dist',
  rawBase: process.env.NDS_PLUGIN_BASE || './',
  requiredHostCapabilities: [], shells: ['admin', 'screen']
});
`
  );

  await writeFile(
    path.join(root, 'playground/index.html'),
    `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8" /><title>${displayTitle.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')} Playground</title></head><body><div id="app"></div><script type="module" src="/main.ts"></script></body></html>\n`
  );

  await writeFile(
    path.join(root, 'plugin-skill.md'),
    `# ${displayTitle} (\`@nds-plugin/${id}\`)

- **Plugin ID**: \`${id}\`
- **Version**: \`${version}\`
- **Mount Prefix**: \`/${id}\`
- **Exported Actions**: \`${id}.ping\` (risk: \`read\`)
- **Theme Contract**: Uses only \`--td-*\` and \`--nds-*\` CSS variables.
`
  );

  await writeFile(path.join(root, 'README.md'), `# ${displayTitle}

业务插件源码（${id}@${version}）。在本目录执行 pnpm install --prefer-offline，保留生成锁；
后续执行 pnpm install --frozen-lockfile。运行 pnpm typecheck 检查 Vue SFC 和 TS，
pnpm dev 启动本地调试页面，支持 HMR；该页面使用 SDK mock，不是生产宿主。
运行 pnpm build 生成 dist/manifest.json、remoteEntry.js 与实际 CSS/资源，通过可信宿主联调。
生产构建不包含 playground，不需要单独启动 Shell、Router、主题、权限或请求运行时。
`);
  return { root, id, version, remoteName: normalizeContainer(id, version) };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const options=parseV3Options(process.argv.slice(2),'plugin');
  if(options.help)console.log(pluginHelp);
  else console.log('Created 3.0 plugin scaffold:',await createPluginScaffold(options));
}
