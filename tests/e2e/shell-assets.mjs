import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { expect } from '@playwright/test';
import { launchBrowser } from '../browser-launch.mjs';
import { expandSideGroup } from '../admin-navigation.mjs';

const dist=path.resolve(process.env.NDS_ADMIN_ASSET_DIST||'dist/spa');
const product=process.env.NDS_ASSET_PRODUCT||'hybrid';
assert.ok(['hybrid','admin'].includes(product));
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml'};
const server=http.createServer(async(req,res)=>{
  const u=new URL(req.url,'http://127.0.0.1'),file=path.join(dist,u.pathname==='/'?'index.html':u.pathname);
  try{const bytes=await readFile(file);res.setHeader('content-type',mime[path.extname(file)]||'application/octet-stream');res.end(bytes);}
  catch{res.setHeader('content-type','text/html');res.end(await readFile(path.join(dist,'index.html')));}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const origin='http://127.0.0.1:'+server.address().port,host='https://assets.example.test';
const browser=await launchBrowser(),errors=[],failures=[];
const svg=(w,h,color)=>Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'"><rect x="1" y="1" width="'+(w-2)+'" height="'+(h-2)+'" rx="2" fill="'+color+'"/></svg>');
const icon=svg(24,24,'#0052D9'),light=svg(188,26,'#0052D9'),dark=svg(188,26,'#FFFFFF'),compact=svg(32,32,'#00A870');
const unsafe=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>throw new Error("unsafe")</script></svg>');
const hash=b=>createHash('sha256').update(b).digest('hex');
const entry=(name,body,extra={})=>({kind:'image',mime:'image/svg+xml',path:name+'.svg',sha256:hash(body),...extra});
const resources={
  'logo.light':entry('logo-light',light),'logo.dark':entry('logo-dark',dark),'logo.compact':entry('logo-compact',compact),
  'menu.dashboard':entry('dashboard',icon),'menu.app':entry('app',icon),
  'menu.extension':entry('extension',icon,{sha256:'0'.repeat(64)}),
  'menu.work':entry('work',icon),'menu.file':entry('file',icon),'menu.folder':entry('folder',unsafe),
  'studio.color':entry('color',icon),'menu.custom-sensor':entry('sensor',icon)
};
const policy={mode:'hybrid',version:'v1',baseURL:host+'/theme/',allowedOrigins:[host],timeoutMs:5000,resources};
const validIds=new Set(['menu.dashboard','menu.app']);
async function setup(assetPolicy,handler) {
  const context=await browser.newContext({viewport:{width:1440,height:900}});
  const page=await context.newPage(),requests=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.text().startsWith('Theme asset fallback'))failures.push(m.text());});
  await page.addInitScript(()=>{
    const create=URL.createObjectURL,revoke=URL.revokeObjectURL;
    window.__assetTrace={created:[],revoked:[]};
    URL.createObjectURL=function(blob){const url=create.call(this,blob);window.__assetTrace.created.push(url);return url;};
    URL.revokeObjectURL=function(url){window.__assetTrace.revoked.push(url);return revoke.call(this,url);};
  });
  if(assetPolicy)await context.route('**/config.js',r=>r.fulfill({contentType:'application/javascript',body:'window.__NDS_CFG__='+JSON.stringify({
    origins:[{tag:'api',baseURL:origin+'/api/'}],requestDemo:false,allowedPluginOrigins:[origin],hostCapabilities:[],assetPolicy
  })+';'}));
  await context.addCookies([{name:'synthetic_asset_cookie',value:'not-secret',domain:'assets.example.test',path:'/',sameSite:'None',secure:true}]);
  await context.route(host+'/**',async r=>{
    const name=new URL(r.request().url()).pathname.split('/').at(-1);
    const headers=await r.request().allHeaders();
    requests.push({name,auth:!!headers.authorization,cookie:!!headers.cookie});
    try{await handler(r,name);}catch{/* timeout or disposed scope */}
  });
  return {context,page,requests};
}
const marker=page=>page.getByTestId('admin-brand-mark');
const state=page=>page.evaluate(()=>({created:window.__assetTrace.created.slice(),revoked:window.__assetTrace.revoked.slice()}));
const live=trace=>trace.created.filter(url=>!trace.revoked.includes(url));
const layouts=['side','top','mix','dual-column','mix-vertical','mix-horizontal'];
const presets=[['tdesign-default','#0052D9'],['tencent-cloud','#006EFF']];
function params(layout,preset,brand,mode,header=true,compact=false){return{layout,preset,brand,mode,header,compact};}
async function configure(page,p){
  await page.evaluate(async ({layout,preset,brand,mode,header,compact})=>{
    const s=window.__NDS_LAYOUT_STORE__;s.adminTheme.cancel();s.adminTheme.change({presetId:preset,brandInput:brand,brandRegenerated:false,overrides:{}});
    await s.applyStyleConfig({layout,mode,sideMode:mode,showHeader:header,isSidebarCompact:compact,splitMenu:true},{persist:false,immediate:true});
  },p);
  await expect(page.getByTestId('admin-shell')).toHaveAttribute('data-layout-mode',p.layout);
  await expect(page.getByTestId('admin-shell')).toHaveAttribute('data-admin-preset',p.preset);
}
async function geometry(page){
  return page.evaluate(async()=>{
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    const shell=document.querySelector('[data-testid="admin-shell"]');
    await Promise.allSettled((shell?.getAnimations({subtree:true})||[]).filter(a=>a instanceof CSSTransition).map(a=>a.finished));
    const marks=[...document.querySelectorAll('[data-testid="admin-brand-mark"]')];
    await Promise.all(marks.map(m=>m.decode()));
    const box=el=>{const r=el.getBoundingClientRect();return [r.x,r.y,r.width,r.height];};
    const visible=el=>{const r=el.getBoundingClientRect(),s=getComputedStyle(el);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none';};
    const icons=[...document.querySelectorAll('[data-admin-menu-icon]')].filter(visible).map(el=>{
      const s=getComputedStyle(el),row=el.closest('[data-testid^="rail-item-"],.t-menu__item');
      return {key:el.dataset.adminMenuIcon,scope:el.closest('[data-testid="admin-top-nav"]')?'top':el.closest('[data-testid="admin-dual-rail"]')?'rail':'side',
        box:box(el),row:row?box(row):null,color:s.color,paint:s.backgroundColor,mask:s.maskImage,asset:el.dataset.menuAssetId||'',hidden:el.getAttribute('aria-hidden')};
    });
    return {marks:marks.map(el=>({variant:el.dataset.brandVariant,mode:el.dataset.brandMode,box:box(el),fit:getComputedStyle(el).objectFit,
      src:el.getAttribute('src'),alt:el.alt,natural:[el.naturalWidth,el.naturalHeight]})),icons};
  });
}
function closeBox(a,b,label){assert.equal(a.length,b.length,label);a.forEach((x,i)=>assert.ok(Math.abs(x-b[i])<0.55,label+' '+JSON.stringify({a,b})));}
function rgba(value){const parts=value.match(/[\d.]+/g).map(Number);return parts.length===3?[...parts,1]:parts;}
function expectedRemote(k){return ['dashboard','dashboard-base','workspace'].includes(k);}
async function compare(local,remote,p){
  for(const page of [local.page,remote.page])await configure(page,p);
  await expect.poll(()=>marker(remote.page).getAttribute('src')).toMatch(/^blob:/);
  await expect.poll(async()=>{const g=await geometry(remote.page);return g.icons.filter(i=>expectedRemote(i.key)).every(i=>validIds.has(i.asset));}).toBe(true);
  const a=await geometry(local.page),b=await geometry(remote.page),label=JSON.stringify(p);
  assert.equal(a.marks.length,1,label);assert.equal(b.marks.length,1,label);
  const [x]=a.marks,[y]=b.marks;
  assert.deepEqual([y.variant,y.mode,y.fit,y.alt,y.natural],[x.variant,x.mode,x.fit,x.alt,x.natural],label);
  closeBox(x.box,y.box,label+' brand');assert.ok(!x.src.startsWith('blob:')&&y.src.startsWith('blob:'),label);
  assert.deepEqual(b.icons.map(i=>[i.scope,i.key]),a.icons.map(i=>[i.scope,i.key]),label);
  for(const [i,j] of a.icons.map((v,index)=>[v,b.icons[index]])){
    closeBox(i.box,j.box,label+' '+i.key);if(i.row&&j.row)closeBox(i.row,j.row,label+' row '+i.key);
    assert.deepEqual(rgba(j.color),rgba(i.color),label+' color '+i.key);
    if(expectedRemote(i.key)){assert.ok(j.mask.includes('blob:')&&j.hidden==='true',label+' remote icon '+i.key);assert.deepEqual(rgba(j.paint),rgba(j.color),label+' mask color '+i.key);}
    else assert.equal(j.asset,'',label+' local fallback '+i.key);
  }
  return {...p,logo:y.variant,remoteIcons:b.icons.filter(i=>i.asset).length,localIcons:b.icons.filter(i=>!i.asset).length,geometry:true};
}
async function respond(r,name){
  const cors={'access-control-allow-origin':origin};
  if(name==='work.svg')return r.fulfill({status:404,headers:cors,body:'missing'});
  if(name==='file.svg')return r.fulfill({contentType:'text/html',headers:cors,body:icon});
  const body={'logo-light.svg':light,'logo-dark.svg':dark,'logo-compact.svg':compact,'folder.svg':unsafe}[name]||icon;
  return r.fulfill({contentType:'image/svg+xml',headers:cors,body});
}
try {
  const local=await setup(undefined,r=>r.abort());
  await local.page.goto(origin+'/',{waitUntil:'networkidle'});
  await local.page.getByTestId('dashboard-base-page').waitFor();
  assert.deepEqual(local.requests,[]);assert.equal((await state(local.page)).created.length,0);
  const defaultLogo=await marker(local.page).getAttribute('src');
  let release;const gate=new Promise(r=>{release=r;});
  const remote=await setup(policy,async(r,name)=>{await gate;return respond(r,name);});
  await remote.page.goto(origin+'/',{waitUntil:'domcontentloaded'});
  await remote.page.getByTestId('dashboard-base-page').waitFor();
  await marker(remote.page).evaluate(el=>el.decode());
  assert.equal(await marker(remote.page).getAttribute('src'),await marker(local.page).getAttribute('src'));
  assert.ok(await remote.page.locator('svg[data-admin-menu-icon="dashboard"]').count()>0,'local SVG must render before remote response');
  release();
  const records=[];
  for(const layout of layouts){
    for(const [preset,brand] of presets)for(const mode of ['light','dark'])records.push(await compare(local,remote,params(layout,preset,brand,mode)));
    records.push(await compare(local,remote,params(layout,presets[0][0],presets[0][1],'light',false)));
    records.push(await compare(local,remote,params(layout,presets[0][0],presets[0][1],'dark',true,true)));
    console.log('Shell asset geometry passed',layout);
  }
  await configure(remote.page,params('dual-column','tdesign-default','#0052D9','light'));
  const rail=remote.page.getByTestId('rail-item-dashboard');
  await expect(rail).toHaveAttribute('aria-label','仪表盘');
  await rail.hover();
  await expect(remote.page.locator('.t-popup__content').filter({hasText:'仪表盘'})).toBeVisible();
  await remote.page.mouse.move(1000,500);
  // Actual side menu navigation exercises rejected individual resources.
  for(const page of [local.page,remote.page]){
    await configure(page,params('side','tdesign-default','#0052D9','light'));
    await expandSideGroup(page,'workspace');
    await page.getByTestId('nav-item-workspace-detail').click();
    await page.getByTestId('workspace-detail-page').waitFor();
  }
  await expect.poll(()=>failures.filter(s=>/menu\.(extension|file|work|folder)\b/.test(s)).length).toBe(4);
  for(const k of ['workspace-detail','workspace-workbench','workspace-multi'])assert.ok(await remote.page.locator('svg[data-admin-menu-icon="'+k+'"]').count()>0,k+' fallback');
  // Plugin metadata may contribute a semantic name, never a URL or arbitrary image.
  let forbidden=0;
  await remote.context.route('https://forbidden.example.test/**',async r=>{forbidden++;await r.abort();});
  await remote.page.evaluate(async()=>{
    await window.__NDS_PLUGIN_HOST__.installPlugin({id:'asset-icons-fixture',version:'1.0.0',install(){},routes:[
      {path:'/asset-icons-fixture/sensor',name:'asset-icons-fixture.sensor',meta:{shell:'admin',title:'Semantics',icon:'custom-sensor'},component:{render:()=> 'semantic icon fixture'}},
      {path:'/asset-icons-fixture/blocked',name:'asset-icons-fixture.blocked',meta:{shell:'admin',title:'URL rejected',icon:'https://forbidden.example.test/icon.svg'},component:{render:()=> 'invalid icon fixture'}}
    ]});
  });
  await expandSideGroup(remote.page,'plugins');
  const custom=remote.page.locator('[data-admin-menu-icon="asset-icons-fixture.sensor"]');
  await expect(custom).toHaveAttribute('data-menu-asset-id','menu.custom-sensor');await expect(custom).toBeVisible();
  await expect(remote.page.locator('svg[data-admin-menu-icon="asset-icons-fixture.blocked"]')).toBeVisible();
  assert.equal(forbidden,0);
  await remote.page.evaluate(()=>window.__NDS_PLUGIN_HOST__.unloadPlugin('asset-icons-fixture'));
  await expect(custom).toHaveCount(0);
  await remote.page.getByTestId('theme-studio-open').click();
  await remote.page.getByTestId('theme-studio').waitFor();
  await expect.poll(()=>remote.page.getByTestId('studio-tab-color').locator('img').getAttribute('src')).toMatch(/^blob:/);
  const perFile=Object.fromEntries([...new Set(remote.requests.map(r=>r.name))].map(name=>[name,remote.requests.filter(r=>r.name===name).length]));
  for(const name of ['logo-light.svg','logo-dark.svg','logo-compact.svg','dashboard.svg','app.svg','color.svg','sensor.svg'])assert.equal(perFile[name],1,name);
  assert.ok(Object.values(perFile).every(n=>n===1),'one request per semantic ID in scope');
  assert.ok(remote.requests.every(r=>!r.auth&&!r.cookie));
  assert.equal(local.requests.length,0);
  await remote.page.getByTestId('studio-cancel').click();
  await remote.page.getByTestId('theme-studio').waitFor({state:'detached'});
  const old=live(await state(remote.page));assert.ok(old.length>=6);
  await remote.page.evaluate(()=>window.__NDS_AUTH_STORE__.setSession('operator-bob',[]));
  await expect.poll(async()=>{const trace=await state(remote.page);return old.every(url=>trace.revoked.includes(url));}).toBe(true);
  await expect.poll(async()=>{const src=await marker(remote.page).getAttribute('src');return src?.startsWith('blob:')&&!old.includes(src);}).toBe(true);
  const current=live(await state(remote.page));
  assert.ok(current.length>0&&current.every(url=>!old.includes(url)));
  if(product==='hybrid'){
    await remote.page.getByTestId('goto-screen-btn').click();
    await remote.page.getByTestId('screen-shell').waitFor();
    await expect.poll(async()=>live(await state(remote.page)).length).toBe(0);
  }else assert.equal(await remote.page.getByTestId('goto-screen-btn').count(),0);
  const stopped=remote.requests.length;
  await remote.page.evaluate(()=>document.querySelector('#q-app').__vue_app__.config.globalProperties.$router.push('/shell-asset-test-missing'));
  await remote.page.getByTestId('not-found-page').waitFor();
  await expect.poll(async()=>live(await state(remote.page)).length).toBe(0);
  assert.equal(remote.requests.length,stopped);assert.equal(await marker(remote.page).count(),0);
  assert.equal((await state(remote.page)).created.length,(await state(remote.page)).revoked.length);
  await remote.context.close();await local.context.close();

  const offline=await setup({...policy,mode:'remote',timeoutMs:1000},r=>r.abort('failed'));
  await offline.page.goto(origin+'/',{waitUntil:'networkidle'});
  await offline.page.getByTestId('dashboard-base-page').waitFor();
  assert.ok(!(await marker(offline.page).getAttribute('src')).startsWith('blob:'));
  await marker(offline.page).evaluate(el=>el.decode());
  assert.ok(await offline.page.locator('svg[data-admin-menu-icon="dashboard"]').count()>0);
  assert.equal((await state(offline.page)).created.length,0);
  assert.ok(offline.requests.length>0);
  await offline.context.close();

  const badLogo=await setup({...policy,resources:{'logo.light':entry('logo-light',light,{sha256:'0'.repeat(64)})}},respond);
  await badLogo.page.goto(origin+'/',{waitUntil:'networkidle'});await badLogo.page.getByTestId('dashboard-base-page').waitFor();
  await expect.poll(()=>failures.some(s=>s==='Theme asset fallback logo.light integrity')).toBe(true);
  assert.equal(await marker(badLogo.page).getAttribute('src'),defaultLogo);
  assert.equal((await state(badLogo.page)).created.length,0);
  await badLogo.context.close();

  // A previous account's late network results must never paint in the new scope.
  let releaseOld;const oldGate=new Promise(r=>{releaseOld=r;});
  const counts={},delayedResources={'logo.light':entry('logo-light',light),'menu.dashboard':entry('dashboard',icon)};
  let oldResponses=0;
  const delayed=await setup({...policy,resources:delayedResources},async(r,name)=>{
    counts[name]=(counts[name]||0)+1;
    const old=counts[name]===1;
    if(old)await oldGate;
    try{await respond(r,name);}finally{if(old)oldResponses++;}
  });
  await delayed.page.goto(origin+'/',{waitUntil:'domcontentloaded'});await delayed.page.getByTestId('dashboard-base-page').waitFor();
  await expect.poll(()=>Object.values(counts).reduce((a,b)=>a+b,0)).toBe(2);
  assert.equal(await marker(delayed.page).getAttribute('src'),defaultLogo);
  await delayed.page.evaluate(()=>window.__NDS_AUTH_STORE__.setSession('operator-bob',[]));
  await expect.poll(()=>Object.values(counts).reduce((a,b)=>a+b,0)).toBe(4);
  await expect.poll(()=>marker(delayed.page).getAttribute('src')).toMatch(/^blob:/);
  await expect.poll(async()=>live(await state(delayed.page)).length).toBe(2);
  const newUrls=live(await state(delayed.page));
  releaseOld();await expect.poll(()=>oldResponses).toBe(2);
  assert.deepEqual(live(await state(delayed.page)),newUrls);
  assert.equal((await state(delayed.page)).created.length,2,'old pending bytes must not create a Blob');
  await delayed.context.close();
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({browser:browser.version(),product,geometryCases:records.length,records,localFirst:true,defaultRequests:0,perFile,failures,offline:true,logoIntegrityFallback:true,tooltipAccessible:true,pluginSemanticIcon:true,arbitraryPluginUrlRefused:true,pendingScopeCancelled:true,accountRelease:true,screenNoNewRequests:product==='hybrid',blankNoNewRequests:true,pageErrors:errors},null,2));
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
