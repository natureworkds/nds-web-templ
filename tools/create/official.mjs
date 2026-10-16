import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
const require = createRequire(import.meta.url);
export function run(command, args, cwd, capture = false) {
  const result = spawnSync(command, args, {
    cwd,
    shell: false,
    windowsHide: true,
    env: { ...process.env, PATH: path.dirname(process.execPath) + path.delimiter + process.env.PATH },
    ...(capture ? { encoding: 'utf8' } : { stdio: 'inherit' })
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error('Command failed: ' + path.basename(command) + ' ' + args.join(' '));
  return capture ? result.stdout.trim() : undefined;
}
export function pnpm(args, cwd, capture = false) {
  // pnpm 10.29.2 exports its package metadata at ".", not at "./package.json".
  const entry = path.join(path.dirname(require.resolve('pnpm')), 'bin/pnpm.cjs');
  return run(process.execPath, [entry, ...args], cwd, capture);
}
export async function createOfficial(options) {
  const packagePath = require.resolve('create-quasar/package.json');
  const metadata = JSON.parse(await readFile(packagePath, 'utf8'));
  if (metadata.version !== '5.0.32') throw new Error('Unverified create-quasar version');
  // Version-bound official internal API: install=false lets us apply patches before first install.
  const { createProjectFolder } = await import(
    pathToFileURL(path.join(path.dirname(packagePath), 'lib/create-project-folder.js')).href
  );
  await createProjectFolder({
    template: 'app',
    preset: ['typescript', 'sass', 'pinia'],
    name: options.name,
    product: options.product,
    description: options.description,
    author: options.author,
    defaults: true,
    overwrite: false,
    'no-git': true,
    install: false,
    packageManagerList: ['pnpm'],
    projectFolder: options.target,
    projectFolderName: path.basename(options.target)
  });
}
