import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, copyFileSync, writeFileSync, symlinkSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { releasePlan } from '../scripts/release-plan.mjs';
import { publicPackages, readJson, sh, themeGroup, parseArchiveListing, isNotice, commandInvocation } from '../scripts/release-policy.mjs';

const repo = resolve(import.meta.dirname, '..');
function fixture(t) {
  const cwd = mkdtempSync(join(tmpdir(), 'nds-release-plan-test-'));
  t.after(()=>rmSync(cwd,{recursive:true,force:true}));
  const copies = ['package.json','pnpm-workspace.yaml','.changeset/config.json','.changeset/README.md','packages/scripts/package.json','tools/create/package.json',
    ...publicPackages(repo).map(p=>p.path.slice(repo.length+1)+'/package.json')];
  for(const f of copies){ const target=join(cwd,f);mkdirSync(dirname(target),{recursive:true});copyFileSync(join(repo,f),target); }
  symlinkSync(join(repo,'node_modules'),join(cwd,'node_modules'),process.platform==='win32'?'junction':'dir');
  writeFileSync(join(cwd,'.gitignore'),'node_modules\n');
  sh(cwd,'git',['init','-b','feat/v3-rebuild']);
  sh(cwd,'git',['add','.']);
  sh(cwd,'git',['-c','user.name=Fixture','-c','user.email=fixture@example.invalid','commit','-m','fixture']);
  return cwd;
}
function change(cwd,name,type='patch') {
  writeFileSync(join(cwd,'.changeset/verified-test.md'), '---\n"'+name+'": '+type+'\n---\n\nFixture-only change.\n');
}
const active=plan=>plan.releases.filter(r=>r.type!=='none');
const names=plan=>active(plan).map(r=>r.name).sort();
test('root-only change does not release framework packages',t=>{
  const cwd=fixture(t);writeFileSync(join(cwd,'business-only.ts'),'export const value=1;');
  assert.deepEqual(active(releasePlan(cwd)),[]);
});
test('utils patch only; shell patch only; theme fixed group all three',t=>{
  const cwd=fixture(t);
  change(cwd,'@nds/utils');
  let plan=releasePlan(cwd);assert.deepEqual(names(plan),['@nds/utils']);assert.equal(active(plan)[0].newVersion,'2.2.1');
  change(cwd,'@nds/shell');plan=releasePlan(cwd);assert.deepEqual(names(plan),['@nds/shell']);
  change(cwd,'@nds/theme-core');plan=releasePlan(cwd);assert.deepEqual(names(plan),[...themeGroup].sort());
  assert.equal(new Set(active(plan).map(r=>r.newVersion)).size,1);
});
test('SDK independent patch and breaking peer relationship are visible in plan',t=>{
  const cwd=fixture(t);change(cwd,'@nds/plugin-sdk');assert.deepEqual(names(releasePlan(cwd)),['@nds/plugin-sdk']);
  change(cwd,'@nds/plugin-sdk','major');const plan=releasePlan(cwd);
  assert.ok(names(plan).includes('@nds/plugin-sdk'));
  assert.ok(names(plan).includes('@nds/platform-runtime'),'SDK major must expose platform dependency impact');
});
test('author tool is outside release set',t=>{
  const cwd=fixture(t);change(cwd,'@nds/scripts');assert.deepEqual(names(releasePlan(cwd)),[]);
  writeFileSync(join(cwd,'.changeset/verified-test.md'),'---\n"@nds/scripts": patch\n"@nds/utils": patch\n---\n\nMixed change.\n');
  assert.throws(()=>releasePlan(cwd),/ignored|skip/i);
});
test('Access can be independently versioned after host integration',t=>{
  const cwd=fixture(t);
  assert.ok(publicPackages(cwd).some(p=>p.manifest.name==='@nds/access'));
  change(cwd,'@nds/access');
  assert.deepEqual(names(releasePlan(cwd)),['@nds/access']);
});
test('real Changesets version only in disposable fixture updates fixed group and changelog; no commit, tag, remote',t=>{
  const cwd=fixture(t);change(cwd,'@nds/theme-core');const plan=releasePlan(cwd);
  const oldHead=sh(cwd,'git',['rev-parse','HEAD']).trim();
  sh(cwd,'pnpm',['exec','changeset','version']);
  for(const p of publicPackages(cwd)){
    const expected=active(plan).find(r=>r.name===p.manifest.name);
    const orig=publicPackages(repo).find(r=>r.manifest.name===p.manifest.name).manifest;
    assert.equal(p.manifest.version,expected?.newVersion??orig.version);
    if(expected) {
      const changelog=readFileSync(join(p.path,'CHANGELOG.md'),'utf8');
      assert.ok(changelog.includes('## '+expected.newVersion));
      if(p.manifest.name==='@nds/theme-core') assert.match(changelog,/Fixture-only change/);
      else assert.ok(changelog.includes('@nds/theme-core@'+expected.newVersion),'Fixed dependents log the actual updated core');
    }
  }
  assert.equal(readJson(join(cwd,'package.json')).version,readJson(join(repo,'package.json')).version);
  assert.equal(sh(cwd,'git',['rev-parse','HEAD']).trim(),oldHead);
  assert.equal(sh(cwd,'git',['tag']).trim(),'');assert.equal(sh(cwd,'git',['remote']).trim(),'');
});
test('SDK breaking candidate version exposes actual peer rewrite for human review',t=>{
  const cwd=fixture(t);change(cwd,'@nds/plugin-sdk','major');const plan=releasePlan(cwd);
  sh(cwd,'pnpm',['exec','changeset','version']);
  const sdk=readJson(join(cwd,'packages/plugin-sdk/package.json'));
  const platform=readJson(join(cwd,'packages/platform-runtime/package.json'));
  assert.equal(sdk.version,'4.0.0');
  assert.equal(platform.version,active(plan).find(r=>r.name===platform.name).newVersion);
  assert.equal(platform.peerDependencies['@nds/plugin-sdk'],'^4.0.0');
  assert.equal(readJson(join(cwd,'packages/shell/package.json')).version,readJson(join(repo,'packages/shell/package.json')).version);
  assert.equal(sh(cwd,'git',['tag']).trim(),'');
});

test('tar listing parses exact LF and Windows CRLF lines, preserving all notice names',()=>{
  const expected=['package/LICENSE','package/THIRD_PARTY_NOTICE.md','package/dist/index.js','package/LICENSE data '];
  for(const sep of ['\n','\r\n']) {
    const members=parseArchiveListing(expected.join(sep)+sep);
    assert.deepEqual(members,expected);
    assert.deepEqual(members.filter(isNotice),expected.slice(0,2));
  }
  assert.throws(()=>parseArchiveListing('package/LICENSE\rX\n'),/Invalid archive member/);
  assert.throws(()=>parseArchiveListing('package/LICENSE\r\npackage/LICENSE\r\n'),/Duplicate archive member/);
  assert.throws(()=>parseArchiveListing('package/LICENSE\n\n'),/Invalid archive member/);
});

test('pinned pnpm JS entry is invoked with positional arguments, never shell interpolation',()=>{
  const before=process.env.NDS_TEST_PNPM;
  try {
    const cli='C:\\isolated tooling\\node_modules\\pnpm\\bin\\pnpm.cjs';
    process.env.NDS_TEST_PNPM=cli;
    const args=['--filter','@nds/theme-core','pack','--pack-destination','C:\\candidate output'];
    assert.deepEqual(commandInvocation('pnpm',args),{program:process.execPath,args:[cli,...args]});
    assert.deepEqual(commandInvocation('tar',['-tzf','candidate path.tgz']),{program:'tar',args:['-tzf','candidate path.tgz']});
  } finally {
    if(before===undefined)delete process.env.NDS_TEST_PNPM; else process.env.NDS_TEST_PNPM=before;
  }
});
