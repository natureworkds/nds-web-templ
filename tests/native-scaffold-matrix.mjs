import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdir, readFile, writeFile, realpath, readdir, mkdtemp } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
const repo=process.cwd(), target=process.env.NDS_NATIVE_WORK, candidate=process.env.NDS_PACKAGE_CANDIDATE;
const pnpm=process.env.NDS_TEST_PNPM||process.env.npm_execpath;
assert.ok(target&&candidate&&pnpm,'Set isolated work, full candidate, pinned pnpm CLI');
assert.ok(['win32','darwin','linux'].includes(process.platform));
if(process.env.NDS_NATIVE_EXPECT_PLATFORM)assert.equal(process.platform,process.env.NDS_NATIVE_EXPECT_PLATFORM);
assert.equal(process.version,'v22.22.2');
const resume=process.env.NDS_NATIVE_RESUME==='1';
const root=path.resolve(target);
const isWithin=(parent,child)=>{const rel=path.relative(parent,child);return rel===''||(!rel.startsWith('..'+path.sep)&&rel!=='..'&&!path.isAbsolute(rel));};
const canonicalRepo=await realpath(repo);
assert.ok(!isWithin(canonicalRepo,root)&&!isWithin(root,canonicalRepo),'Native target must be outside source root');
await mkdir(root,{recursive:resume});
const canonicalRoot=await realpath(root);
assert.ok(!isWithin(canonicalRepo,canonicalRoot)&&!isWithin(canonicalRoot,canonicalRepo));
const proof=resume?await mkdtemp(path.join(root,'attempt-')):root;
async function verifyExisting(dir){
 const real=await realpath(dir); assert.ok(isWithin(canonicalRoot,real)&&real!==canonicalRoot,'Existing fixture must remain inside isolated root');return real;
}
async function tree(dir){
 const files={};
 async function walk(current,prefix=''){
  for(const e of await readdir(current,{withFileTypes:true})){
   const file=path.join(current,e.name),relative=prefix?prefix+'/'+e.name:e.name;
   if(e.isDirectory())await walk(file,relative);
   else if(e.isFile())files[relative]=hash(await readFile(file));
   else throw new Error('Unexpected produced file kind: '+relative);
  }
 }
 await walk(dir);assert.ok(Object.keys(files).length>0,'Production output must not be empty');return files;
}
const hash=b=>createHash('sha256').update(b).digest('hex');
const pinned=await readFile(path.join(candidate,'app.pnpm-lock.yaml'));
const lockSha256=hash(pinned), store=path.join(root,'isolated-store');
async function run(cwd,args,label,env={}){
 const result=spawnSync(process.execPath,[pnpm,...args],{cwd,env:{...process.env,...env},encoding:'utf8',maxBuffer:40*1024*1024});
 await writeFile(path.join(proof,label+'.log'),(result.stdout||'')+'\n'+(result.stderr||''));
 assert.equal(result.status,0,label+' failed: '+(result.error||result.status));
}
const matrix=path.join(root,'生成工程 matrix'); if(resume)await verifyExisting(matrix);else await mkdir(matrix);const baseline=new Map();
for(const spec of [
 {key:'E',name:'native-admin',appId:'native-admin',id:'native-admin-business',kind:'admin',base:'/'},
 {key:'B',name:'native-hybrid',appId:'native-hybrid',id:'native-hybrid-business',kind:'hybrid',base:'/portal/'},
 {key:'G',name:'native-screen',appId:'native-screen',id:'native-screen-business',kind:'screen',base:'/'}
]){
 const app=path.join(matrix,spec.key+' app');
 if(!resume)await run(repo,['scaffold:app','--dir',app,'--name',spec.name,'--app-id',spec.appId,'--plugin-id',spec.id,'--plugin-version','1.0.0','--base-path',spec.base,'--product-kind',spec.kind,'--candidate-dir',candidate],spec.key+'-generate');
 else {await verifyExisting(app);const descriptor=JSON.parse(await readFile(path.join(app,'config/nds-app.json'),'utf8'));assert.deepEqual([descriptor.appId,descriptor.pluginId,descriptor.version],[spec.appId,spec.id,'1.0.0']);await writeFile(path.join(proof,spec.key+'-prior-build-evidence.json'),await readFile(path.join(matrix,spec.key+'-build-evidence.json')));}
 assert.deepEqual(await readFile(path.join(app,'pnpm-lock.yaml')),pinned);
 if(!resume)await run(app,['install','--frozen-lockfile','--store-dir',store],spec.key+'-cold');
 await run(app,['install','--frozen-lockfile','--offline','--store-dir',store],spec.key+'-offline');
 assert.deepEqual(await readFile(path.join(app,'pnpm-lock.yaml')),pinned);
 await run(repo,['exec','node','tests/scaffold-installed-lock.mjs','app',app],spec.key+'-installed');
 await run(app,['typecheck'],spec.key+'-typecheck');
 const graph=path.join(matrix,spec.key+'-product-graph.json');
 await run(app,['build'],spec.key+'-build',spec.kind==='screen'?{NDS_PRODUCT_GRAPH_REPORT:graph}:{});
 await run(app,['build:plugin'],spec.key+'-remote');
 const m=JSON.parse(await readFile(path.join(app,'dist/plugin/manifest.json'),'utf8'));
 assert.equal(m.id,spec.id);
 const hostFiles=await tree(path.join(app,'dist/spa')),remoteFiles=await tree(path.join(app,'dist/plugin'));
 const evidence={...spec,app,lockSha256,manifest:m,hostFiles,remoteFiles};baseline.set(spec.key,evidence);
 await writeFile(path.join(matrix,spec.key+'-build-evidence.json'),JSON.stringify(evidence,null,2));
 await writeFile(path.join(proof,spec.key+'-production-baseline.json'),JSON.stringify(evidence,null,2));
 if(spec.kind==='screen')await run(repo,['exec','node','tests/theme-screen-graph.mjs',graph,path.join(app,'dist/spa')],spec.key+'-screen-graph',{NDS_EXPECT_INSTALLED_PACKAGES:'1'});
}
const plugin=path.join(root,'纯插件 playground plugin');
if(!resume)await run(repo,['scaffold:plugin','--dir',plugin,'--id','native-pure','--title','原生测试插件','--candidate-dir',candidate], 'pure-generate');
else {await verifyExisting(plugin);const pkg=JSON.parse(await readFile(path.join(plugin,'package.json'),'utf8'));assert.equal(pkg.name,'@nds-plugin/native-pure');}
const plock=await readFile(path.join(candidate,'plugin.pnpm-lock.yaml'));
assert.deepEqual(await readFile(path.join(plugin,'pnpm-lock.yaml')),plock);
if(!resume)await run(plugin,['install','--frozen-lockfile','--store-dir',store],'pure-install');
await run(plugin,['install','--frozen-lockfile','--offline','--store-dir',store],'pure-offline');
assert.deepEqual(await readFile(path.join(plugin,'pnpm-lock.yaml')),plock);
await run(plugin,['typecheck'],'pure-types');
await run(plugin,['build'],'pure-build');
await run(repo,['exec','node','tests/scaffold-installed-lock.mjs','plugin',plugin],'pure-installed');
const pureBaseline=await tree(path.join(plugin,'dist'));await writeFile(path.join(proof,'pure-production-baseline.json'),JSON.stringify(pureBaseline,null,2));
const channels=process.platform==='win32'?['chrome','msedge']:process.platform==='darwin'?['chrome']:['chrome'];
for(const channel of channels){
 const env={NDS_GENERATED_MATRIX_DIR:matrix,NDS_TEST_CHANNEL:channel,NDS_TEST_PNPM:pnpm,NDS_TEST_EXECUTABLE:''};
 for(const key of ['E','B','G']){
  await run(repo,['exec','node','tests/scaffold-matrix-browser.mjs'],channel+'-'+key+'-preview-dev',{...env,NDS_MATRIX_ONLY:key});
  for(const label of ['preview','dev'])await writeFile(path.join(proof,channel+'-'+key+'-'+label+'.server.log'),await readFile(path.join(matrix,key+'-'+label+'.log')));
  const out=JSON.parse(await readFile(path.join(matrix,'preview-dev-'+key+'.json'),'utf8'));
  await writeFile(path.join(proof,channel+'-'+key+'-preview-dev.json'),JSON.stringify(out,null,2));const b=baseline.get(key); assert.deepEqual(await tree(path.join(b.app,'dist/spa')),b.hostFiles);assert.deepEqual(await tree(path.join(b.app,'dist/plugin')),b.remoteFiles);
 }
 await run(repo,['exec','node','tests/scaffold-app-pure-composition.mjs',path.join(matrix,'B app'),plugin],channel+'-native-app-pure',env);
 await run(repo,['exec','node','tests/native-pure-playground.mjs',plugin,proof],channel+'-native-pure-playground',env);
 assert.deepEqual(await tree(path.join(plugin,'dist')),pureBaseline);for(const b of baseline.values()){assert.deepEqual(await tree(path.join(b.app,'dist/spa')),b.hostFiles);assert.deepEqual(await tree(path.join(b.app,'dist/plugin')),b.remoteFiles);}
}
console.log(JSON.stringify({platform:process.platform,arch:process.arch,node:process.version,root:await realpath(root),proof,resume,channels,appLock:lockSha256,pluginLock:hash(plock)},null,2));
