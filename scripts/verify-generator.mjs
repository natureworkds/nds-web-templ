import assert from 'node:assert/strict';
import { readFile, mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const artifact = process.argv[2] ? path.resolve(process.argv[2]) : undefined;
const manifest = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));
const version = manifest.dependencies['quasar-app-extension-nds-request-api'];
if (!artifact && !/^\d+\.\d+\.\d+$/.test(version))
  throw new Error('Unpublished mode requires an explicit tarball argument');
const pnpm = process.env.npm_execpath;
if (!pnpm) throw new Error('Run through pnpm run test:generator:integration');
const evidence = path.resolve(root, '..', '.workbuddy');
await mkdir(evidence, { recursive: true });
const output = await mkdtemp(path.join(evidence, 'generator-validation-'));
function run(file, args, cwd) {
  const env = { ...process.env };
  delete env.UI_LIB;
  const result = spawnSync(process.execPath, [file, ...args], {
    cwd,
    stdio: 'inherit',
    shell: false,
    windowsHide: true,
    env
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error('Generated project command failed: ' + args.join(' '));
}
const results = [];
for (const [ui, base] of [
  ['naive', '/'],
  ['antd', '/nds-demo/']
]) {
  const target = path.join(output, ui + ' application');
  const args = [
    target,
    '--name',
    'nds-' + ui + '-verification',
    '--product',
    'NDS ' + ui + ' 验收',
    '--ui',
    ui,
    '--base',
    base,
    '--no-git',
    ...(artifact ? ['--ae-tarball', artifact] : ['--ae-version', version])
  ];
  run(path.join(root, 'tools/create/index.mjs'), args, root);
  const generated = JSON.parse(await readFile(path.join(target, 'package.json'), 'utf8'));
  assert.equal(generated.name, 'nds-' + ui + '-verification');
  assert.equal(JSON.parse(await readFile(path.join(target, 'docs/memory/error-index.json'), 'utf8')).errors.length, 0);
  assert.deepEqual(
    JSON.parse(await readFile(path.join(target, 'config/governance-exceptions.json'), 'utf8')).migrationBaseline,
    {}
  );
  for (const script of ['typecheck', 'test:governance', 'check:governance', 'build'])
    run(pnpm, ['run', script], target);
  run(path.join(root, 'scripts/verify-generated-dev.mjs'), [target, ui, base], root);
  run(path.join(target, 'scripts/measure-production.mjs'), [ui, base], target);
  results.push({ ui, base, target, passed: true });
  console.log('Generated ' + ui + ' install/type/governance/build/production checks passed at ' + target);
}

await mkdir(path.join(root, '.workbuddy/verification'), { recursive: true });
await writeFile(
  path.join(root, '.workbuddy/verification/generator.json'),
  JSON.stringify({ node: process.version, platform: process.platform, output, results }, null, 2)
);
