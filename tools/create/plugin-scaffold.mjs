import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

function normalizeContainer(id, version) {
  const normId = id.replace(/[^a-zA-Z0-9]/g, '_').replace(/^_+|_+$/g, '');
  const normVer = version.replace(/[^a-zA-Z0-9]/g, '_').replace(/^_+|_+$/g, '');
  return `${normId}__v${normVer}`;
}

export async function createPluginScaffold({ targetDir, id, version = '1.0.0', title }) {
  if (!targetDir || !id) throw new Error('targetDir and id are required');
  if (!/^[a-z0-9][a-z0-9-]*$/u.test(id)) throw new Error('Plugin id must be lowercase kebab-case');
  const displayTitle = title || id;
  const root = path.resolve(targetDir);
  const dirs = ['src/components', 'src/ai-blocks', 'src/actions', 'playground', 'scripts'];
  await Promise.all(dirs.map(d => mkdir(path.join(root, d), { recursive: true })));

  const pkg = {
    name: `@nds-plugin/${id}`,
    version,
    type: 'module',
    scripts: {
      build: 'vite build && node scripts/emit-manifest.mjs'
    },
    peerDependencies: {
      '@nds/plugin-sdk': '^3.0.0',
      pinia: '^3.0.0',
      'tdesign-vue-next': '^1.21.0',
      vue: '^3.5.0',
      'vue-router': '^5.0.0',
      zod: '^3.24.0'
    }
  };

  await writeFile(path.join(root, 'package.json'), JSON.stringify(pkg, null, 2) + '\n');
  await writeFile(
    path.join(root, 'vite.config.ts'),
    `import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { federation } from '@module-federation/vite';

export default defineConfig({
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
  build: { target: 'es2022', outDir: 'dist', cssCodeSplit: false }
});
`
  );

  await writeFile(
    path.join(root, 'src/actions/index.ts'),
    `import { z } from 'zod';
import type { AiActionSpec } from '@nds/plugin-sdk';

export const pingAction: AiActionSpec = {
  name: '${id}.ping',
  description: '${displayTitle} health probe',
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
  setup: () => () => h('div', { class: 'nds-card' }, '${displayTitle} (${id}@${version})')
});

export default defineNdsPlugin({
  id: '${id}',
  version: '${version}',
  shells: ['admin', 'screen'],
  mountPrefix: '/${id}',
  routes: [{ path: 'view', name: '${id}.view', component: MainView, meta: { title: '${displayTitle}', shell: 'admin' } }],
  actions: [pingAction]
});
`
  );

  await writeFile(
    path.join(root, 'scripts/emit-manifest.mjs'),
    `import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';

const entry = await readFile('dist/remoteEntry.js');
const integrity = 'sha256-' + createHash('sha256').update(entry).digest('base64');
const manifest = {
  id: '${id}',
  version: '${version}',
  sdkRange: '^3.0.0',
  remoteName: '${normalizeContainer(id, version)}',
  exposedModule: 'plugin',
  entry: './remoteEntry.js',
  assetsBase: './',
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
    `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8" /><title>${displayTitle} Playground</title></head><body><div id="app"></div></body></html>\n`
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
  const args = process.argv.slice(2);
  const opt = (flag, fallback) => {
    const i = args.indexOf(flag);
    return i >= 0 ? args[i + 1] : fallback;
  };
  const result = await createPluginScaffold({
    targetDir: opt('--dir', ''),
    id: opt('--id', ''),
    version: opt('--version', '1.0.0'),
    title: opt('--title', '')
  });
  console.log('Created 3.0 plugin scaffold:', result);
}
