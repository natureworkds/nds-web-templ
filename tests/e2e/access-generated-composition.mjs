import assert from 'node:assert/strict';
import http from 'node:http';
import path from 'node:path';
import {readFile} from 'node:fs/promises';
import {expect} from '@playwright/test';
import {launchBrowser} from '../browser-launch.mjs';

const matrix=process.env.NDS_GENERATED_MATRIX_DIR;
assert.ok(matrix,'Use actual independently built candidate A/B fixtures.');
const apps=Object.fromEntries(await Promise.all(['A','B'].map(async key=>[key,JSON.parse(await readFile(path.join(matrix,key+'-build-evidence.json'),'utf8'))])));
const origins={},servers=[],snapshots={},requests=[],results=[],snapshotCalls=new Map();
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml'};
const json=(res,value,code=200)=>{res.writeHead(code,{'content-type':'application/json'});res.end(JSON.stringify(value));};
const grant=pageKey=>({kind:'page',pageKey});
const pageKey=id=>id+':'+id+'.view';
for(const key of ['A','B']){
  const app=apps[key],server=http.createServer(async(req,res)=>{
    const u=new URL(req.url,'http://127.0.0.1');
    requests.push({host:key,path:u.pathname,authenticated:!!req.headers.authorization});
    if(u.pathname==='/portal/config.js'){
      res.setHeader('content-type','text/javascript');
      return res.end('window.__NDS_CFG__='+JSON.stringify({requestDemo:false,origins:[{tag:'api',baseURL:origins[key]+'/api/',authDomain:'host-sso'}],
        access:{mode:'managed',origin:'api',snapshotPath:'/access/snapshot',logoutPath:'/access/logout'},allowedPluginOrigins:Object.values(origins),
        hostCapabilities:['canvas-webgl','web-worker','storage-indexeddb'],assetPolicy:{mode:'local'},navigationResources:{allowedOrigins:[],frames:{},links:{}}})+';');
    }
    if(u.pathname==='/api/access/snapshot'){
      if(req.headers.authorization!=='Bearer synthetic-host-'+key)return json(res,{},401);
      const snapshot=snapshots[key],callKey=key+':'+snapshot.revision;
      const count=(snapshotCalls.get(callKey)??0)+1;snapshotCalls.set(callKey,count);
      // Force topology-induced refresh to remain pending while the first revoke callback unwinds.
      if(snapshot.revision==='5'&&count>1)await new Promise(resolve=>setTimeout(resolve,400));
      return json(res,snapshot);
    }
    if(u.pathname==='/api/echo'){
      if(req.headers.authorization!=='Bearer synthetic-host-'+key)return json(res,{},403);
      return json(res,{host:key,verified:true});
    }
    const remote=u.pathname.startsWith('/plugin/');
    if(remote)res.setHeader('access-control-allow-origin','*');
    if(!remote&&!u.pathname.startsWith('/portal/'))return json(res,{},404);
    const root=path.resolve(app.app,remote?'dist/plugin':'dist/spa');
    const relative=u.pathname.slice(remote?'/plugin/'.length:'/portal/'.length)||'index.html';
    const file=path.resolve(root,relative);
    if(!file.startsWith(root+path.sep))return json(res,{},403);
    try{res.setHeader('content-type',mime[path.extname(file)]??'application/octet-stream');return res.end(await readFile(file));}
    catch{if(remote)return json(res,{},404);res.setHeader('content-type','text/html');return res.end(await readFile(path.join(root,'index.html')));}
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));servers.push(server);origins[key]='http://127.0.0.1:'+server.address().port;
}
const browser=await launchBrowser();
try{
  for(const [hostKey,remoteKey] of [['A','B'],['B','A']]){
    const own=apps[hostKey].id,remote=apps[remoteKey].id;
    const initial={userId:'same-user',tenantId:'tenant-'+hostKey,revision:'1',permissions:[],
      routeGrants:[grant('dashboard-base'),grant(pageKey(own))],menus:[]};
    snapshots[hostKey]=initial;
    const context=await browser.newContext({viewport:{width:1440,height:900}});
    const page=await context.newPage(),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(key=>{if(window.top===window)sessionStorage.setItem('nds-access-token','synthetic-host-'+key);},hostKey);
    await page.goto(origins[hostKey]+'/portal/',{waitUntil:'networkidle'});await page.getByTestId('dashboard-base-page').waitFor();
    const ready=()=>page.waitForFunction(()=>document.querySelector('#q-app').__vue_app__.config.globalProperties.$pinia._s.get('nds-auth').accessState.status==='ready');
    const refresh=async()=>{
      const item=page.getByText('刷新权限',{exact:true});await expect(item).toBeHidden();await page.getByTestId('header-user-btn').click();await item.click();await expect(item).toBeHidden();await ready();
    };
    const load=()=>page.evaluate(async(url)=>{
      const host=document.querySelector('#q-app').__vue_app__._context.provides['nds-plugin-host'];
      try{return {id:(await host.loadRemoteManifest(url)).instance.pluginId};}catch(e){return {error:e.message};}
    },origins[remoteKey]+'/plugin/manifest.json');
    const invoke=(name,input)=>page.evaluate(async({name,input})=>{
      const host=document.querySelector('#q-app').__vue_app__._context.provides['nds-plugin-host'];
      try{return {output:await host.actions.dispatch(name,input,{caller:'user'})};}catch(e){return {error:e.message};}
    },{name,input});
    const push=path=>page.evaluate(async path=>document.querySelector('#q-app').__vue_app__.config.globalProperties.$router.push(path),path);
    const has=()=>page.evaluate(id=>document.querySelector('#q-app').__vue_app__.config.globalProperties.$router.hasRoute(id+'.view'),remote);
    assert.match((await load()).error,/Missing plugin load permission/);
    snapshots[hostKey]={...initial,revision:'2',permissions:['plugin:load','plugin:load:'+remote]};
    await refresh();assert.deepEqual(await load(),{id:remote});await ready();
    assert.equal(await has(),false,'Loading trusted plugin code does not admit its business route.');
    assert.match((await invoke(remote+'.ping',{echo:'x'})).error,/Missing permissions/);
    assert.match((await invoke(remote+'.probeApi',{})).error,/Missing permissions/);
    const permissions=['plugin:load','plugin:load:'+remote,'action:'+own+'.ping','action:'+own+'.peerPing','action:'+remote+'.ping','action:'+remote+'.peerPing','action:'+remote+'.probeApi','service:api'];
    snapshots[hostKey]={...initial,revision:'3',permissions,routeGrants:[...initial.routeGrants,grant(pageKey(remote))],
      menus:[{kind:'leaf',key:'remote',label:'授权远程业务',target:grant(pageKey(remote))}]};
    await refresh();assert.equal(await has(),true);
    await push('/'+remote+'/view');await page.getByTestId(remote+'-view').waitFor();assert.ok(page.url().endsWith('/portal/'+remote+'/view'));
    assert.deepEqual((await invoke(own+'.peerPing',{target:remote,echo:'A/B'})).output,{pong:'A/B',owner:remote});
    assert.deepEqual((await invoke(remote+'.peerPing',{target:own,echo:'B/A'})).output,{pong:'B/A',owner:own});
    assert.deepEqual((await invoke(remote+'.probeApi',{})).output,{host:hostKey,verified:true});
    assert.ok(await page.locator('link[data-nds-plugin-id="'+remote+'"]').count()>0);
    snapshots[hostKey]={...initial,revision:'4',permissions:permissions.filter(p=>p!=='action:'+own+'.ping'),routeGrants:[...initial.routeGrants,grant(pageKey(remote))]};
    await refresh();
    assert.match((await invoke(remote+'.peerPing',{target:own,echo:'blocked'})).error,/Missing permissions/);
    // Removing the per-plugin load grant and page grant in one authoritative snapshot.
    snapshots[hostKey]={...initial,revision:'5',permissions:[]};
    await refresh();
    try{await page.getByTestId('dashboard-base-page').waitFor({timeout:5000});await ready();}
    catch(error){
      console.error('Managed revocation diagnostic',JSON.stringify(await page.evaluate(()=>{
        const app=document.querySelector('#q-app').__vue_app__;
        const auth=app.config.globalProperties.$pinia._s.get('nds-auth');
        const host=app._context.provides['nds-plugin-host'];
        return {url:location.href,route:String(app.config.globalProperties.$router.currentRoute.value.name),status:auth.accessState.status,
          epoch:auth.accessState.epoch,grants:auth.accessState.snapshot?.routeGrants,active:[...host.activeMap.keys()],
          body:document.body.innerText.slice(0,220)};
      })));
      throw error;
    }
    assert.equal(await has(),false);
    assert.equal(await page.locator('link[data-nds-plugin-id="'+remote+'"]').count(),0);
    assert.equal(await page.evaluate(id=>document.querySelector('#q-app').__vue_app__._context.provides['nds-plugin-host'].activeMap.has(id),remote),false);
    assert.match((await invoke(remote+'.ping',{echo:'blocked'})).error,/Action not found/);
    assert.deepEqual(errors,[]);
    results.push({host:hostKey,remote:remoteKey,independentArchive:true,loadDoesNotGrantRoute:true,actionsDefaultDeny:true,explicitRoute:true,mutualPeerAction:true,hostAeOnly:true,nestedPermissionDenied:true,revocationCleanup:true,pageErrors:errors});
    await context.close();
  }
  assert.equal(requests.filter(r=>r.path.startsWith('/plugin/')&&r.authenticated).length,0,'Remote artifacts must not receive host authorization token');
  assert.equal(requests.filter(r=>r.path==='/api/echo'&&r.authenticated).length,2);
  console.log(JSON.stringify({browser:browser.version(),results,apiRequests:requests.filter(r=>r.path==='/api/echo'),remoteCredentialLeaks:0},null,2));
}finally{await browser.close();await Promise.all(servers.map(s=>new Promise(resolve=>s.close(resolve))));}
