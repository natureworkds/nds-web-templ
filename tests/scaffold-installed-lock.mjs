import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { APP_PACKAGES, readCandidate } from '../tools/create/candidate.mjs';
import { expectedPackage, sha256, validateLockImporter, verifyScaffoldEnvelope } from '../tools/create/scaffold-locks.mjs';
import { inspectPackageArtifact } from '../tools/create/artifact.mjs';

const [kind, projectArg] = process.argv.slice(2);
assert.ok(['app','plugin'].includes(kind) && projectArg && process.env.NDS_PACKAGE_CANDIDATE,
  'Usage: NDS_PACKAGE_CANDIDATE=<full-candidate> node tests/scaffold-installed-lock.mjs app|plugin <generated-project>');
const project = path.resolve(projectArg), root = process.cwd();
const candidate = await readCandidate(process.env.NDS_PACKAGE_CANDIDATE, APP_PACKAGES);
const envelope = await verifyScaffoldEnvelope(candidate, root);
const lockBytes = await readFile(path.join(project,'pnpm-lock.yaml'));
assert.deepEqual(lockBytes,envelope.bytes[kind],'Installed project changed the supplied lock');
const pkg = expectedPackage(candidate,kind);
const lock = await validateLockImporter(lockBytes,pkg,kind,root);
const direct = {...lock.importers['.'].dependencies,...lock.importers['.'].devDependencies};
const verified = [];
let archiveFilesCompared=0;
for(const [name,record] of Object.entries(direct)){
  const installed=path.join(project,'node_modules',name);
  const actual=JSON.parse(await readFile(path.join(installed,'package.json'),'utf8'));
  assert.equal(actual.name,name);
  if(record.specifier.startsWith('file:')){
    const archive=await readFile(path.join(project,record.specifier.slice(5)));
    const publicRecord=candidate.allRecords.find(r=>r.entry.name===name);
    if(publicRecord) {
      assert.equal(sha256(archive),publicRecord.entry.sha256,'Vendor archive changed: '+name);
      assert.equal(actual.version,publicRecord.entry.version);
    } else {
      assert.equal(actual.version,candidate.manifest.compatibility[name].installed);
      const templateArchive=await readFile(path.join(root,record.specifier.slice(5)));
      assert.equal(sha256(archive),sha256(templateArchive),'Frozen AE archive changed');
    }
    const {entries}=inspectPackageArtifact(archive,name,actual.version);
    for(const [file,content] of entries){
      if(file.endsWith('/')||!(file.startsWith('package/dist/')||file==='package/package.json'))continue;
      assert.deepEqual(await readFile(path.join(installed,file.slice(8))),content,'Installed archive bytes changed: '+name+'/'+file);
      archiveFilesCompared++;
    }
  } else {
    assert.equal(actual.version,record.version.split('(')[0],'Installed direct version drift: '+name);
  }
  verified.push({name,version:actual.version});
}
console.log(JSON.stringify({kind,lockSha256:sha256(lockBytes),directCount:verified.length,archiveFilesCompared,verified},null,2));
