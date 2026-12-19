#!/usr/bin/env node
import { inspectArtifact } from './artifact.mjs';
import { access, readFile, writeFile, mkdir, copyFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { parseOptions, help } from './options.mjs';
import { createOfficial, pnpm, run } from './official.mjs';
import { applyOverlay } from './overlay.mjs';
import { verifyTarget } from './target.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const options = parseOptions(process.argv.slice(2));
if (options.help) {
  console.log(help);
  process.exit(0);
}
if (process.versions.node !== '22.22.2') throw new Error('Use verified Node 22.22.2');
if (pnpm(['--version'], root, true) !== '10.29.2') throw new Error('Use verified pnpm 10.29.2');
options.target = await verifyTarget(options.target, root);
let artifact;
if (options.aeTarball) {
  await access(options.aeTarball);
  artifact = await readFile(options.aeTarball);
  inspectArtifact(artifact, options.aeVersion);
} else {
  try {
    pnpm(['view', 'quasar-app-extension-nds-request-api@' + options.aeVersion, 'version'], root, true);
  } catch {
    throw new Error(
      'Requested AE version is unavailable. Publish/verify it first or explicitly use --ae-tarball for internal tests.'
    );
  }
}
await createOfficial(options);
await applyOverlay(root, options);
if (artifact) {
  await mkdir(path.join(options.target, 'vendor'), { recursive: true });
  await copyFile(options.aeTarball, path.join(options.target, 'vendor/nds-request-api.tgz'));
  await writeFile(
    path.join(options.target, 'config/local-artifact.json'),
    JSON.stringify(
      {
        mode: 'internal-test',
        sha256: createHash('sha256').update(artifact).digest('hex'),
        version: options.aeVersion
      },
      null,
      2
    ) + '\n'
  );
}
// Reuse the validated dependency graph. Update only the changed local/registry AE supply
// and removed generator workspace importer before the output's first real install.
pnpm(['install', '--lockfile-only', '--ignore-scripts', '--no-frozen-lockfile', '--prefer-offline'], options.target);
if (options.install) pnpm(['install', '--frozen-lockfile'], options.target);
if (options.git) {
  run('git', ['init', '--initial-branch=main'], options.target);
  let identity = true;
  try {
    run('git', ['config', 'user.name'], options.target, true);
    run('git', ['config', 'user.email'], options.target, true);
  } catch {
    identity = false;
  }
  if (identity) {
    run('git', ['add', '.'], options.target);
    run('git', ['commit', '--quiet', '-m', 'chore: 初始化 NDS 工程'], options.target);
    run('git', ['branch', 'dev'], options.target);
    run('git', ['switch', 'dev'], options.target);
  } else
    console.log(
      'Git main initialized. Configure your local identity and make the first commit, then create dev. Global settings were not changed.'
    );
  if (options.repository) run('git', ['remote', 'add', 'origin', options.repository], options.target);
  if (options.install) pnpm(['setup:hooks'], options.target);
}
console.log(
  'Created ' +
    options.name +
    ' at ' +
    options.target +
    (artifact ? ' [internal tarball mode; do not publish as registry template]' : '')
);
