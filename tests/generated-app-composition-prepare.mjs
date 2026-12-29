import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile, readdir, realpath } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import path from 'node:path';

const repo=process.cwd();
const pnpm=process.env.NDS_TEST_PNPM||process.env.npm_execpath;
assert.ok(pnpm,'Set NDS_TEST_PNPM to the pinned pnpm CLI or run pnpm exec');
const output=process.env.NDS_GENERATED_MATRIX_DIR;
const candidate=process.env.NDS_PACKAGE_CANDIDATE;
assert.ok(output&&candidate,'Set NDS_GENERATED_MATRIX_DIR and NDS_PACKAGE_CANDIDATE');
await mkdir(output,{recursive:true});
const manifest=JSON.parse(await readFile(path.join(candidate,'compatibility.json'),'utf8'));
const packages=manifest.packages;
const specs=[
 {key:'A',name:'water-app',appId:'water',id:'water-business',version:'1.2.0',kind:'admin',host:true},
 {key:'B',name:'gis-app',appId:'gis',id:'gis-business',version:'2.1.0',kind:'hybrid',host:true},
 {key:'C',name:'composition-app',appId:'composition',id:'composition-business',version:'1.0.0',kind:'hybrid',host:true},
 {key:'D',name:'screen-app',appId:'screen-check',id:'screen-business',version:'1.0.0',kind:'screen',host:true},
 {key:'E',name:'root-admin-app',appId:'root-admin',id:'root-admin-business',version:'1.0.0',kind:'admin',base:'/',host:true},
 {key:'F',name:'root-hybrid-app',appId:'root-hybrid',id:'root-hybrid-business',version:'1.0.0',kind:'hybrid',base:'/',host:true},
 {key:'G',name:'root-screen-app',appId:'root-screen',id:'root-screen-business',version:'1.0.0',kind:'screen',base:'/',host:true},
 {key:'upgrade',name:'water-upgrade',appId:'water',id:'water-business',version:'1.3.0',kind:'hybrid',host:false},
 {key:'collision',name:'collision-app',appId:'collision',id:'collision-business',version:'1.0.0',kind:'hybrid',host:false}
];
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
function run(cwd,args,env={}){
 const r=spawnSync(process.execPath,[pnpm,...args],{cwd,env:{...process.env,...env},encoding:'utf8',maxBuffer:30*1024*1024});
 if(r.status!==0)throw Error([cwd,args.join(' '),r.stdout,r.stderr,r.error].join('\n'));
 return r.stdout;
}
async function hashTree(dir){
 const result={};
 async function walk(current,prefix=''){
  for(const e of await readdir(current,{withFileTypes:true})){
   const file=path.join(current,e.name),key=prefix?prefix+'/'+e.name:e.name;
   if(e.isDirectory())await walk(file,key);
   else if(e.isFile())result[key]=hash(await readFile(file));
  }
 }
 await walk(dir);return result;
}
for(const spec of specs){
 const app=path.join(output,spec.key+' app');
 run(repo,['scaffold:app','--dir',app,'--name',spec.name,'--app-id',spec.appId,'--plugin-id',spec.id,'--plugin-version',spec.version,'--base-path',spec.base||'/portal/','--product-kind',spec.kind,'--candidate-dir',candidate]);
 assert.ok(!(await readdir(app)).includes('packages'));
 for(const p of packages)assert.equal(hash(await readFile(path.join(app,'vendor/nds-packages',p.archive))),p.sha256);
 // Instrument only generated test fixtures, before BOTH host and remote builds.
 // The generated app source consumed by normal users contains no such global probe.
 if(['A','B','C','upgrade','collision'].includes(spec.key)){
  const file=path.join(app,'src/features/generated-business/index.ts');let text=await readFile(file,'utf8');
  text=text.replace("import { defineComponent, h } from 'vue';","import { defineComponent, h, ref } from 'vue';\nimport { createPinia } from 'pinia';\nimport { createRouter } from 'vue-router';\nimport TDesign from 'tdesign-vue-next';").replace("import { defineNdsPlugin, type ShellType }","import { defineNdsPlugin, SDK_RUNTIME_IDENTITY, type ShellType }");
  text=text.replace('  actions: [',`  install(ctx) {
    const w=window as unknown as Record<string, any>;
    const probes=w.__NDS_COMPOSITION_PROBES__??(w.__NDS_COMPOSITION_PROBES__={});
    const key=descriptor.pluginId+'@'+descriptor.version;
    probes[key]={sdk:SDK_RUNTIME_IDENTITY,vue:ref,pinia:createPinia,router:createRouter,tdesign:TDesign,actualPinia:ctx.pinia};
    ctx.onDispose(()=>delete probes[key]);
    ${spec.key==='upgrade'?"throw new Error('Fixture upgrade staging failure');":''}
  },
  actions: [`);
  if(spec.key==='collision')text=text.replace('mountPrefix: descriptor.mountPrefix',"mountPrefix: '/water-business'").replace("name: descriptor.namespace + '.view'","name: 'water-business.view'");
  await writeFile(file,text);
 }
 const store=process.env.NDS_TEST_PNPM_STORE?['--store-dir',process.env.NDS_TEST_PNPM_STORE]:[];
 const suppliedLock=await readFile(path.join(candidate,'app.pnpm-lock.yaml'));
 assert.deepEqual(await readFile(path.join(app,'pnpm-lock.yaml')),suppliedLock,'Generated lock must match candidate before first install');
 run(app,['install','--frozen-lockfile','--prefer-offline',...store]);run(app,['install','--frozen-lockfile','--offline',...store]);run(app,['typecheck']);
 const lock=await readFile(path.join(app,'pnpm-lock.yaml'));
 assert.deepEqual(lock,suppliedLock,'Frozen install must not change candidate lock');
 for(const p of packages){
  const installed=await realpath(path.join(app,'node_modules',p.name));
  assert.ok(installed.startsWith(app+path.sep+'node_modules'+path.sep));
  assert.equal(JSON.parse(await readFile(path.join(installed,'package.json'),'utf8')).version,p.version);
  assert.ok(lock.toString().includes('file:vendor/nds-packages/'+p.archive));
 }
 const installedProof=run(repo,['exec','node','tests/scaffold-installed-lock.mjs','app',app]);
 await writeFile(path.join(output,spec.key+'-installed-evidence.json'),installedProof);
 const graph=path.join(output,spec.key+'-product-graph.json');
 if(spec.host)run(app,['build'],spec.kind==='screen'?{NDS_PRODUCT_GRAPH_REPORT:graph}:{});
 run(app,['build:plugin']);
 const plugin=path.join(app,'dist/plugin');const remote=JSON.parse(await readFile(path.join(plugin,'manifest.json'),'utf8'));
 assert.deepEqual([remote.id,remote.version,remote.entry,remote.assetsBase],[spec.id,spec.version,'./remoteEntry.js','./']);
 assert.equal(remote.integrity,'sha256-'+createHash('sha256').update(await readFile(path.join(plugin,'remoteEntry.js'))).digest('base64'));
 assert.ok(remote.styles.length>0,'Expected actual generated semantic stylesheet');
 const result={...spec,app,lockSha256:hash(lock),candidateCommit:manifest.sourceCommit,base:spec.base||'/portal/',manifest:remote,
  pluginFiles:await hashTree(plugin),hostFiles:spec.host?await hashTree(path.join(app,'dist/spa')):{}};
 await writeFile(path.join(output,spec.key+'-build-evidence.json'),JSON.stringify(result,null,2)+'\n');
 console.log(JSON.stringify({key:spec.key,app,id:spec.id,version:spec.version,lockSha256:result.lockSha256,styles:remote.styles,hostFiles:Object.keys(result.hostFiles).length,pluginFiles:Object.keys(result.pluginFiles).length,base:result.base,firstFrozenTypes:true}));
}
