import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { verifyTarget } from './target.mjs';
import { SDK_PACKAGES, readCandidate, installCandidate, compatibilityVersion } from './candidate.mjs';
import { parseV3Options, pluginHelp, isExactVersion } from './v3-options.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const templateRoot = path.resolve(__dirname, '../..');

function normalizeContainer(id, version) {
  const normId = id.replace(/[^a-zA-Z0-9]/g, '_').replace(/^_+|_+$/g, '');
  const normVer = version.replace(/[^a-zA-Z0-9]/g, '_').replace(/^_+|_+$/g, '');
  return `${normId}__v${normVer}`;
}

export async function createPluginScaffold({ targetDir, id, version = '1.0.0', title, sdkSpec, candidateDir }) {
  if (!targetDir || !id) throw new Error('targetDir and id are required');
  if (!/^[a-z0-9][a-z0-9-]*$/u.test(id)) throw new Error('Plugin id must be lowercase kebab-case');
  const displayTitle = title || id;
  if(sdkSpec) throw new Error('Use --candidate-dir to select the verified SDK archive instead of an arbitrary sdk-spec.');
  if(!isExactVersion(version)) throw new Error('Plugin version must be exact semver');
  const root = await verifyTarget(path.resolve(targetDir), templateRoot);
  const candidate=await readCandidate(candidateDir, SDK_PACKAGES);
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
      build: 'vite build && node scripts/emit-manifest.mjs',
      preview: 'vite preview --outDir dist --host 127.0.0.1',
      typecheck: 'tsc --noEmit'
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
        include: ['src/**/*.ts']
      },
      null,
      2
    ) + '\n'
  );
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
    rollupOptions: {
      input: path.resolve(__dirname, 'playground/index.html')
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

const MainView = defineComponent({
  name: 'PluginMainView',
  setup: () => () => h('div', { class: 'nds-card', 'data-testid': '${id}-view' }, ${JSON.stringify(displayTitle+' ('+id+'@'+version+')')})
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
    `import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';

const rawBase = process.env.NDS_PLUGIN_BASE || './';
const base = rawBase.endsWith('/') ? rawBase : rawBase + '/';
const entry = await readFile('dist/remoteEntry.js');
const integrity = 'sha256-' + createHash('sha256').update(entry).digest('base64');
const manifest = {
  id: '${id}',
  version: '${version}',
  sdkRange: '^3.0.0',
  remoteName: '${normalizeContainer(id, version)}',
  exposedModule: 'plugin',
  entry: base + 'remoteEntry.js',
  assetsBase: base,
  styles: [],
  requiredHostCapabilities: [],
  shells: ['admin', 'screen'],
  integrity
};
await writeFile('dist/manifest.json', JSON.stringify(manifest, null, 2) + '\\n');
`
  );

  await writeFile(
    path.join(root, 'playground/index.html'),
    `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8" /><title>${displayTitle.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')} Playground</title></head><body><div id="app"></div></body></html>\n`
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

  return { root, id, version, remoteName: normalizeContainer(id, version) };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const options=parseV3Options(process.argv.slice(2),'plugin');
  if(options.help)console.log(pluginHelp);
  else console.log('Created 3.0 plugin scaffold:',await createPluginScaffold(options));
}
