import { readFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
const root = process.cwd(),
  source = path.join(root, '.workbuddy/ci-request-ae');
const dependency = JSON.parse(await readFile('package.json', 'utf8')).dependencies[
  'quasar-app-extension-nds-request-api'
];
const file = path.resolve(root, dependency.slice(5));
const owned = path.resolve(root, '../.workbuddy/nds-execution/artifacts');
if (!file.startsWith(owned + path.sep)) throw new Error('Unexpected internal artifact location');
await mkdir(path.dirname(file), { recursive: true });
for (const args of [
  ['install', '--frozen-lockfile'],
  ['build:client'],
  ['--dir', 'ae', 'pack', '--pack-destination', path.dirname(file)]
]) {
  const result = spawnSync('pnpm', args, { cwd: source, stdio: 'inherit', shell: process.platform === 'win32' });
  if (result.error || result.status !== 0) throw new Error('Candidate build failed');
}
await readFile(file);
