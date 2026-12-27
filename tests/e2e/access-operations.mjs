import assert from 'node:assert/strict';
import http from 'node:http';
import path from 'node:path';
import {readFile} from 'node:fs/promises';
import {expect} from '@playwright/test';
import {launchBrowser} from '../browser-launch.mjs';

const dist=path.resolve(process.env.NDS_ACCESS_DIST||'dist/spa'),plugin=path.resolve('dist/plugin');
const base=process.env.NDS_ACCESS_BASE_PATH||'/';
const grant=pageKey=>({kind:'page',pageKey});
const perms=['map:read','ui:settings','ai:open','context:demo-map.context','block:demo-map.card','action:demo-map.probeApi','service:api'];
let session={userId:'operator-alice',tenantId:'tenant-a',revision:'1',permissions:[...perms],routeGrants:[grant('dashboard-base'),grant('workspace-workbench'),grant('demo-map:demo-map.view'),grant('demo-dispatch:demo-dispatch.view')],menus:[]};
let remoteManifestCount=0,remoteAssetCount=0,rawAiRequests=0;
let releaseSlow,releaseEntry,delayEntry=false;
const snapshotRequests=new Map();
const api=[],results=[],errors=[];
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.woff2':'font/woff2'};
const server=http.createServer(async(req,res)=>{
  const u=new URL(req.url,'http://127.0.0.1');
  const json=(status,data)=>{res.writeHead(status,{'content-type':'application/json'});res.end(JSON.stringify(data));};
  if(u.pathname===base+'config.js'){
    res.setHeader('content-type','text/javascript');
    return res.end('window.__NDS_CFG__='+JSON.stringify({requestDemo:false,origins:[{tag:'api',baseURL:origin+'/api/',authDomain:'host-sso',timeoutMs:3000}],
      access:{mode:'managed',origin:'api',snapshotPath:'/access/snapshot',logoutPath:'/access/logout'},
      allowedPluginOrigins:[origin],hostCapabilities:['canvas-webgl','web-worker','storage-indexeddb'],assetPolicy:{mode:'local'},navigationResources:{allowedOrigins:[],frames:{},links:{}}})+';');
  }
  if(u.pathname==='/api/access/snapshot'){
    const snapshot=session,count=(snapshotRequests.get(snapshot.revision)??0)+1;
    snapshotRequests.set(snapshot.revision,count);
    if(snapshot.revision==='5'&&count>1)await new Promise(resolve=>setTimeout(resolve,400));
    return json(200,snapshot);
  }
  if(u.pathname==='/api/access/logout')return json(200,{});
  if(u.pathname==='/outside-ai'){rawAiRequests++;return json(500,{});}
  if(u.pathname.startsWith('/api/assets/')){
    // Independent server-side fixture grants derive from verified synthetic credential, never UI/caller input.
    const token=req.headers.authorization;
    const tenant=token==='Bearer synthetic-a'?'tenant-a':token==='Bearer synthetic-b'?'tenant-b':null;
    let code=tenant?200:401;
    const resourceTenant=u.pathname.match(/^\/api\/assets\/(tenant-[ab])$/)?.[1];
    if((resourceTenant&&tenant!==resourceTenant)||u.pathname==='/api/assets/protected')code=403;
    api.push({path:u.pathname,tenant,status:code});
    if(u.pathname==='/api/assets/slow'){
      await new Promise(resolve=>releaseSlow=resolve);
      if(res.destroyed)return;
    }
    return json(code,{tenant,synthetic:true});
  }
  if(u.pathname.startsWith('/remote/')){
    if(u.pathname.endsWith('manifest.json')){
      remoteManifestCount++;
      const manifest=JSON.parse(await readFile(path.join(plugin,'manifest.json'),'utf8'));
      return json(200,{...manifest,entry:'./remoteEntry.js',assetsBase:'./',styles:(manifest.styles??[]).map(u=>'./assets/'+u.split('/').at(-1))});
    }else remoteAssetCount++;
    if(delayEntry&&u.pathname.endsWith('/remoteEntry.js')){
      delayEntry=false;
      await new Promise(resolve=>releaseEntry=resolve);
      if(res.destroyed)return;
    }
    const file=path.resolve(plugin,u.pathname.slice('/remote/'.length));
    if(!file.startsWith(plugin+path.sep))return json(403,{});
    try{res.setHeader('content-type',mime[path.extname(file)]||'application/octet-stream');return res.end(await readFile(file));}
    catch{return json(404,{});}
  }
  if(!u.pathname.startsWith(base))return json(404,{});
  const file=path.resolve(dist,u.pathname.slice(base.length)||'index.html');
  if(!file.startsWith(dist+path.sep))return json(403,{});
  try{res.setHeader('content-type',mime[path.extname(file)]||'application/octet-stream');res.end(await readFile(file));}
  catch{res.setHeader('content-type','text/html');res.end(await readFile(path.join(dist,'index.html')));}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const origin='http://127.0.0.1:'+server.address().port,browser=await launchBrowser();
const context=await browser.newContext({viewport:{width:1440,height:900}});
await context.addInitScript(()=>{if(window.top===window&&!sessionStorage.getItem('nds-access-token'))sessionStorage.setItem('nds-access-token','synthetic-a');});
const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
const refresh=async()=>{
  const item=page.getByText('刷新权限',{exact:true});
  await expect(item).toBeHidden();
  await page.getByTestId('header-user-btn').click();
  await item.click();
  await expect(item).toBeHidden();
};
const authReady=()=>page.waitForFunction(()=>document.querySelector('#q-app').__vue_app__.config.globalProperties.$pinia._s.get('nds-auth').accessState.status==='ready');
const invoke=(name,input,opts)=>page.evaluate(async({name,input,opts})=>{
  const host=document.querySelector('#q-app').__vue_app__._context.provides['nds-plugin-host'];
  try{return {result:await host.actions.requestAiAction(name,input,opts)};}catch(e){return {error:e.message};}
},{name,input,opts});
try{
  await page.goto(origin+base+'workspace/workbench?aiEndpoint='+encodeURIComponent(origin+'/outside-ai'),{waitUntil:'networkidle'});
  await page.getByTestId('home-page').waitFor();
  assert.equal(await page.evaluate(()=>typeof window.__NDS_LAYOUT_STORE__),'undefined');
  assert.equal(await page.evaluate(()=>typeof window.__NDS_PLUGIN_HOST__),'undefined');
  await expect(page.getByTestId('open-settings-btn')).toBeVisible();
  await expect(page.getByTestId('open-copilot-btn')).toBeVisible();
  await expect(page.getByTestId('demo-dispatch-flyto-btn')).toBeVisible();
  assert.equal(await page.getByTestId('unload-demo-map-btn').count(),0);
  await page.getByTestId('demo-dispatch-flyto-btn').click();
  await expect(page.getByTestId('demo-dispatch-result')).toContainText('"success":true');
  await page.getByTestId('open-copilot-btn').click();
  await expect(page.getByTestId('managed-ai-gateway-status')).toBeVisible();
  assert.equal(await page.getByTestId('copilot-send-chat').count(),0);
  await expect(page.getByTestId('copilot-request-dangerous')).toBeHidden(); // v-can exact operation grant
  await page.getByTestId('copilot-collect-ctx').click();
  await expect(page.getByTestId('copilot-ctx-output')).toContainText('[REDACTED]');
  await page.getByTestId('copilot-spawn-card').click();
  await expect(page.getByTestId('ai-block-demo-map.card')).toBeVisible();
  assert.match((await invoke('demo-map.resetAll',{reason:'fixture'})).error,/Missing permissions/);
  assert.match((await invoke('demo-map.flyTo',{lng:1,lat:2},{userId:'forged'})).error,/user mismatch/);
  assert.equal(rawAiRequests,0);
  results.push('UI/direct action authorization and context/block access; no unmanaged AI transport');console.log(results.at(-1));

  assert.deepEqual((await invoke('demo-map.probeApi',{service:'api',path:'/assets/read'})).result.output,{tenant:'tenant-a',synthetic:true});
  const blocked=await invoke('demo-map.probeApi',{service:'api',path:'/assets/protected'});
  assert.ok(blocked.error,'backend must independently reject direct operation bypass');
  assert.ok((await invoke('demo-map.probeApi',{service:'api',path:'/assets/tenant-b'})).error);
  assert.deepEqual(api.map(x=>x.status),[200,403,403]);
  assert.match((await invoke('demo-map.probeApi',{service:'api',path:'https://example.invalid'})).error,/Invalid logical service path/);
  results.push('real AE authenticated HTTP 200/403 independent backend checks and absolute-path rejection');console.log(results.at(-1));

  await page.evaluate(async()=>{
    const host=document.querySelector('#q-app').__vue_app__._context.provides['nds-plugin-host'];
    await host.installPlugin({id:'fixture-cache',version:'1.0.0',install(ctx){globalThis.fixtureAcquire=()=>ctx.getRequestClient('api');}});
  });
  await authReady();
  await page.evaluate(()=>{globalThis.fixtureOldClient=globalThis.fixtureAcquire();});
  await page.evaluate(async()=>{
    const host=document.querySelector('#q-app').__vue_app__._context.provides['nds-plugin-host'];
    globalThis.fixtureSlow=host.actions.requestAiAction('demo-map.probeApi',{service:'api',path:'/assets/slow'}).then(()=>({unexpected:true}),e=>({rejected:e.message}));
  });
  await expect.poll(()=>api.some(v=>v.path.endsWith('/slow'))).toBe(true);
  await page.evaluate(()=>sessionStorage.setItem('nds-access-token','synthetic-b'));
  assert.match((await invoke('demo-map.probeApi',{service:'api',path:'/assets/read'})).error,/session unavailable/);
  session={...session,tenantId:'tenant-b',revision:'2'};
  await page.keyboard.press('Escape');await refresh();await authReady();
  releaseSlow();
  assert.ok((await page.evaluate(()=>globalThis.fixtureSlow)).rejected);
  const count=api.length;
  assert.match(await page.evaluate(async()=>{try{await globalThis.fixtureOldClient.get('/assets/read');return 'unexpected';}catch(e){return e.message;}}),/session changed/);
  assert.equal(api.length,count);
  assert.deepEqual((await invoke('demo-map.probeApi',{service:'api',path:'/assets/read'})).result.output,{tenant:'tenant-b',synthetic:true});
  assert.deepEqual((await invoke('demo-map.probeApi',{service:'api',path:'/assets/tenant-b'})).result.output,{tenant:'tenant-b',synthetic:true});
  assert.ok((await invoke('demo-map.probeApi',{service:'api',path:'/assets/tenant-a'})).error);
  results.push('credential replacement fails closed, late AE result rejected, same user new tenant request uses new identity');console.log(results.at(-1));

  session={...session,revision:'2b',permissions:perms.filter(p=>p!=='service:api')};
  await refresh();await authReady();
  const callsBefore=api.length;
  assert.match((await invoke('demo-map.probeApi',{service:'api',path:'/assets/read'})).error,/Missing service permission/);
  assert.equal(api.length,callsBefore);
  const load=()=>page.evaluate(async url=>{
    const host=document.querySelector('#q-app').__vue_app__._context.provides['nds-plugin-host'];
    try{return {plugin:(await host.loadRemoteManifest(url)).instance.pluginId};}catch(e){return {error:e.message};}
  },origin+'/remote/manifest.json');
  assert.match((await load()).error,/Missing plugin load permission/);assert.equal(remoteManifestCount,0);
  session={...session,revision:'3',permissions:[...perms,'plugin:load']};await refresh();await authReady();
  assert.match((await load()).error,/Missing plugin load permission/);assert.equal(remoteManifestCount,1);assert.equal(remoteAssetCount,0);
  session={...session,revision:'4',permissions:[...perms,'plugin:load','plugin:load:demo-map','map:admin']};await refresh();await authReady();
  const assetsBefore=remoteAssetCount;delayEntry=true;
  await page.evaluate(async url=>{
    const host=document.querySelector('#q-app').__vue_app__._context.provides['nds-plugin-host'];
    globalThis.fixtureRemote=host.loadRemoteManifest(url).then(()=>({unexpected:true}),e=>({rejected:e.message}));
  },origin+'/remote/manifest.json');
  await expect.poll(()=>remoteAssetCount).toBe(assetsBefore+1);
  session={...session,revision:'4a',permissions:[...perms]};await refresh();await authReady();
  releaseEntry();assert.ok((await page.evaluate(()=>globalThis.fixtureRemote)).rejected);
  assert.equal(remoteAssetCount,assetsBefore+1,'revoked during entry verification: no executable module loads');
  session={...session,revision:'4b',permissions:[...perms,'plugin:load','plugin:load:demo-map','map:admin']};await refresh();await authReady();
  const loaded=await load();assert.deepEqual(loaded,{plugin:'demo-map'});await authReady();
  assert.ok((await invoke('demo-map.probeApi',{service:'api',path:'/assets/protected'})).error,'frontend map:admin does not grant independent backend admin access');
  assert.ok(remoteAssetCount>0);
  await page.getByTestId('open-copilot-btn').click();
  await page.getByTestId('copilot-request-dangerous').click();await page.getByTestId('confirm-card').waitFor();
  const ticket=(await invoke('demo-map.resetAll',{reason:'old'})).result.ticket;
  await page.keyboard.press('Escape');
  await page.evaluate(()=>document.querySelector('#q-app').__vue_app__.config.globalProperties.$router.push('/demo-map/view'));
  await page.getByTestId('demo-map-view').waitFor();
  session={...session,revision:'5',permissions:['map:read'],routeGrants:[grant('dashboard-base'),grant('workspace-workbench')]};await refresh();await authReady();
  await page.getByTestId('dashboard-base-page').waitFor();
  await expect.poll(()=>page.evaluate(()=>document.querySelector('#q-app').__vue_app__._context.provides['nds-plugin-host'].activeMap.has('demo-map'))).toBe(false);
  assert.equal(await page.getByTestId('open-settings-btn').count(),0);
  assert.equal(await page.getByTestId('open-copilot-btn').count(),0);
  assert.equal(await page.getByTestId('confirm-card').count(),0);
  const old=await page.evaluate(async ticket=>{
    const host=document.querySelector('#q-app').__vue_app__._context.provides['nds-plugin-host'];
    try{await host.actions.confirmAndExecute(ticket.ticketId,{action:ticket.action,input:{reason:'old'}});return 'executed';}catch(e){return e.message;}
  },ticket);
  assert.notEqual(old,'executed');
  results.push('remote manifest preflight with separate global/per-plugin grants, valid load, revoke cleans remote and UI/ticket');
  assert.equal(rawAiRequests,0);
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({browser:browser.version(),base,results,api,remoteManifestCount,remoteAssetCount,rawAiRequests,pageErrors:errors},null,2));
}finally{releaseSlow?.();releaseEntry?.();await context.close();await browser.close();await new Promise(resolve=>server.close(resolve));}
