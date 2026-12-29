import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { APP_PACKAGES, LOCK_FILES, LOCK_CATALOG, readCandidate } from '../tools/create/candidate.mjs';
import { dependencyDigest, expectedPackage, generatorFingerprint, sha256, validateLockImporter, verifyScaffoldEnvelope } from '../tools/create/scaffold-locks.mjs';
import { inspectPackageArtifact } from '../tools/create/artifact.mjs';
import { verifyTarget, withScaffoldTarget } from '../tools/create/target.mjs';

const root=process.cwd();
const [core,output,appProject,pluginProject]=process.argv.slice(2);
assert.ok(core&&output&&appProject&&pluginProject&&process.argv.length===6,
  'Usage: pnpm scaffold:lock-candidate <core-candidate> <new-output-dir> <validated-app-dir> <validated-plugin-dir>');
assert.equal(process.version,'v22.22.2','Use the verified Node version');
assert.ok(process.env.npm_execpath,'Run via pinned pnpm');
assert.equal(execFileSync(process.execPath,[process.env.npm_execpath,'--version'],{encoding:'utf8'}).trim(),'10.29.2','Use the verified pnpm version');
assert.equal(execFileSync('git',['status','--porcelain'],{cwd:root,encoding:'utf8'}).trim(),'','Commit reviewed scaffold source before sealing candidate');
const generatorSourceCommit=execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();
const candidate=await readCandidate(core,APP_PACKAGES,{allowLegacy:true});
assert.ok(!candidate.envelope,'Use the immutable core catalog as source, never repack a full envelope');
const bytes={},locks={},installedFiles={app:0,plugin:0};
for(const [kind,project] of [['app',appProject],['plugin',pluginProject]]){
  const dir=path.resolve(project);
  const actual=JSON.parse(await readFile(path.join(dir,'package.json'),'utf8'));
  const expected=expectedPackage(candidate,kind);
  assert.equal(dependencyDigest(actual,kind),dependencyDigest(expected,kind),'Bootstrap dependency contract mismatch: '+kind);
  bytes[kind]=await readFile(path.join(dir,'pnpm-lock.yaml'));
  await validateLockImporter(bytes[kind],expected,kind,root);
  const vendor=path.join(dir,'vendor','nds-packages');
  for(const record of candidate.allRecords.filter(r=>kind==='app'||r.entry.name==='@nds/plugin-sdk')){
    assert.equal(sha256(await readFile(path.join(vendor,record.entry.archive))),record.entry.sha256,'Bootstrap vendor mismatch');
    const installed=path.join(dir,'node_modules',record.entry.name);
    const {entries}=inspectPackageArtifact(record.archive,record.entry.name,record.entry.version);
    for(const [name,content] of entries){
      if(name.endsWith('/')||!(name.startsWith('package/dist/')||name==='package/package.json'))continue;
      assert.deepEqual(await readFile(path.join(installed,name.slice('package/'.length))),content,'Installed archive content mismatch: '+record.entry.name+'/'+name);
      installedFiles[kind]++;
    }
  }
  locks[kind]={file:LOCK_FILES[kind],sha256:sha256(bytes[kind]),dependencySha256:dependencyDigest(expected,kind)};
}
const manifest={schemaVersion:1,state:'unpublished-scaffold-candidate',catalogSha256:candidate.digest,
  generatorSourceCommit,generatorSha256:await generatorFingerprint(root),node:'22.22.2',packageManager:'pnpm@10.29.2',locks,validatedInstall:{platform:process.platform,arch:process.arch,installedFiles}};
const raw=Buffer.from(JSON.stringify(manifest,null,2)+'\n');
await verifyScaffoldEnvelope({...candidate,envelope:{manifest,catalogSha256:sha256(raw),bytes}},root);
const target=await verifyTarget(path.resolve(output),root);
assert.notEqual(target,path.resolve(core),'Never overwrite original core candidate');
const result=await withScaffoldTarget(target,root,async stage=>{
  await writeFile(path.join(stage,'compatibility.json'),await readFile(path.join(path.resolve(core),'compatibility.json')),{flag:'wx'});
  for(const {entry,archive,sbom} of candidate.allRecords){
    await writeFile(path.join(stage,entry.archive),archive,{flag:'wx'});
    await writeFile(path.join(stage,entry.sbom),sbom,{flag:'wx'});
  }
  await writeFile(path.join(stage,LOCK_CATALOG),raw,{flag:'wx'});
  for(const kind of ['app','plugin'])await writeFile(path.join(stage,LOCK_FILES[kind]),bytes[kind],{flag:'wx'});
  return {manifest};
});
console.log(JSON.stringify({output:result.root,manifest},null,2));
