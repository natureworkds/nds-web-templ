import { createRequire } from 'node:module';
import path from 'node:path';
import { execCommand } from '../shared/index.js';

export async function updatePkg(args: string[] = ['--deep', '-u']) {
  const require = createRequire(import.meta.url);
  const manifest = require('npm-check-updates/package.json') as { bin: { 'npm-check-updates': string } };
  const cli = path.resolve(path.dirname(require.resolve('npm-check-updates/package.json')), manifest.bin['npm-check-updates']);
  await execCommand(process.execPath, [cli, ...args], { stdio: 'inherit' });
}
