import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const [beforePath, afterPath] = process.argv.slice(2);
assert.ok(beforePath && afterPath,'Usage: node scripts/verify-lock-additions.mjs before.yaml after.yaml');
function graph(path) {
  const text = readFileSync(path,'utf8');
  const [preamble, tail] = text.split('\npackages:\n');
  const [packages,snapshots] = tail.split('\nsnapshots:\n');
  function entries(section) {
    const matches = [...section.matchAll(/^  (\S.*?):(?: \{\})?$/gm)];
    return new Map(matches.map((m,i)=>[m[1],section.slice(m.index,matches[i+1]?.index ?? section.length).trimEnd()]));
  }
  return { preamble, packages:entries(packages), snapshots:entries(snapshots) };
}
const a=graph(beforePath),b=graph(afterPath);
const audit={};
for(const group of ['packages','snapshots']){
  const old=a[group],next=b[group];
  const changed=[...old].filter(([k,v])=>next.get(k)!==v).map(([k])=>k);
  assert.deepEqual(changed,[],'Existing '+group+' graph changed or removed');
  audit[group]={existing:old.size,additions:[...next.keys()].filter(k=>!old.has(k)).sort()};
}
console.log(JSON.stringify(audit,null,2));
