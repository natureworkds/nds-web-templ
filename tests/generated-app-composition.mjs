import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import http from 'node:http';
import path from 'node:path';
import { readFile, readdir } from 'node:fs/promises';
import { launchBrowser } from './browser-launch.mjs';
import { expandSideGroup } from './admin-navigation.mjs';

const work=process.env.NDS_GENERATED_MATRIX_DIR;
assert.ok(work);
const keys=['A','B','C','D','upgrade','collision'];
const apps=Object.fromEntries(await Promise.all(keys.map(async key=>[key,JSON.parse(await readFile(path.join(work,key+'-build-evidence.json'),'utf8'))])));
assert.equal(new Set(keys.map(key=>apps[key].lockSha256)).size,1,'All generated products must have identical fixed dependency lock');
const origins={},servers=[],requests=[];
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml'};
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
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
function json(res,obj){res.setHeader('content-type','application/json');res.end(JSON.stringify(obj));}
async function file(res,root,rel,fallback=false){
 try{const p=path.join(root,rel||'index.html');res.setHeader('content-type',mime[path.extname(p)]??'application/octet-stream');res.end(await readFile(p));}
 catch{if(fallback){res.setHeader('content-type','text/html');res.end(await readFile(path.join(root,'index.html')));}else res.writeHead(404).end();}
}
for(const key of keys){
 const app=apps[key],server=http.createServer(async(req,res)=>{
  const u=new URL(req.url,'http://127.0.0.1');requests.push({key,url:req.url,auth:req.headers.authorization??null});
  if(u.pathname.startsWith('/plugin/')){
   res.setHeader('Access-Control-Allow-Origin','*');
   const rel=u.pathname.slice('/plugin/'.length);
   if(rel==='bad-sdk.json')return json(res,{...app.manifest,sdkRange:'^99.0.0'});
   if(rel==='cycle.json')return json(res,{...app.manifest,requires:{[app.id]:'*'}});
   if(rel==='bad-origin.json')return json(res,{...app.manifest,entry:'https://blocked.invalid/remoteEntry.js'});
   if(rel==='wrong-id.json')return json(res,{...app.manifest,id:'wrong-business'});
   if(rel==='partial-style.json')return json(res,{...app.manifest,styles:[...app.manifest.styles,'./missing.css']});
   if(rel==='redirect-manifest.json'){res.writeHead(302,{Location:'/plugin/manifest.json'});return res.end();}
   if(rel==='redirect-entry-manifest.json')return json(res,{...app.manifest,entry:'./redirect-entry.js'});
   if(rel==='redirect-entry.js'){res.writeHead(302,{Location:'/plugin/remoteEntry.js'});return res.end();}
   return file(res,path.join(app.app,'dist/plugin'),rel);
  }
  if(u.pathname==='/portal/config.js'){
   res.setHeader('content-type','application/javascript');
   return res.end('window.__NDS_CFG__='+JSON.stringify({requestDemo:false,access:{mode:'demo'},origins:[{tag:'api',baseURL:origins[key]+'/api/',authDomain:'host-sso'}],allowedPluginOrigins:Object.values(origins),hostCapabilities:['canvas-webgl','web-worker','storage-indexeddb'],assetPolicy:{mode:'local'},navigationResources:{allowedOrigins:[],frames:{},links:{}}}));
  }
  if(u.pathname==='/api/echo')return json(res,{host:key,auth:req.headers.authorization??null});
  if(app.host)return file(res,path.join(app.app,'dist/spa'),u.pathname.replace(/^\/portal\//,''),true);
  res.writeHead(404).end();
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));servers.push(server);origins[key]='http://127.0.0.1:'+server.address().port;
}
const browser=await launchBrowser();
const proof=[];
const url=(key,name='manifest.json')=>origins[key]+'/plugin/'+name;
const styleCount=(page,id)=>page.locator('link[data-nds-plugin-id="'+id+'"]').count();
const remoteLinkCount=(page,key)=>page.evaluate(origin=>[...document.querySelectorAll('link[rel=stylesheet]')].filter(link=>link.href.startsWith(origin+'/plugin/')).length,origins[key]);
const invoke=(page,name,input)=>page.evaluate(async({name,input})=>window.__NDS_PLUGIN_HOST__.actions.dispatch(name,input,{caller:'user'}),{name,input});
async function openHost(key){
 const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];
 page.on('pageerror',err=>errors.push(err.message));
 await page.addInitScript(token=>sessionStorage.setItem('nds-access-token',token),'synthetic-'+key);
 await page.goto(origins[key]+'/portal/',{waitUntil:'networkidle'});
 await page.getByTestId(key==='D'?'screen-shell':'dashboard-base-page').waitFor();
 return {page,errors};
}
async function load(page,key){
 const r=await page.evaluate(async(manifestUrl)=>{const loaded=await window.__NDS_PLUGIN_HOST__.loadRemoteManifest(manifestUrl);return{pluginId:loaded.instance.pluginId,version:loaded.instance.version};},url(key));
 assert.deepEqual(r,{pluginId:apps[key].id,version:apps[key].version});
 assert.ok(await styleCount(page,apps[key].id)>0,'Actual manifest styles attached');
}
async function reject(page,key,name,pattern){
 const error=await page.evaluate(async manifestUrl=>{try{await window.__NDS_PLUGIN_HOST__.loadRemoteManifest(manifestUrl);return '';}catch(e){return e.message;}},url(key,name));
 assert.match(error,pattern);
 return error;
}
async function navigate(page,key){
 await expandSideGroup(page,'plugins');await page.getByTestId('nav-item-'+apps[key].id+'.view').click();
 await page.getByTestId(apps[key].id+'-view').waitFor();
 assert.ok(page.url().endsWith('/portal/'+apps[key].id+'/view'));
 const style=await page.getByTestId(apps[key].id+'-view').evaluate(el=>{
  const reference=document.createElement('span');reference.style.color='var(--td-text-color-primary)';reference.style.background='var(--td-bg-color-container)';el.appendChild(reference);
  const a=getComputedStyle(el),b=getComputedStyle(reference),same=a.color===b.color&&a.backgroundColor===b.backgroundColor;
  reference.remove();return {same,border:a.borderTopStyle};
 });
 assert.deepEqual(style,{same:true,border:'solid'});
}
async function sameShares(page,hostKey,pluginKeys){
 const results=await page.evaluate(async({hostName,expected})=>{
  const mf=(window.__FEDERATION__?.__INSTANCES__||[]).find(i=>i.name===hostName||i.options?.name===hostName);
  if(!mf)throw Error('Missing actual host federation instance '+hostName);
  const names=['@nds/plugin-sdk','vue','pinia','vue-router','tdesign-vue-next'],modules={};
  for(const name of names){const factory=await mf.loadShare(name);if(!factory)throw Error('Missing share '+name);modules[name]=factory();}
  return expected.map(key=>{
   const p=window.__NDS_COMPOSITION_PROBES__?.[key];
   if(!p)throw Error('Missing actual plugin context '+key);
   return {sdk:modules[names[0]].SDK_RUNTIME_IDENTITY===p.sdk,vue:modules[names[1]].ref===p.vue,pinia:modules[names[2]].createPinia===p.pinia,router:modules[names[3]].createRouter===p.router,tdesign:(modules[names[4]].default||modules[names[4]])===p.tdesign,actualPinia:modules[names[2]].getActivePinia()===p.actualPinia};
  });
 },{hostName:'nds_'+apps[hostKey].appId.replace(/-/g,'_')+'_host',expected:pluginKeys.map(k=>apps[k].id+'@'+apps[k].version)});
 assert.ok(results.every(x=>Object.values(x).every(Boolean)));
 return results;
}
async function probeApi(page,hostKey,pluginKey){
 const result=await invoke(page,apps[pluginKey].id+'.probeApi',{});
 assert.deepEqual(result,{host:hostKey,auth:'Bearer synthetic-'+hostKey});
}
async function peerPing(page,from,to){
 const result=await invoke(page,apps[from].id+'.peerPing',{target:apps[to].id,echo:'cross-host'});
 assert.deepEqual(result,{pong:'cross-host',owner:apps[to].id});
}
async function unload(page,key){
 assert.equal((await page.evaluate(id=>window.__NDS_PLUGIN_HOST__.unloadPlugin(id),apps[key].id)).unloaded,true);
 await page.getByTestId('dashboard-base-page').waitFor();
 assert.equal(await styleCount(page,apps[key].id),0);
 assert.equal(await remoteLinkCount(page,key),0,'No unowned remote stylesheet link after unload');
 assert.equal(await page.evaluate(key=>window.__NDS_COMPOSITION_PROBES__?.[key]===undefined,apps[key].id+'@'+apps[key].version),true);
}
try{
 for(const [hostKey,remoteKey] of [['A','B'],['B','A']]){
  const {page,errors}=await openHost(hostKey);
  await navigate(page,hostKey);await probeApi(page,hostKey,hostKey);
  await load(page,remoteKey);await page.evaluate(()=>window.__NDS_LAYOUT_STORE__.setThemeMode('dark'));
  await navigate(page,remoteKey);await peerPing(page,hostKey,remoteKey);await peerPing(page,remoteKey,hostKey);await probeApi(page,hostKey,remoteKey);
  const shares=await sameShares(page,hostKey,[hostKey,remoteKey]);
  await unload(page,remoteKey);
  if(hostKey==='A'){
   await page.goto(origins.A+'/portal/screen/command',{waitUntil:'networkidle'});
   await page.getByTestId('dashboard-base-page').waitFor();
   assert.equal(await page.getByTestId('screen-shell').count(),0);
  }else{
   await page.getByTestId('goto-screen-btn').click();await page.getByTestId('screen-shell').waitFor();
   assert.equal(await page.getByTestId('theme-studio-open').count(),0);
   await page.getByTestId('screen-back-admin').click();await page.getByTestId('dashboard-base-page').waitFor();
  }
  assert.deepEqual(errors,[]);
  proof.push({host:hostKey,remote:remoteKey,staticBusiness:true,relativeManifest:true,menu:true,hostTheme:true,hostOwnedApi:true,peerActions:true,shared:shares,activeUnload:true,pageErrors:errors});
  await page.close();
 }
 const {page,errors}=await openHost('C');
 const entryCount=()=>requests.filter(x=>x.url==='/plugin/remoteEntry.js').length;
 const before=entryCount();
 for(const [name,pattern] of [['bad-sdk.json',/Incompatible sdkRange/],['cycle.json',/Circular plugin dependency/],['bad-origin.json',/Blocked remote origin/],['redirect-manifest.json',/fetch/i]]){
  await reject(page,'A',name,pattern);
 }
 assert.equal(entryCount(),before,'Manifest admission must occur before remote entry');
 await reject(page,'A','redirect-entry-manifest.json',/fetch/i);
 assert.equal(entryCount(),before,'Redirect must fail closed before destination entry');
 await reject(page,'A','partial-style.json',/Failed to load plugin style/);
 assert.equal(await styleCount(page,apps.A.id),0,'Partial CSS links must be removed');
 assert.equal(await remoteLinkCount(page,'A'),0,'Partial failed remote styles must have no unowned links');
 await reject(page,'A','wrong-id.json',/identity mismatch/);
 await load(page,'A');await load(page,'B');
 await navigate(page,'A');await probeApi(page,'C','A');await peerPing(page,'A','B');await peerPing(page,'B','A');
 await navigate(page,'B');await probeApi(page,'C','B');
 const shares=await sameShares(page,'C',['C','A','B']);
 const oldA=await page.evaluate(id=>window.__NDS_PLUGIN_HOST__.activeMap.get(id)?.instanceId,apps.A.id);
 const oldStyles=await styleCount(page,apps.A.id);
 await reject(page,'upgrade','manifest.json',/Fixture upgrade staging failure/);
 assert.equal(await page.evaluate(id=>window.__NDS_PLUGIN_HOST__.activeMap.get(id)?.instanceId,apps.A.id),oldA);
 assert.equal(await styleCount(page,apps.A.id),oldStyles);
 assert.equal(await remoteLinkCount(page,'upgrade'),0,'Failed upgrade must not retain unowned style links');
 assert.deepEqual(await invoke(page,apps.A.id+'.ping',{echo:'still-active'}),{pong:'still-active',owner:apps.A.id});
 await reject(page,'collision','manifest.json',/Route name conflict/);
 assert.equal(await styleCount(page,apps.collision.id),0);
 assert.equal(await remoteLinkCount(page,'collision'),0,'Rejected conflict styles must fully disappear');
 const activeCycle=await page.evaluate(async()=>{
  const h=window.__NDS_PLUGIN_HOST__;await h.installPlugin({id:'cycle-left',version:'1.0.0'});
  await h.installPlugin({id:'cycle-right',version:'1.0.0',requires:{'cycle-left':'^1.0.0'}});
  let error='';try{await h.installPlugin({id:'cycle-left',version:'1.1.0',requires:{'cycle-right':'^1.0.0'}});}catch(e){error=e.message;}
  const old=h.activeMap.get('cycle-left').version;
  await h.unloadPlugin('cycle-right');await h.unloadPlugin('cycle-left');return{error,old};
 });
 assert.match(activeCycle.error,/Circular active plugin dependency/);assert.equal(activeCycle.old,'1.0.0');
 await navigate(page,'A');await unload(page,'A');
 assert.deepEqual(await invoke(page,apps.B.id+'.ping',{echo:'B-remains'}),{pong:'B-remains',owner:apps.B.id});
 await navigate(page,'B');await unload(page,'B');
 assert.deepEqual(errors,[]);
 proof.push({host:'C',remotes:['A','B'],bothActive:true,peerActions:true,hostOwnedApi:true,shared:shares,wrongSdkOriginCycleRedirectRejected:true,relativeStylePartialFailureClean:true,identityRejected:true,actualUpgradeRollback:true,actualConflictStyleClean:true,activeCycleRejected:true,independentUnload:true,pageErrors:errors});
 await page.close();
 const stressRounds=Number(process.env.NDS_COMPOSITION_STRESS_ROUNDS??0);
 if(stressRounds){
  const {page:stressPage,errors:stressErrors}=await openHost('C');
  const cdp=await stressPage.context().newCDPSession(stressPage);await cdp.send('Performance.enable');
  const measure=async()=>{await cdp.send('HeapProfiler.collectGarbage');const {metrics}=await cdp.send('Performance.getMetrics');return Number(((metrics.find(m=>m.name==='JSHeapUsedSize')?.value??0)/1024/1024).toFixed(2));};
  const cycle=async()=>{
   await load(stressPage,'A');await load(stressPage,'B');
   await peerPing(stressPage,'A','B');await peerPing(stressPage,'B','A');
   await unload(stressPage,'A');await unload(stressPage,'B');
   assert.equal(await stressPage.evaluate(ids=>ids.some(id=>window.__NDS_PLUGIN_HOST__.activeMap.has(id)||window.__NDS_PLUGIN_HOST__.actions.hasAction(id+'.ping')), [apps.A.id,apps.B.id]),false);
  };
  for(let i=0;i<10;i++)await cycle();
  const warmup=await measure(),samples=[];
  for(let i=1;i<=stressRounds;i++){
   await cycle();
   if(i%20===0||i===stressRounds)samples.push({round:i,heapMiB:await measure()});
  }
  const delta=Number((samples.at(-1).heapMiB-warmup).toFixed(2));
  assert.ok(delta<=4,'Composition release heap delta '+delta+' MiB');
  assert.deepEqual(stressErrors,[]);
  proof.push({host:'C',warmupRounds:10,rounds:stressRounds,pluginsPerRound:2,warmupHeapMiB:warmup,samples,deltaMiB:delta,allActionsAndStylesRemoved:true,pageErrors:stressErrors});
  await stressPage.close();
 }
 const d=await openHost('D');await d.page.goto(origins.D+'/portal/'+apps.D.id+'/view',{waitUntil:'networkidle'});
 await d.page.getByTestId(apps.D.id+'-view').waitFor();
 assert.equal(await d.page.getByTestId('theme-studio-open').count(),0);
 assert.deepEqual(d.errors,[]);proof.push({host:'D',screenDeepLink:true,adminStudioAbsent:true,pageErrors:d.errors});await d.page.close();
 for(const key of keys){
  const a=apps[key];if(a.host)assert.deepEqual(await hashTree(path.join(a.app,'dist/spa')),a.hostFiles,'Host build changed '+key);
  assert.deepEqual(await hashTree(path.join(a.app,'dist/plugin')),a.pluginFiles,'Plugin build changed '+key);
 }
 assert.ok(requests.filter(r=>r.url.startsWith('/plugin/')).every(r=>r.auth===null),'Host SSO must not leak to remote assets');
 console.log(JSON.stringify({browser:browser.version(),proof,hostAndRemoteHashesUnchanged:true,remoteSsoAbsent:true,requests:requests.filter(r=>r.url.startsWith('/api/')||r.url.startsWith('/plugin/'))},null,2));
}finally{await browser.close();await Promise.all(servers.map(server=>new Promise(resolve=>server.close(resolve))));}
