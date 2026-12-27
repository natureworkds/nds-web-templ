import { build } from 'esbuild';
import { readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { dirname, resolve, basename } from 'node:path';

// Entry points are compiled together so Studio's maps and compiler share chunks.
// Bundle the frozen colour-library graph to resolve its extensionless ESM
// on native Node, but use the same algorithm in all browser/Node consumers.
await rm('dist', { recursive: true, force: true });
const result = await build({
  entryPoints: ['src/index.ts', 'src/official.ts', 'src/model.ts'],
  outdir: 'dist',
  bundle: true,
  format: 'esm',
  splitting: true,
  platform: 'neutral',
  mainFields: ['module', 'main'],
  target: 'es2022',
  external: ['zod'],
  legalComments: 'eof',
  metafile: true
});
const packageRoots = new Map();
for (const file of Object.keys(result.metafile.inputs)) {
  if (!file.includes('node_modules')) continue;
  let dir = dirname(resolve(file));
  for (;;) {
    try {
      const pkg = JSON.parse(await readFile(resolve(dir, 'package.json'), 'utf8'));
      if (pkg.name && pkg.version) {
        packageRoots.set(pkg.name + '@' + pkg.version, { dir, pkg });
        break;
      }
    } catch {}
    const parent = dirname(dir);
    if (parent === dir) throw new Error('Cannot identify bundled package ' + basename(file));
    dir = parent;
  }
}
const notices = ['# Bundled dependencies', 'Generated from the exact esbuild input graph. External Zod is separately declared.'];
const metadata = [];
for (const [id, { dir, pkg }] of [...packageRoots.entries()].sort(([a], [b]) => a.localeCompare(b))) {
  const files = (await readdir(dir)).filter(f => /^(license|licence|notice)(\.[a-z0-9]+)?$/i.test(f));
  notices.push('\n## ' + id, 'SPDX metadata: ' + (pkg.license ?? 'unreported'));
  if (!files.length) notices.push('Distribution contains no separate license/notice text. Review before external publication.');
  for (const file of files) notices.push('\n' + file, await readFile(resolve(dir, file), 'utf8'));
  metadata.push({ name: pkg.name, version: pkg.version, license: pkg.license ?? null, notices: files });
}
await writeFile('dist/THIRD-PARTY-NOTICES.md', notices.join('\n') + '\n');
await writeFile('dist/bundled-dependencies.json', JSON.stringify(metadata, null, 2) + '\n');
