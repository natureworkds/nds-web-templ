import { readFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
const dependency = JSON.parse(await readFile('package.json', 'utf8')).dependencies[
  'quasar-app-extension-nds-request-api'
];
const result = spawnSync(
  process.execPath,
  ['scripts/verify-generator.mjs', ...(dependency.startsWith('file:') ? [path.resolve(dependency.slice(5))] : [])],
  { stdio: 'inherit', shell: false }
);
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
