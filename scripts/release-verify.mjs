import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { basename, join, resolve } from 'node:path';
import { APP_PACKAGES, LOCK_FILES, LOCK_CATALOG, readCandidate } from '../tools/create/candidate.mjs';
import { verifyScaffoldEnvelope } from '../tools/create/scaffold-locks.mjs';
import { publicPackages, readJson, sh, themeGroup, archiveMemberSha, isNotice, parseArchiveListing } from './release-policy.mjs';

const sha = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const [directory, evidence] = process.argv.slice(2);
assert.ok(directory && process.argv.length <= 4,'Usage: pnpm packages:check <candidate-dir> [test-evidence-file]');
const root = process.cwd(), dir = resolve(directory);
const candidate=await readCandidate(dir,APP_PACKAGES,{allowLegacy:true}),manifest=candidate.manifest;
if(candidate.envelope)await verifyScaffoldEnvelope(candidate,root);
assert.equal(manifest.schemaVersion,1);
assert.equal(manifest.state,'unpublished-candidate');
assert.match(manifest.sourceCommit,/^[a-f0-9]{40}$/);
assert.match(manifest.lockSha256,/^[a-f0-9]{64}$/);
assert.match(manifest.evidenceSha256,/^[a-f0-9]{64}$/);
if(evidence)assert.equal(sha(resolve(evidence)),manifest.evidenceSha256,'Evidence fingerprint mismatch');
const expected=publicPackages(root).map(p=>p.manifest.name).sort();
const names=manifest.packages.map(p=>p.name);
assert.deepEqual([...names].sort(),expected,'Candidate package scope mismatch');
assert.equal(new Set(manifest.packages.filter(p=>themeGroup.includes(p.name)).map(p=>p.version)).size,1);
const files=new Set(['compatibility.json',...(candidate.envelope?[LOCK_CATALOG,...Object.values(LOCK_FILES)]:[])]);
for(const p of manifest.packages){
  for(const file of [p.archive,p.sbom]){
    assert.equal(file,basename(file),'Candidate path escape');
    assert.ok(!files.has(file),'Duplicate candidate artifact');
    files.add(file);
    assert.ok(existsSync(join(dir,file)), 'Candidate artifact missing: '+file);
  }
  const archive=join(dir,p.archive),sbom=join(dir,p.sbom);
  assert.equal(sha(archive),p.sha256,'Archive fingerprint mismatch '+p.name);
  assert.equal(sha(sbom),p.sbomSha256,'SBOM fingerprint mismatch '+p.name);
  const actual=JSON.parse(sh(root,'tar',['-xOzf',archive,'package/package.json']));
  assert.deepEqual([actual.name,actual.version,actual.license],[p.name,p.version,p.license]);
  assert.deepEqual(actual.dependencies??{},p.dependencies);
  assert.deepEqual(actual.peerDependencies??{},p.peers);
  assert.equal(archiveMemberSha(root,archive,'package/LICENSE'),p.licenseSha256,'Package license fingerprint mismatch');
  const actualNotices=parseArchiveListing(sh(root,'tar',['-tzf',archive])).filter(isNotice).sort();
  assert.deepEqual(p.notices.map(n=>n.path).sort(),actualNotices,'Incomplete license/provenance inventory');
  for(const notice of p.notices){
    assert.equal(archiveMemberSha(root,archive,notice.path),notice.sha256,'License/notice fingerprint mismatch');
  }
  const bom=readJson(sbom);
  assert.equal(bom.bomFormat,'CycloneDX');
  assert.deepEqual([bom.metadata.component.name,bom.metadata.component.version],[p.name,p.version]);
  const refs=new Set([bom.metadata.component['bom-ref'],...bom.components.map(c=>c['bom-ref'])]);
  assert.ok(bom.dependencies.every(edge=>refs.has(edge.ref)&&edge.dependsOn.every(ref=>refs.has(ref))),'SBOM missing component edge');
}
assert.deepEqual(readdirSync(dir).sort(),[...files].sort(),'Unexpected candidate inventory');
console.log(JSON.stringify({valid:true,state:manifest.state,packages:names.length,sourceCommit:manifest.sourceCommit,evidenceVerified:!!evidence,format:candidate.envelope?'full-scaffold':'core-only'},null,2));
