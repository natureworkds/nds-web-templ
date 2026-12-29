import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';

export const readJson = path => JSON.parse(readFileSync(path, 'utf8'));
export const themeGroup = ['@nds/theme-core', '@nds/theme-runtime', '@nds/theme-studio'];
export const excluded = new Set(['@nds/scripts', '@nds/create', 'nds-web-templ']);
// Invoke the known pnpm JS entry directly. Windows cannot spawn a .cmd shim
// as an executable without a shell; do not fall back to shell string evaluation.
export function commandInvocation(program, args) {
  if (program !== 'pnpm') return { program, args };
  const cli = process.env.NDS_TEST_PNPM || process.env.npm_execpath;
  if (cli && /(?:^|[\\/])pnpm\.(?:cjs|mjs|js)$/i.test(cli))
    return { program: process.execPath, args: [cli, ...args] };
  if (process.platform === 'win32') throw new Error('Run via pinned pnpm or set NDS_TEST_PNPM to its JS CLI');
  return { program, args };
}
export const sh = (cwd, program, args) => {
  const invocation = commandInvocation(program, args);
  const result = spawnSync(invocation.program, invocation.args, { cwd, encoding: 'utf8', maxBuffer: 50 * 1024 * 1024 });
  assert.equal(result.status, 0, [result.stdout, result.stderr, result.error?.message].filter(Boolean).join('\n'));
  return result.stdout;
};
export function publicPackages(root) {
  const packages = readdirSync(resolve(root, 'packages'), { withFileTypes: true })
    .filter(entry => entry.isDirectory()).map(entry => {
      const path = resolve(root, 'packages', entry.name);
      return { path, manifest: readJson(resolve(path, 'package.json')) };
    }).filter(({ manifest }) => !excluded.has(manifest.name));
  assert.equal(new Set(packages.map(p => p.manifest.name)).size, packages.length, 'Duplicate package name');
  return packages;
}
export function validatePlan(plan, packages) {
  const names = new Set(packages.map(p => p.manifest.name));
  const releases = plan.releases.filter(r => r.type !== 'none');
  for (const r of releases) assert.ok(names.has(r.name), 'Not a public release candidate: ' + r.name);
  const theme = releases.filter(r => themeGroup.includes(r.name));
  if (theme.length) {
    assert.deepEqual(theme.map(r => r.name).sort(), [...themeGroup].sort(), 'Incomplete theme version group');
    assert.equal(new Set(theme.map(r => r.newVersion)).size, 1, 'Theme group version mismatch');
  }
  return plan;
}

export function archiveMemberSha(cwd, archive, member) {
  const result=spawnSync('tar',['-xOzf',archive,member],{cwd,maxBuffer:50*1024*1024});
  assert.equal(result.status,0,result.stderr?.toString() || result.error?.message);
  return createHash('sha256').update(result.stdout).digest('hex');
}

export const isNotice = member => /(^|\/)(?:[^/]*[-_])?(?:LICENSE(?:\.[^/]+)?|NOTICE(?:\.[^/]+)?|SOURCE\.md|upstream-lock\.json)$/i.test(member);

// tar stdout is LF on GNU tar and CRLF on Windows bsdtar. Normalize only
// delimiters, never trim a member name or change archive bytes/checksums.
export function parseArchiveListing(stdout) {
  const members = stdout.split(/\r?\n/);
  if (members.at(-1) === '') members.pop();
  assert.ok(members.length > 0 && members.every(member => member.length > 0 && !/[\r\0]/.test(member)), 'Invalid archive member listing');
  assert.equal(new Set(members).size, members.length, 'Duplicate archive member');
  return members;
}
