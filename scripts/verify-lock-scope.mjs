import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';

// For a migration adding/changing workspace importers using already locked versions.
// A planned dependency upgrade requires its own full graph review, not this gate.
const [beforePath, afterPath, ...expected] = process.argv.slice(2);
assert.ok(beforePath && afterPath && expected.length, 'Usage: node scripts/verify-lock-scope.mjs <before> <after> <importer>...');
function sections(text) {
  const start = text.indexOf('\nimporters:\n');
  const graphStart = text.indexOf('\npackages:', start);
  assert.ok(start >= 0 && graphStart > start, 'Expected pnpm lockfile with importers and packages graph');
  const body = text.slice(start + '\nimporters:\n'.length, graphStart);
  const headers = [...body.matchAll(/^  (\S+):[^\n]*$/gm)];
  const importers = new Map(headers.map((m,i)=>[
    m[1], body.slice(m.index,headers[i+1]?.index ?? body.length).trimEnd()
  ]));
  return { preamble:text.slice(0,start), importers, graph:text.slice(graphStart) };
}
const [before,after]=await Promise.all([readFile(beforePath,'utf8'),readFile(afterPath,'utf8')]);
const a=sections(before),b=sections(after);
const changed=[...new Set([...a.importers.keys(),...b.importers.keys()])].filter(k=>a.importers.get(k)!==b.importers.get(k)).sort();
const hash=text=>createHash('sha256').update(text).digest('hex');
console.log(JSON.stringify({changedImporters:changed,expected:expected.sort(),preambleEqual:a.preamble===b.preamble,graphByteIdentical:a.graph===b.graph,beforeSha256:hash(before),afterSha256:hash(after)},null,2));
assert.deepEqual(changed,expected,'Unexpected importer change');
assert.equal(a.preamble,b.preamble,'Lockfile settings/patches changed');
assert.ok(a.graph===b.graph,'Transitive package/snapshot graph changed: review separately');
