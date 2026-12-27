import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve, join, relative } from 'node:path';
import { publicPackages, readJson, sh, themeGroup, archiveMemberSha } from './release-policy.mjs';
import { releasePlan } from './release-plan.mjs';
import { makeSbom } from './release-sbom.mjs';

const sha = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const json = (path, value) => writeFileSync(path, JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });
const root = process.cwd();
const [outputArg, evidenceArg] = process.argv.slice(2);
assert.ok(outputArg && evidenceArg && process.argv.length === 4, 'Usage: pnpm packages:pack <new-output-directory> <test-evidence-file>');
const output = resolve(outputArg), evidence = resolve(evidenceArg);
assert.ok(relative(root, output).startsWith('../'), 'Output must be outside the repository');
assert.equal(sh(root, 'git', ['status', '--porcelain']).trim(), '', 'Commit reviewed source before creating immutable candidates');
assert.equal(releasePlan(root).releases.filter(r => r.type !== 'none').length, 0, 'Review and apply pending changesets in an isolated version candidate first');
assert.ok(!existsSync(output), 'Output directory already exists; do not overwrite archives');
const evidenceDigest = sha(evidence), commit = sh(root, 'git', ['rev-parse', 'HEAD']).trim();
const lockDigest = sha(join(root, 'pnpm-lock.yaml'));
const packages = publicPackages(root);
assert.equal(new Set(packages.filter(p=>themeGroup.includes(p.manifest.name)).map(p=>p.manifest.version)).size, 1, 'Theme group not aligned');
mkdirSync(output, { recursive: true });
console.log(sh(root, 'pnpm', ['packages:build']));
const packed = [];
for (const pkg of packages) {
  const before = new Set(readdirSync(output));
  console.log(sh(root, 'pnpm', ['--filter', pkg.manifest.name, 'pack', '--pack-destination', output]));
  const files = readdirSync(output).filter(f=>f.endsWith('.tgz')&&!before.has(f));
  assert.equal(files.length, 1, 'Expected one actual archive per package');
  const archive = files[0], path = join(output, archive);
  const members = new Set(sh(root, 'tar', ['-tzf', path]).trim().split('\n'));
  const actual = JSON.parse(sh(root, 'tar', ['-xOzf', path, 'package/package.json']));
  assert.equal(actual.name, pkg.manifest.name);
  assert.equal(actual.version, pkg.manifest.version);
  assert.ok(actual.license && members.has('package/LICENSE') && members.has('package/README.md'), 'Missing license or README');
  for (const member of members) {
    const name = member.slice('package/'.length);
    const allowed = ['package.json', 'README.md', 'LICENSE', 'CHANGELOG.md', ...(actual.files ?? [])];
    assert.ok(member.startsWith('package/') && !member.split('/').includes('..') &&
      !/(^|\/)(node_modules|\.git|\.npmrc|\.env(?:\.[^/]+)?)(\/|$)/.test(member) &&
      allowed.some(f => name === f || name.startsWith(f + '/')), 'Unexpected archive member ' + member);
  }
  function verifyExport(value) {
    if (typeof value === 'string') assert.ok(members.has('package/' + value.replace(/^\.\//, '')), 'Export missing ' + value);
    else if (value) Object.values(value).forEach(verifyExport);
  }
  verifyExport(actual.exports);
  for (const [name,range] of Object.entries({...actual.dependencies,...actual.peerDependencies})) assert.ok(!range.startsWith('workspace:'), 'Unresolved workspace dependency: ' + name);
  const notices = [...members].filter(member=>/(^|\/)(LICENSE(?:\.[^/]+)?|NOTICE(?:\.[^/]+)?|SOURCE\.md)$/i.test(member)).sort().map(member=>({
    path: member, sha256:archiveMemberSha(root,path,member)
  }));
  const sbom = archive.replace(/\.tgz$/, '.sbom.json');
  json(join(output,sbom), makeSbom(root, pkg, actual));
  packed.push({ name: actual.name, version: actual.version, privateCandidate: !!actual.private, archive, sha256: sha(path),
    license: actual.license, licenseSha256: archiveMemberSha(root,path,'package/LICENSE'),
    notices, exports: actual.exports, dependencies: actual.dependencies ?? {}, peers: actual.peerDependencies ?? {}, sbom, sbomSha256: sha(join(output,sbom)) });
}
assert.equal(sh(root, 'git', ['status', '--porcelain']).trim(), '', 'Packaging modified tracked source');
assert.equal(sha(join(root,'pnpm-lock.yaml')),lockDigest,'Packaging changed lock');
const rootManifest = readJson(join(root,'package.json'));
const compatibility = Object.fromEntries(['vue','pinia','vue-router','tdesign-vue-next','tdesign-icons-vue-next','@module-federation/runtime','@tdesign/theme-generator','tvision-color','quasar-app-extension-nds-request-api'].map(name=>[name, { declared:rootManifest.dependencies?.[name]??rootManifest.devDependencies?.[name], installed:readJson(join(root,'node_modules',name,'package.json')).version }]));
json(join(output,'compatibility.json'), { schemaVersion: 1, state: 'unpublished-candidate', sourceCommit: commit, lockSha256: lockDigest,
  evidenceSha256: evidenceDigest, node: process.version, packageManager: rootManifest.packageManager, compatibility, packages: packed });
console.log(JSON.stringify({ output, count: packed.length, sourceCommit: commit, state: 'unpublished-candidate' },null,2));
