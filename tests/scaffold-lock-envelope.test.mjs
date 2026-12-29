import assert from 'node:assert/strict';
import { cp, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { createAppScaffold } from '../tools/create/app-scaffold.mjs';
import { createPluginScaffold } from '../tools/create/plugin-scaffold.mjs';
import { sha256 } from '../tools/create/scaffold-locks.mjs';

const source = process.env.NDS_SCAFFOLD_TEST_CANDIDATE;
assert.ok(source, 'Set NDS_SCAFFOLD_TEST_CANDIDATE to the real full candidate');
const catalogName = 'scaffold-locks.json';

test('Full candidate generates unchanged verified app/plugin lock bytes on first use', async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'nds-lock-positive-'));
  try {
    const app = await createAppScaffold({targetDir:path.join(root,'new portal'),name:'lock-portal',basePath:'/portal/',candidateDir:source});
    const plugin = await createPluginScaffold({targetDir:path.join(root,'独立 plugin'),id:'lock-plugin',candidateDir:source});
    for(const [kind,project] of [['app',app],['plugin',plugin]]){
      const bytes=await readFile(path.join(project.root,'pnpm-lock.yaml'));
      assert.deepEqual(bytes,await readFile(path.join(source,kind+'.pnpm-lock.yaml')));
      const catalog=JSON.parse(await readFile(path.join(project.root,'vendor/nds-packages/candidate.lock.json'),'utf8'));
      assert.equal(catalog.scaffold.kind,kind);
      assert.equal(catalog.scaffold.lockSha256,sha256(bytes));
    }
  } finally {await rm(root,{recursive:true,force:true});}
});

test('Envelope corruption, partial inventory, mixed lock and unrelated package tampering fail before target writes', async () => {
  const cases = [
    ['unknown inventory',async dir=>writeFile(path.join(dir,'unrelated.txt'),'unknown'),/Unexpected candidate inventory/],
    ['missing plugin lock',async dir=>rm(path.join(dir,'plugin.pnpm-lock.yaml')),/Unexpected candidate inventory/],
    ['lock byte tamper',async dir=>{
      const file=path.join(dir,'app.pnpm-lock.yaml');
      await writeFile(file,Buffer.concat([await readFile(file),Buffer.from('\n# tampered\n')]));
    },/Scaffold lock digest mismatch/],
    ['mixed locks with recomputed digest',async dir=>{
      const bytes=await readFile(path.join(dir,'app.pnpm-lock.yaml'));
      await writeFile(path.join(dir,'plugin.pnpm-lock.yaml'),bytes);
      const file=path.join(dir,catalogName),catalog=JSON.parse(await readFile(file,'utf8'));
      catalog.locks.plugin.sha256=sha256(bytes);await writeFile(file,JSON.stringify(catalog));
    },/importer dependency specifiers mismatch|overrides mismatch/],
    ['catalog tamper',async dir=>{
      const file=path.join(dir,'compatibility.json'),catalog=JSON.parse(await readFile(file,'utf8'));
      catalog.sourceCommit='0'.repeat(40);await writeFile(file,JSON.stringify(catalog));
    },/Scaffold catalog mismatch/],
    ['unselected archive tamper',async dir=>{
      const catalog=JSON.parse(await readFile(path.join(dir,'compatibility.json'),'utf8'));
      const file=catalog.packages.find(p=>p.name==='@nds/theme-core').archive;
      await writeFile(path.join(dir,file),'changed');
    },/Candidate digest mismatch/],
    ['generator hash tamper',async dir=>{
      const file=path.join(dir,catalogName),catalog=JSON.parse(await readFile(file,'utf8'));
      catalog.generatorSha256='0'.repeat(64);await writeFile(file,JSON.stringify(catalog));
    },/Scaffold generator fingerprint mismatch/],
  ];
  const root = await mkdtemp(path.join(os.tmpdir(),'nds-lock-negative-'));
  try {
    for(const [name,mutate,error] of cases){
      const dir=path.join(root,name),target=path.join(root,'output');
      await cp(source,dir,{recursive:true});await mutate(dir);
      await assert.rejects(createPluginScaffold({targetDir:target,id:'negative-plugin',candidateDir:dir,legacyCandidate:true}),error,name);
      assert.ok(!(await readdir(root)).includes('output'),'No output from '+name);
    }
    const core=path.join(root,'historical core');
    await cp(source,core,{recursive:true});
    for(const file of [catalogName,'app.pnpm-lock.yaml','plugin.pnpm-lock.yaml'])await rm(path.join(core,file));
    const targetDir=path.join(root,'default-reject');
    await assert.rejects(createPluginScaffold({targetDir,id:'legacy-test',candidateDir:core}),/Full scaffold lock envelope required/);
    assert.ok(!(await readdir(root)).includes('default-reject'));
    const old=await createPluginScaffold({targetDir,id:'legacy-test',candidateDir:core,legacyCandidate:true});
    assert.ok(!(await readdir(old.root)).includes('pnpm-lock.yaml'),'Explicit legacy does not promise frozen lock');
  } finally {await rm(root,{recursive:true,force:true});}
});
