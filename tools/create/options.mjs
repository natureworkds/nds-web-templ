import path from 'node:path';
export function parseOptions(args) {
  const result = { ui: 'naive', base: '/', aeVersion: '3.0.0-alpha.13', install: true, git: true };
  const keys = new Map([
    ['name', 'name'],
    ['product', 'product'],
    ['description', 'description'],
    ['author', 'author'],
    ['ui', 'ui'],
    ['base', 'base'],
    ['repository', 'repository'],
    ['proxy-target', 'proxyTarget'],
    ['ae-tarball', 'aeTarball'],
    ['ae-version', 'aeVersion']
  ]);
  for (let index = 0; index < args.length; index++) {
    const arg = args[index];
    if (arg === '--help' || arg === '-h') {
      result.help = true;
      continue;
    }
    if (arg === '--no-install') {
      result.install = false;
      continue;
    }
    if (arg === '--no-git') {
      result.git = false;
      continue;
    }
    if (!arg.startsWith('--')) {
      if (result.target) throw new Error('Only one output directory is allowed');
      result.target = path.resolve(arg);
      continue;
    }
    const separator = arg.indexOf('=');
    const key = separator < 0 ? arg.slice(2) : arg.slice(2, separator);
    const name = keys.get(key);
    if (!name) throw new Error('Unsupported option: --' + key);
    const value = separator < 0 ? args[++index] : arg.slice(separator + 1);
    if (!value || value.startsWith('--')) throw new Error('Missing value: --' + key);
    result[name] = value;
  }
  if (result.help) return result;
  if (!result.target) throw new Error('An output directory is required');
  result.name ??= path
    .basename(result.target)
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '-');
  if (!/^(?:@[a-z0-9-]+\/)?[a-z][a-z0-9-]*$/.test(result.name)) throw new Error('Invalid npm package name');
  if (!['naive', 'antd'].includes(result.ui)) throw new Error('UI must be naive or antd');
  if (!result.base.startsWith('/') || !result.base.endsWith('/') || /[?#\\\s]|\.\./.test(result.base))
    throw new Error('Deployment base must be an absolute URL path ending in /');
  if (!/^\d+\.\d+\.\d+(?:-[a-zA-Z0-9.-]+)?$/.test(result.aeVersion)) throw new Error('AE version must be exact semver');
  for (const key of ['repository', 'proxyTarget']) {
    if (!result[key]) continue;
    const url = new URL(result[key]);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password)
      throw new Error('Invalid ' + key + ' URL');
  }
  result.product ??= result.name;
  result.description ??= '基于 NDS 的 Quasar 应用';
  result.author ??= 'NDS contributors';
  if (result.aeTarball) result.aeTarball = path.resolve(result.aeTarball);
  return result;
}
export const help = `Create an NDS application from create-quasar 5.0.32 + a verified NDS overlay.
Usage: pnpm exec node tools/create/index.mjs <directory> [options]
  --name <npm-name> --product <title> --description <text> --author <text>
  --ui naive|antd --base /path/ --repository <https-url> --proxy-target <http-url>
  --ae-version <exact-version>  Published registry version (default: 3.0.0-alpha.13; unpublished, use --ae-tarball; verified before writing)
  --ae-tarball <file.tgz>      Explicit internal test mode; copied inside the output directory
  --no-install --no-git
Nonempty targets are rejected. No push, global config changes or authentication are performed.`;
