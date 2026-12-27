import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';

export const readJson = path => JSON.parse(readFileSync(path, 'utf8'));
export const themeGroup = ['@nds/theme-core', '@nds/theme-runtime', '@nds/theme-studio'];
// Access is provisional during M4-01. The G3 nine-package catalog remains immutable;
// enroll Access together with the host/generator in M4-02, not in an isolated contract change.
export const excluded = new Set(['@nds/scripts', '@nds/create', 'nds-web-templ', '@nds/access']);
export const sh = (cwd, program, args) => {
  const result = spawnSync(program, args, { cwd, encoding: 'utf8', maxBuffer: 50 * 1024 * 1024 });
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
