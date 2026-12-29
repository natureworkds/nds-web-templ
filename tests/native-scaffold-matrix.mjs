import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdir, readFile, writeFile, realpath } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
const repo=process.cwd(), target=process.env.NDS_NATIVE_WORK, candidate=process.env.NDS_PACKAGE_CANDIDATE;
const pnpm=process.env.NDS_TEST_PNPM||process.env.npm_execpath;
assert.ok(target&&candidate&&pnpm,'Set isolated work, full candidate, pinned pnpm CLI');
assert.ok(['win32','darwin','linux'].includes(process.platform));
if(process.env.NDS_NATIVE_EXPECT_PLATFORM)assert.equal(process.platform,process.env.NDS_NATIVE_EXPECT_PLATFORM);
assert.equal(process.version,'v22.22.2');
const root=path.resolve(target);await mkdir(root,{recursive:true});assert.ok(!root.startsWith(repo+path.sep)&&root!==repo);
const hash=b=>createHash('sha256').update(b).digest('hex');
const pinned=await readFile(path.join(candidate,'app.pnpm-lock.yaml'));
const lockSha256=hash(pinned), store=path.join(root,'isolated-store');
async function run(cwd,args,label,env={}){
 const result=spawnSync(process.execPath,[pnpm,...args],{cwd,env:{...process.env,...env},encoding:'utf8',maxBuffer:40*1024*1024});
 await writeFile(path.join(root,label+'.log'),(result.stdout||'')+'\n'+(result.stderr||''));
 assert.equal(result.status,0,label+' failed: '+(result.error||result.status));
}
const matrix=path.join(root,'生成工程 matrix');await mkdir(matrix);
for(const spec of [
 {key:'E',name:'native-admin',appId:'native-admin',id:'native-admin-business',kind:'admin',base:'/'},
 {key:'B',name:'native-hybrid',appId:'native-hybrid',id:'native-hybrid-business',kind:'hybrid',base:'/portal/'},
 {key:'G',name:'native-screen',appId:'native-screen',id:'native-screen-business',kind:'screen',base:'/'}
]){
 const app=path.join(matrix,spec.key+' app');
 await run(repo,['scaffold:app','--dir',app,'--name',spec.name,'--app-id',spec.appId,'--plugin-id',spec.id,'--plugin-version','1.0.0','--base-path',spec.base,'--product-kind',spec.kind,'--candidate-dir',candidate],spec.key+'-generate');
 assert.deepEqual(await readFile(path.join(app,'pnpm-lock.yaml')),pinned);
 await run(app,['install','--frozen-lockfile','--store-dir',store],spec.key+'-cold');
 await run(app,['install','--frozen-lockfile','--offline','--store-dir',store],spec.key+'-offline');
 assert.deepEqual(await readFile(path.join(app,'pnpm-lock.yaml')),pinned);
 await run(repo,['exec','node','tests/scaffold-installed-lock.mjs','app',app],spec.key+'-installed');
 await run(app,['typecheck'],spec.key+'-typecheck');
 const graph=path.join(matrix,spec.key+'-product-graph.json');
 await run(app,['build'],spec.key+'-build',spec.kind==='screen'?{NDS_PRODUCT_GRAPH_REPORT:graph}:{});
 await run(app,['build:plugin'],spec.key+'-remote');
 const m=JSON.parse(await readFile(path.join(app,'dist/plugin/manifest.json'),'utf8'));
 assert.equal(m.id,spec.id);
 await writeFile(path.join(matrix,spec.key+'-build-evidence.json'),JSON.stringify({...spec,app,lockSha256,manifest:m},null,2));
 if(spec.kind==='screen')await run(repo,['exec','node','tests/theme-screen-graph.mjs',graph,path.join(app,'dist/spa')],spec.key+'-screen-graph',{NDS_EXPECT_INSTALLED_PACKAGES:'1'});
}
const plugin=path.join(root,'纯插件 playground plugin');
await run(repo,['scaffold:plugin','--dir',plugin,'--id','native-pure','--title','原生测试插件','--candidate-dir',candidate], 'pure-generate');
const plock=await readFile(path.join(candidate,'plugin.pnpm-lock.yaml'));
assert.deepEqual(await readFile(path.join(plugin,'pnpm-lock.yaml')),plock);
await run(plugin,['install','--frozen-lockfile','--store-dir',store],'pure-install');
await run(plugin,['install','--frozen-lockfile','--offline','--store-dir',store],'pure-offline');
assert.deepEqual(await readFile(path.join(plugin,'pnpm-lock.yaml')),plock);
await run(plugin,['typecheck'],'pure-types');
await run(plugin,['build'],'pure-build');
await run(repo,['exec','node','tests/scaffold-installed-lock.mjs','plugin',plugin],'pure-installed');
const channels=process.platform==='win32'?['chrome','msedge']:process.platform==='darwin'?['chrome']:['chrome'];
for(const channel of channels){
 const env={NDS_GENERATED_MATRIX_DIR:matrix,NDS_TEST_CHANNEL:channel,NDS_TEST_PNPM:pnpm,NDS_TEST_EXECUTABLE:''};
 for(const key of ['E','B','G']){
  await run(repo,['exec','node','tests/scaffold-matrix-browser.mjs'],channel+'-'+key+'-preview-dev',{...env,NDS_MATRIX_ONLY:key});
  const out=JSON.parse(await readFile(path.join(matrix,'preview-dev-'+key+'.json'),'utf8'));
  await writeFile(path.join(root,channel+'-'+key+'-preview-dev.json'),JSON.stringify(out,null,2));
 }
 await run(repo,['exec','node','tests/scaffold-app-pure-composition.mjs',path.join(matrix,'B app'),plugin],channel+'-native-app-pure',env);
 await run(repo,['exec','node','tests/native-pure-playground.mjs',plugin,root],channel+'-native-pure-playground',env);
}
console.log(JSON.stringify({platform:process.platform,arch:process.arch,node:process.version,root:await realpath(root),channels,appLock:lockSha256,pluginLock:hash(plock)},null,2));
