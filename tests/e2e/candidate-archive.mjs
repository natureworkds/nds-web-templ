import assert from 'node:assert/strict';
import { constants, copyFileSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';

const sha = file => createHash('sha256').update(readFileSync(file)).digest('hex');
export function copyCandidateArchive(name,destination) {
  const source=process.env.NDS_PACKAGE_CANDIDATE;
  if(!source||name==='@nds/scripts')return false;
  const candidate=JSON.parse(readFileSync(path.join(source,'compatibility.json'),'utf8'));
  const p=candidate.packages.find(p=>p.name===name);
  assert.ok(p,'Candidate catalog lacks '+name);
  assert.equal(path.basename(p.archive),p.archive);
  const from=path.join(source,p.archive),to=path.join(destination,p.archive);
  assert.equal(sha(from),p.sha256,'Original archive digest '+name);
  copyFileSync(from,to,constants.COPYFILE_EXCL);
  assert.equal(sha(to),p.sha256,'Copied archive digest '+name);
  console.log('Exact candidate archive',JSON.stringify({name,version:p.version,sha256:p.sha256,sourceCommit:candidate.sourceCommit}));
  return true;
}
