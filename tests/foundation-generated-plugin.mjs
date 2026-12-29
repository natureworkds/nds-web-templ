import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, readdir, realpath, rm, writeFile } from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { launchBrowser } from './browser-launch.mjs';
import { expandSideGroup } from './admin-navigation.mjs';

const repo=process.cwd(),pnpm=process.env.npm_execpath;
assert.ok(pnpm,'Run pnpm test:foundation:generated-plugin');
const proofDir=process.env.NDS_SCAFFOLD_PURE_PROOF_DIR;
const work=await mkdtemp(path.join(proofDir||os.tmpdir(),'nds-foundation-generated-plugin-'));
const app=path.join(work,'external plugin');
const hostDir=path.join(repo,'dist/spa'),pluginDir=path.join(app,'dist');
const id='foundation-gis',version='1.0.0';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml'};
const requests=[];
let browser,host,remote,success=false;
function run(cwd,args,env={}){
  const r=spawnSync(process.execPath,[pnpm,...args],{cwd,encoding:'utf8',env:{...process.env,...env}});
  if(r.status!==0)throw Error([args.join(' '),r.stdout,r.stderr].join('\n'));
  return r.stdout;
}
async function hashTree(dir,base=dir){
  const result={};
  for(const file of (await readdir(dir,{withFileTypes:true})).sort((a,b)=>a.name.localeCompare(b.name))){
    const full=path.join(dir,file.name);
    if(file.isDirectory())Object.assign(result,await hashTree(full,base));
    else if(file.isFile())result[path.relative(base,full)]=createHash('sha256').update(await readFile(full)).digest('hex');
  }
  return result;
}
const listen=async(server)=>{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));return 'http://127.0.0.1:'+server.address().port;
};
async function content(req,res,dir,fallback){
  const u=new URL(req.url,'http://127.0.0.1'),file=path.join(dir,u.pathname==='/'?'index.html':u.pathname);
  try{const bytes=await readFile(file);res.setHeader('content-type',mime[path.extname(file)]||'application/octet-stream');res.end(bytes);}
  catch{if(fallback){res.setHeader('content-type','text/html');res.end(await readFile(path.join(dir,'index.html')));}else res.writeHead(404).end('not found');}
}
try{
  const before=await hashTree(hostDir);
  remote=http.createServer(async(req,res)=>{
    requests.push(req.url);res.setHeader('Access-Control-Allow-Origin','*');
    if(req.url==='/bad-manifest.json'){
      const manifest=JSON.parse(await readFile(path.join(pluginDir,'manifest.json'),'utf8'));
      res.setHeader('Content-Type','application/json');res.end(JSON.stringify({...manifest,sdkRange:'^99.0.0'}));return;
    }
    if(req.url==='/bad-css-manifest.json'){
      const manifest=JSON.parse(await readFile(path.join(pluginDir,'manifest.json'),'utf8'));
      res.setHeader('Content-Type','application/json');res.end(JSON.stringify({...manifest,styles:[...manifest.styles,remoteOrigin+'/missing.css']}));return;
    }
    await content(req,res,pluginDir,false);
  });
  const remoteOrigin=await listen(remote);
  run(repo,['scaffold:plugin','--dir',app,'--id',id,'--version',version,'--title','Foundation GIS']);
  // Instrument only this generated test fixture to compare the host's actual federation shares.
  const entry=path.join(app,'src/index.ts'),source=await readFile(entry,'utf8');
  const probe=source.replace('defineComponent, h','defineComponent, h, ref').replace('import { defineNdsPlugin }','import { defineNdsPlugin, SDK_RUNTIME_IDENTITY }')
    .replace("import { pingAction } from './actions';","import { pingAction } from './actions';\nimport { createPinia } from 'pinia';\nimport { createRouter } from 'vue-router';\nimport TDesign from 'tdesign-vue-next';")
    .replace("  actions: [pingAction]","  install(ctx) {\n    const w=window as unknown as Record<string, unknown>;\n    w.__NDS_REMOTE_SDK_PROBE__={sdk:SDK_RUNTIME_IDENTITY,vue:ref,pinia:createPinia,router:createRouter,tdesign:TDesign,actualPinia:ctx.pinia};\n    ctx.onDispose(()=>delete w.__NDS_REMOTE_SDK_PROBE__);\n  },\n  actions: [pingAction]");
  assert.notEqual(source,probe);await writeFile(entry,probe);
  const expectedLock=await readFile(path.join(process.env.NDS_PACKAGE_CANDIDATE,'plugin.pnpm-lock.yaml'));
  assert.deepEqual(await readFile(path.join(app,'pnpm-lock.yaml')),expectedLock);
  const install=['install','--frozen-lockfile','--prefer-offline'];
  if(process.env.NDS_TEST_PNPM_STORE)install.push('--store-dir',process.env.NDS_TEST_PNPM_STORE);
  run(app,install);
  run(app,['install','--frozen-lockfile','--offline',...(process.env.NDS_TEST_PNPM_STORE?['--store-dir',process.env.NDS_TEST_PNPM_STORE]:[])]);
  assert.deepEqual(await readFile(path.join(app,'pnpm-lock.yaml')),expectedLock);
  console.log(run(repo,['exec','node','tests/scaffold-installed-lock.mjs','plugin',app]));
  const vendor=path.join(app,'vendor/nds-packages');
  const candidateLock=JSON.parse(await readFile(path.join(vendor,'candidate.lock.json'),'utf8'));
  const sdkArchive=candidateLock.packages.find(p=>p.name==='@nds/plugin-sdk');
  assert.equal(createHash('sha256').update(await readFile(path.join(vendor,sdkArchive.archive))).digest('hex'),sdkArchive.sha256);
  assert.ok(!(await readdir(path.join(app,'vendor'))).includes('plugin-sdk'));
  const installed=await realpath(path.join(app,'node_modules/@nds/plugin-sdk'));
  assert.ok((await readdir(installed)).includes('dist')&&!(await readdir(installed)).includes('src'));
  run(app,['typecheck']);
  // A real SFC script type error and an invalid typed component prop must fail,
  // not disappear behind a broad *.vue shim.
  const badType=path.join(app,'src/components/BadType.vue');
  for(const source of [
    '<script setup lang="ts">const value: number = "wrong";</script><template>{{ value }}</template>',
    '<script setup lang="ts">import PluginView from "./PluginView.vue";</script><template><PluginView :title="42" identity="x" test-id="bad" /></template>',
    '<script setup lang="ts">import MissingView from "./MissingView.vue";</script><template><MissingView /></template>'
  ]){
    await writeFile(badType,source);
    try{
      const result=spawnSync(process.execPath,[pnpm,'typecheck'],{cwd:app,encoding:'utf8'});
      assert.notEqual(result.status,0,'Invalid SFC must be rejected');
      assert.match(result.stdout+result.stderr,/BadType\.vue/);
      console.log('Expected SFC negative:',result.stdout+result.stderr);
    }finally{await rm(badType,{force:true});}
  }
  run(app,['typecheck']);run(app,['build'],{NDS_PLUGIN_BASE:remoteOrigin+'/'});
  const manifest=JSON.parse(await readFile(path.join(pluginDir,'manifest.json'),'utf8'));
  assert.equal(manifest.id,id);assert.equal(manifest.version,version);assert.equal(manifest.sdkRange,'^3.0.0');
  assert.equal(manifest.remoteName,'foundation_gis__v1_0_0');
  assert.equal(manifest.integrity,'sha256-'+createHash('sha256').update(await readFile(path.join(pluginDir,'remoteEntry.js'))).digest('base64'));
  assert.ok(manifest.styles.length===1,'Actual production CSS must appear in manifest');
  const cssFiles=(await readdir(path.join(pluginDir,'assets'))).filter(name=>name.endsWith('.css'));
  assert.deepEqual(manifest.styles,cssFiles.map(name=>remoteOrigin+'/assets/'+name));
  assert.ok((await readdir(path.join(pluginDir,'assets'))).some(name=>name.endsWith('.svg')));
  let hostOrigin;
  host=http.createServer(async(req,res)=>{
    if(req.url==='/config.js'){
      res.setHeader('Content-Type','application/javascript');
      res.end('window.__NDS_CFG__='+JSON.stringify({requestDemo:false,access:{mode:'demo'},origins:[{tag:'api',baseURL:hostOrigin+'/api/'}],allowedPluginOrigins:[hostOrigin,remoteOrigin],hostCapabilities:[],assetPolicy:{mode:'local'}})+';');return;
    }
    await content(req,res,hostDir,true);
  });
  hostOrigin=await listen(host);
  browser=await launchBrowser();const page=await browser.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(hostOrigin+'/',{waitUntil:'networkidle'});
  await page.getByTestId('dashboard-base-page').waitFor();
  const reject=await page.evaluate(async url=>{try{await window.__NDS_PLUGIN_HOST__.loadRemoteManifest(url);return '';}catch(e){return e.message;}},remoteOrigin+'/bad-manifest.json');
  assert.match(reject,/Incompatible sdkRange/);
  assert.equal(requests.filter(u=>u?.includes('remoteEntry.js')).length,0);
  const styleFailure=await page.evaluate(async url=>{
    try{await window.__NDS_PLUGIN_HOST__.loadRemoteManifest(url);return '';}catch(e){return e.message;}
  },remoteOrigin+'/bad-css-manifest.json');
  assert.match(styleFailure,/Failed to load plugin style/);
  assert.equal(await page.locator('link[data-nds-plugin-id="'+id+'"]').count(),0,'Partial style failure must remove earlier styles');
  assert.equal(await page.evaluate(id=>window.__NDS_PLUGIN_HOST__.activeMap.has(id),id),false);
  const loaded=await page.evaluate(async url=>{const r=await window.__NDS_PLUGIN_HOST__.loadRemoteManifest(url);return {id:r.instance.pluginId,version:r.instance.plugin.version};},remoteOrigin+'/manifest.json');
  assert.deepEqual(loaded,{id,version});
  const shared=await page.evaluate(async()=>{
    const instances=window.__FEDERATION__?.__INSTANCES__||[];
    const mf=instances.find(i=>i.name==='nds_web_templ_host'||i.options?.name==='nds_web_templ_host');
    if(!mf)throw Error('No actual NDS host federation instance: '+instances.map(i=>i.name).join(','));
    const names=['@nds/plugin-sdk','vue','pinia','vue-router','tdesign-vue-next'],modules={};
    for(const name of names){
      const factory=await mf.loadShare(name);
      if(!factory)throw Error('No shared provider: '+name);
      modules[name]=factory();
    }
    const p=window.__NDS_REMOTE_SDK_PROBE__;
    return {sdk:modules[names[0]].SDK_RUNTIME_IDENTITY===p.sdk,vue:modules[names[1]].ref===p.vue,
      pinia:modules[names[2]].createPinia===p.pinia,router:modules[names[3]].createRouter===p.router,
      tdesign:(modules[names[4]].default||modules[names[4]])===p.tdesign,actualPinia:modules[names[2]].getActivePinia()===p.actualPinia};
  });
  console.log('Actual NDS shared runtime identity',JSON.stringify(shared));
  assert.deepEqual(shared,{sdk:true,vue:true,pinia:true,router:true,tdesign:true,actualPinia:true});
  await expandSideGroup(page,'plugins');await page.getByTestId('nav-item-'+id+'.view').click();
  await page.getByTestId(id+'-view').waitFor();assert.match(page.url(),new RegExp('/'+id+'/view$'));
  await page.getByTestId(id+'-view').locator('img').evaluate(img=>img.decode());
  const visual=await page.getByTestId(id+'-view').evaluate(e=>({
    border:getComputedStyle(e).borderInlineStartWidth,
    image:e.querySelector('img')?.complete===true&&e.querySelector('img').naturalWidth>0,
    imageSrc:e.querySelector('img')?.src
  }));
  assert.equal(visual.border,'3px');assert.equal(visual.image,true);
  assert.ok(visual.imageSrc.startsWith(remoteOrigin+'/assets/'));
  assert.equal(await page.locator('link[data-nds-plugin-id="'+id+'"]').count(),manifest.styles.length);
  await page.getByTestId('plugin-increment').click();
  assert.match(await page.getByTestId('plugin-increment').innerText(),/1/);
  const action=await page.evaluate(async name=>window.__NDS_PLUGIN_HOST__.actions.requestAiAction(name,{echo:'SDK ABI'}),id+'.ping');
  assert.deepEqual(action.output,{pong:'SDK ABI'});
  const unloaded=await page.evaluate(id=>window.__NDS_PLUGIN_HOST__.unloadPlugin(id),id);
  assert.equal(unloaded.unloaded,true);await page.getByTestId('dashboard-base-page').waitFor();
  assert.equal(await page.evaluate(()=>window.__NDS_REMOTE_SDK_PROBE__===undefined),true);
  assert.equal(await page.locator('link[data-nds-plugin-id="'+id+'"]').count(),0);
  await expandSideGroup(page,'plugins');
  assert.equal(await page.getByTestId('nav-item-'+id+'.view').count(),0);
  assert.equal(await page.evaluate(id=>window.__NDS_PLUGIN_HOST__.activeMap.has(id),id),false);
  assert.deepEqual(await hashTree(hostDir),before,'host dist must remain unchanged');
  assert.deepEqual(errors,[]);
  success=true;
  console.log(JSON.stringify({browser:browser.version(),actualScaffold:true,initialAndFrozenInstall:true,compiledVendoredSdk:true,types:true,independentBuild:true,manifestIntegrity:true,incompatibleRangePreEntryRejected:true,remoteRoute:true,ping:true,visual,styleFailureRollback:true,typedSfcNegatives:3,shared,activeUnload:true,hostFiles:Object.keys(before).length,hostBytesUnchanged:true,requests,pageErrors:errors},null,2));
}finally{
  if(browser)await browser.close();if(host)await new Promise(r=>host.close(r));if(remote)await new Promise(r=>remote.close(r));
  if(!proofDir&&(success||!process.env.NDS_KEEP_FAILED_CONSUMER))await rm(work,{recursive:true,force:true});else console.log('Generated fixture retained',work);
}
