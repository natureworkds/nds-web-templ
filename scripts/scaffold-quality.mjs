/** Local quality orchestration draft. CI activation requires separate approval. */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, writeFile, readFile, mkdir, realpath, readdir } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
const repo=process.cwd(), mode=process.argv[2], pnpm=process.env.NDS_TEST_PNPM||process.env.npm_execpath;
assert.ok(pnpm,'Run with pinned pnpm');
assert.ok(['unit','consumer','composition','release'].includes(mode),'Supported modes: unit, consumer, composition, release');
const root=process.env.NDS_SCAFFOLD_PROOF_DIR||os.tmpdir();
await mkdir(root,{recursive:true});
const base=await realpath(root);
assert.ok(!base.startsWith(repo+path.sep)&&base!==repo,'Use an external proof directory');
const out=await mkdtemp(path.join(base,'nds-scaffold-proof-'));
let summary=[];
async function run(name,args,env={}){
 const result=spawnSync(process.execPath,[pnpm,...args],{cwd:repo,env:{...process.env,...env},encoding:'utf8',maxBuffer:40*1024*1024});
 await writeFile(path.join(out,name+'.log'),(result.stdout||'')+'\n'+(result.stderr||''));
 summary.push({name,exit:result.status});await writeFile(path.join(out,'exits.json'),JSON.stringify(summary,null,2));
 assert.equal(result.status,0,name+' failed; proof '+out);
}
const unit=async()=>{
 await run('types',['typecheck']);
 const unitFiles=(await readdir(path.join(repo,'tests/unit'))).filter(f=>f.endsWith('.test.ts')).sort().map(f=>path.join('tests/unit',f)); assert.ok(unitFiles.length); await run('root-unit',['exec','node','--import','tsx','--test',...unitFiles]);
 assert.ok(process.env.NDS_PACKAGE_CANDIDATE,'Set full scaffold candidate for envelope tests'); await run('scaffold-unit',['exec','node','--test','tests/scaffold-safety.test.mjs','tests/scaffold-manifest.test.mjs','tests/scaffold-lock-envelope.test.mjs'],{NDS_SCAFFOLD_TEST_CANDIDATE:process.env.NDS_PACKAGE_CANDIDATE});
 await run('release-plan',['test:release:plan']);
 await run('governance',['check:governance']);await run('governance-tests',['test:governance']);
};
const verify=async()=>{
 assert.ok(process.env.NDS_PACKAGE_CANDIDATE&&process.env.NDS_ORIGINAL_PACKAGE_EVIDENCE,'Set exact candidate and original pack evidence');
 await run('candidate',['packages:check',process.env.NDS_PACKAGE_CANDIDATE,process.env.NDS_ORIGINAL_PACKAGE_EVIDENCE]);
 const catalog=JSON.parse(await readFile(path.join(process.env.NDS_PACKAGE_CANDIDATE,'scaffold-locks.json'),'utf8'));assert.equal(catalog.state,'unpublished-scaffold-candidate');
};
const consumer=async()=>{
 await verify();await run('root-hybrid',['build'],{VITE_NDS_PRODUCT_KIND:'hybrid'});
 await run('pure-absolute',['test:foundation:generated-plugin'],{NDS_SCAFFOLD_PURE_PROOF_DIR:out,NDS_KEEP_FAILED_CONSUMER:'1'});
 await run('platform-vue',['test:platform:pack']);
 await run('foundation',['test:foundation:pack']);
 await run('access',['test:access:pack']);
};
const composition=async()=>{
 await verify();
 const matrix=path.join(out,'generated-matrix');await mkdir(matrix);
 const env={NDS_GENERATED_MATRIX_DIR:matrix,NDS_TEST_PNPM:pnpm};
 await run('generated',['exec','node','tests/generated-app-composition-prepare.mjs'],env);
 await run('preview-dev',['exec','node','tests/scaffold-matrix-browser.mjs'],env);
 await run('managed',['exec','node','tests/e2e/access-generated-composition.mjs'],env);
 await run('stress100',['exec','node','tests/generated-app-composition.mjs'],{...env,NDS_COMPOSITION_STRESS_ROUNDS:'100'});
};
if(mode==='unit')await unit();
else if(mode==='consumer')await consumer();
else if(mode==='composition')await composition();
else {
 // Full release requires all original applicable root gates + native platform
 // evidence. Do not promote a subset or launch npm publish, CI or git push.
 await verify();await unit();await consumer();await composition();
}
console.log(JSON.stringify({mode,out,summary,scope:mode==='release'?'local subset, final release still requires complete root and native evidence':'local checks'},null,2));
