import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { inspectPackageArtifact } from './artifact.mjs';
import { isExactVersion } from './v3-options.mjs';

export const APP_PACKAGES=['@nds/access','@nds/hooks','@nds/platform-runtime','@nds/plugin-sdk','@nds/shell','@nds/theme-core','@nds/theme-runtime','@nds/theme-studio','@nds/uno-preset','@nds/utils'];
export const SDK_PACKAGES=['@nds/plugin-sdk'];
const sha = bytes => createHash('sha256').update(bytes).digest('hex');

export async function readCandidate(directory, names) {
  const source = directory || process.env.NDS_PACKAGE_CANDIDATE;
  if (!source) throw new Error('Select a verified unpublished candidate with --candidate-dir or NDS_PACKAGE_CANDIDATE; run release:prepare in the template first.');
  const dir = path.resolve(source);
  const bytes = await readFile(path.join(dir,'compatibility.json'));
  const manifest = JSON.parse(bytes);
  assert.equal(manifest.schemaVersion,1,'Unsupported candidate schema');
  assert.equal(manifest.state,'unpublished-candidate','Only verified local candidate mode is enabled; registry release requires separate approval');
  assert.match(manifest.sourceCommit,/^[a-f0-9]{40}$/);
  assert.match(manifest.lockSha256,/^[a-f0-9]{64}$/);
  assert.match(manifest.evidenceSha256,/^[a-f0-9]{64}$/);
  assert.equal(new Set(manifest.packages.map(p=>p.name)).size,manifest.packages.length,'Duplicate candidate package');
  assert.deepEqual(manifest.packages.map(p=>p.name).sort(),[...APP_PACKAGES].sort(),'Incomplete framework candidate');
  assert.ok(manifest.packages.find(p=>p.name==='@nds/plugin-sdk')?.version.startsWith('3.'),'This V3 generator requires the SDK 3 contract');
  const records=[];
  const readChecked = async (filename,digest) => {
    assert.equal(path.basename(filename),filename,'Unsafe archive filename');
    assert.ok(!/[\\/]/.test(filename),'Unsafe archive filename');
    assert.match(digest,/^[a-f0-9]{64}$/);
    const content=await readFile(path.join(dir,filename));
    assert.equal(sha(content),digest,'Candidate digest mismatch: '+filename);
    return content;
  };
  for(const name of names){
    const p=manifest.packages.find(entry=>entry.name===name);
    assert.ok(p && isExactVersion(p.version),'Missing or invalid package '+name);
    const archive=await readChecked(p.archive,p.sha256);
    const {pkg,entries}=inspectPackageArtifact(archive,name,p.version);
    assert.ok(entries.has('package/LICENSE')&&entries.has('package/README.md'),'Package license/README absent');
    assert.ok([...entries.keys()].some(name=>name.startsWith('package/dist/')),'Package not compiled');
    const sbom=await readChecked(p.sbom,p.sbomSha256);
    const bom=JSON.parse(sbom);
    assert.equal(bom.bomFormat,'CycloneDX');
    assert.deepEqual([bom.metadata.component.name,bom.metadata.component.version],[name,p.version]);
    assert.deepEqual(pkg.dependencies??{},p.dependencies);
    assert.deepEqual(pkg.peerDependencies??{},p.peers);
    records.push({entry:p,archive,sbom});
  }
  const themes=manifest.packages.filter(p=>['@nds/theme-core','@nds/theme-runtime','@nds/theme-studio'].includes(p.name));
  assert.equal(new Set(themes.map(p=>p.version)).size,1,'Theme version group mismatch');
  return { manifest, digest:sha(bytes), records };
}

export async function installCandidate(root, candidate) {
  const dest=path.join(root,'vendor','nds-packages');
  await mkdir(dest,{recursive:true});
  const specs={};
  for(const {entry,archive,sbom} of candidate.records){
    await writeFile(path.join(dest,entry.archive),archive,{flag:'wx'});
    await writeFile(path.join(dest,entry.sbom),sbom,{flag:'wx'});
    specs[entry.name]='file:vendor/nds-packages/'+entry.archive;
  }
  await writeFile(path.join(dest,'candidate.lock.json'),JSON.stringify({
    schemaVersion:1,state:candidate.manifest.state,sourceCommit:candidate.manifest.sourceCommit,
    catalogSha256:candidate.digest,lockSha256:candidate.manifest.lockSha256,evidenceSha256:candidate.manifest.evidenceSha256,
    compatibility:candidate.manifest.compatibility,packages:candidate.records.map(r=>r.entry)
  },null,2)+'\n',{flag:'wx'});
  return specs;
}

export function compatibilityVersion(candidate, name) {
  const record=candidate.manifest.compatibility[name];
  assert.ok(record?.installed && isExactVersion(record.installed),'Missing fixed compatible version: '+name);
  return record.installed;
}
