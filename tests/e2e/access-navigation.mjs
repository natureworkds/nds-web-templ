import assert from 'node:assert/strict';
import http from 'node:http';
import path from 'node:path';
import { readFile } from 'node:fs/promises';
import { expect } from '@playwright/test';
import { launchBrowser } from '../browser-launch.mjs';

const dist=path.resolve(process.env.NDS_ACCESS_DIST||'dist/spa');
const basePath=process.env.NDS_ACCESS_BASE_PATH||'/';
assert.ok(basePath.startsWith('/')&&basePath.endsWith('/')&&!basePath.includes('..'));
const media={'.js':'text/javascript','.css':'text/css','.html':'text/html','.json':'application/json','.svg':'image/svg+xml'};
const observed={snapshot:0,logout:0,frame:0,external:0,authHeaders:0,aborted:0};
const pageGrant=pageKey=>({kind:'page',pageKey});
const frameGrant={kind:'iframe',resourceId:'gis'};
const linkGrant={kind:'external',linkId:'help'};
const base=()=>({
  userId:'operator-alice',tenantId:'tenant-a',revision:'1',permissions:['map:read','ui:settings'],
  routeGrants:[
    pageGrant('dashboard-base'),pageGrant('workspace-workbench'),pageGrant('workspace-detail'),
    pageGrant('demo-map:demo-map.view'),frameGrant,linkGrant
  ],
  menus:[{kind:'group',key:'backend-group',label:'授权导航',icon:'app',children:[
    {kind:'leaf',key:'backend-home',label:'授权首页',target:pageGrant('dashboard-base')},
    {kind:'leaf',key:'backend-work',label:'授权工作台',target:pageGrant('workspace-workbench')},
    {kind:'leaf',key:'backend-map',label:'授权地图',target:pageGrant('demo-map:demo-map.view')},
    {kind:'leaf',key:'backend-frame',label:'授权GIS',target:frameGrant},
    {kind:'leaf',key:'backend-help',label:'授权帮助',target:linkGrant}
  ]}]
});
let current=base(), nextDelay=0, status=200, logoutStatus=200, mode='managed', pendingResponse, delayedPending=false;
const server=http.createServer(async(req,res)=>{
  const url=new URL(req.url,'http://127.0.0.1');
  if(url.pathname===basePath+'config.js'){
    const origin='http://127.0.0.1:'+server.address().port;
    const config={
      origins:[{tag:'api',baseURL:origin+'/api/',authDomain:'host-sso',timeoutMs:2000}],
      requestDemo:false, allowedPluginOrigins:[origin], hostCapabilities:['canvas-webgl','web-worker','storage-indexeddb'],
      assetPolicy:{mode:'local'},navigationResources:{
        allowedOrigins:[origin],
        frames:{gis:{label:'可信GIS',url:'/mock-frame',menu:true,fallbackLinkId:'help'}},
        links:{help:{label:'可信帮助',url:'/mock-external',menu:true,open:'new-tab'}}
      },
      ...(mode==='managed'?{access:{mode:'managed',origin:'api',snapshotPath:'/access/snapshot',logoutPath:'/access/logout'}}:{})
    };
    res.setHeader('content-type','text/javascript');return res.end('window.__NDS_CFG__='+JSON.stringify(config)+';');
  }
  if(url.pathname==='/api/access/snapshot'){
    observed.snapshot++;
    if(/^Bearer synthetic-(alice|bob)$/.test(req.headers.authorization||''))observed.authHeaders++;
    const body=JSON.stringify(current),code=status,delay=nextDelay;nextDelay=0;
    const reply=()=>{if(!res.destroyed){res.writeHead(code,{'content-type':'application/json'});res.end(body);}};
    if(delay){
      req.on('aborted',()=>observed.aborted++);
      res.on('close',()=>{if(!res.writableEnded)observed.aborted++;});
      delayedPending=true;
      pendingResponse=new Promise(resolve=>setTimeout(()=>{reply();delayedPending=false;resolve();},delay));
    }else reply();
    return;
  }
  if(url.pathname==='/api/access/logout'){
    observed.logout++;
    res.writeHead(logoutStatus,{'content-type':'application/json'});return res.end('{}');
  }
  if(url.pathname==='/mock-frame'||url.pathname==='/mock-external'){
    assert.equal(req.headers.authorization,undefined,'resource request must not carry AE bearer token');
    if(url.pathname==='/mock-frame')observed.frame++;else observed.external++;
    res.setHeader('content-type','text/html');res.setHeader('cache-control','no-store');return res.end('<h1 data-testid="mock-resource">local fixture</h1>');
  }
  try{
    if(!url.pathname.startsWith(basePath)){res.writeHead(404);return res.end();}
    const file=path.join(dist,url.pathname.slice(basePath.length)||'index.html');
    res.setHeader('content-type',media[path.extname(file)]||'application/octet-stream');return res.end(await readFile(file));
  }catch{
    res.setHeader('content-type','text/html');return res.end(await readFile(path.join(dist,'index.html')));
  }
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await launchBrowser(),errors=[],results=[];
const context=await browser.newContext({viewport:{width:1440,height:900}});
await context.addInitScript(()=>{
  if(window.top!==window||location.pathname.startsWith('/mock-'))return;
  if(!sessionStorage.getItem('access-fixture-seeded')){
    sessionStorage.setItem('access-fixture-seeded','1');sessionStorage.setItem('nds-access-token','synthetic-alice');
  }
});
const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
const denied=()=>page.getByTestId('access-denied-page').waitFor();
const go=p=>page.goto(origin+basePath+p.replace(/^\/+/,''),{waitUntil:'networkidle'});
const push=async url=>page.evaluate(async p=>{
  const router=document.querySelector('#q-app').__vue_app__.config.globalProperties.$router;
  await router.push(p);
},url);
const has=async name=>page.evaluate(n=>document.querySelector('#q-app').__vue_app__.config.globalProperties.$router.hasRoute(n),name);
const refresh=async()=>{
  const item=page.getByText('刷新权限',{exact:true});
  await expect(item).toBeHidden();
  await page.getByTestId('header-user-btn').click();
  await item.click();
  await expect(item).toBeHidden();
};
try{
  await go('/workspace/detail/42');
  await page.getByTestId('workspace-detail-page').waitFor();
  assert.equal(await page.getByText('深链接详情页',{exact:true}).count()>0,true);
  assert.equal(await page.getByTestId('nav-item-workspace-detail').count(),0);
  await page.reload({waitUntil:'networkidle'});await page.getByTestId('workspace-detail-page').waitFor();
  assert.equal(await page.evaluate(()=>window.__NDS_AUTH_STORE__),undefined,'managed mode must not expose synthetic grant setter');
  assert.equal(await has('demo-map.view'),true);
  assert.equal(await has('demo-dispatch.view'),false);
  results.push('hidden direct link + reload; denied plugin route physically absent');

  for(const url of ['/screen/command','/_nds/custom/portal','/demo-dispatch/view','/_nds/embedded/unknown']){
    await go(url);await denied();
    assert.equal(await page.getByTestId('embedded-iframe').count(),0);
  }
  results.push('screen, custom, inactive plugin and unknown resource direct URLs denied');
  current={...base(),routeGrants:[...base().routeGrants,pageGrant('screen-command'),pageGrant('local-portal-demo')]};
  await go('/screen/command');
  await page.getByTestId('screen-shell').waitFor();
  assert.equal(await page.getByTestId('theme-studio-open').count(),0);
  assert.equal(await page.evaluate(()=>document.documentElement.getAttribute('theme-mode')),'dark');
  await go('/_nds/custom/portal');
  await page.getByTestId('custom-shell').waitFor();
  assert.equal(await page.getByTestId('admin-shell').count(),0);
  current={...base(),routeGrants:[pageGrant('dashboard-base'),frameGrant],menus:[]};
  await go('/_nds/embedded/gis');
  await page.frameLocator('[data-testid=embedded-iframe]').getByTestId('mock-resource').waitFor();
  assert.equal(await page.getByTestId('embedded-fallback').count(),0,'iframe grant never implicitly grants fallback external link');
  assert.equal(observed.external,0);
  current=base();
  results.push('explicit Screen/Custom grants work, iframe grant does not grant external fallback');
  await go('/');await page.getByTestId('dashboard-base-page').waitFor();
  for(const layout of ['side','top','mix','dual-column','mix-vertical','mix-horizontal']){
    await page.evaluate(l=>document.querySelector('#q-app').__vue_app__.config.globalProperties.$pinia._s.get('nds-layout').applyStyleConfig({layout:l,showHeader:true,splitMenu:true},{immediate:true}),layout);
    await expect(page.getByTestId('admin-shell')).toHaveAttribute('data-layout-mode',layout);
    if(layout==='top'||layout==='mix-horizontal'){
      await page.getByTestId('top-submenu-backend-group').hover();
      await expect(page.getByTestId('top-nav-item-backend-work')).toBeVisible();
      assert.equal(await page.getByTestId('top-nav-item-demo-dispatch.view').count(),0);
      await page.getByTestId('top-nav-item-backend-work').click();
    }else if(layout==='mix'||layout==='mix-vertical'){
      await page.getByTestId('top-nav-item-backend-group').click();
      await expect(page.getByTestId('nav-item-backend-work')).toBeVisible();
      assert.equal(await page.getByTestId('nav-item-demo-dispatch.view').count(),0);
      await page.getByTestId('nav-item-backend-work').click();
    }else{
      // Search is intentionally replaced by top navigation where a layout has it.
      await page.getByTestId('header-search-input').click();
      await expect(page.getByText('授权导航 / 授权工作台',{exact:true})).toBeVisible();
      assert.equal(await page.getByText('调度业务域 B',{exact:true}).count(),0);
      await page.getByText('授权导航 / 授权工作台',{exact:true}).click();
    }
    await page.getByTestId('home-page').waitFor();
    await expect(page).toHaveURL(/\/workspace\/workbench$/);
    await push('/dashboard/base');await page.getByTestId('dashboard-base-page').waitFor();
    console.log('Managed layout verified',layout);
  }
  await page.evaluate(()=>document.querySelector('#q-app').__vue_app__.config.globalProperties.$pinia._s.get('nds-layout').applyStyleConfig({layout:'side'},{immediate:true}));
  await expect(page.getByTestId('admin-shell')).toHaveAttribute('data-layout-mode','side');
  results.push('same ordered authorized menu/search in all six Admin layouts');
  await expect(page.getByTestId('submenu-backend-group')).toBeVisible();
  await page.getByTestId('header-search-input').click();
  await expect(page.getByText('授权导航 / 授权工作台',{exact:true})).toBeVisible();
  assert.equal(await page.getByText('授权导航 / 深链接详情页',{exact:true}).count(),0);
  await page.getByText('授权导航 / 授权工作台',{exact:true}).click();await page.getByTestId('home-page').waitFor();
  assert.equal(await page.getByTestId('goto-demo-dispatch').count(),0);
  await expect(page.getByTestId('plugin-count-tag')).toContainText('Active Plugins: 1 (demo-map)');
  await page.getByTestId('open-settings-btn').click();
  await page.getByTestId('switch-show-breadcrumb').click();
  await page.getByTestId('switch-use-tabs').click();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('admin-breadcrumb')).toContainText('授权导航');
  await expect(page.getByTestId('admin-breadcrumb')).toContainText('授权工作台');
  await push('/demo-map/view');
  await expect(page).toHaveURL(/\/demo-map\/view$/);
  await push('/_nds/embedded/gis');
  await page.frameLocator('[data-testid=embedded-iframe]').getByTestId('mock-resource').waitFor();
  await expect(page.getByTestId('embedded-fallback')).toBeVisible();
  const popup=context.waitForEvent('page');await page.getByTestId('embedded-fallback').click();
  const external=await popup;await external.getByTestId('mock-resource').waitFor();await external.close();
  results.push('IAM menu grouping/search/breadcrumb and trusted iframe/external IDs');

  const oldRequests=observed.snapshot;
  current={...base(),revision:'2',routeGrants:[pageGrant('dashboard-base')],menus:[]};
  nextDelay=500;
  await refresh();
  await expect.poll(()=>observed.snapshot).toBeGreaterThan(oldRequests);
  await expect(page.getByTestId('embedded-iframe')).toHaveCount(0);
  await expect(page.getByTestId('nav-item-backend-frame')).toHaveCount(0);
  await page.getByTestId('dashboard-base-page').waitFor();
  assert.equal(await has('demo-map.view'),false);
  const tabs=await page.evaluate(()=>document.querySelector('#q-app').__vue_app__.config.globalProperties.$pinia._s.get('nds-layout').openTabs.map(t=>t.path));
  assert.deepEqual(tabs,['/dashboard/base']);
  assert.equal(await page.getByTestId('submenu-backend-group').count(),0);
  await push('/demo-map/view');await denied();
  results.push('revoke current frame -> fallback, empty menu and pruned actual tabs, plugin removed/direct denied');

  current={...base(),revision:'3',routeGrants:[pageGrant('workspace-detail')],menus:[]};
  await go('/workspace/detail/42');await page.getByTestId('workspace-detail-page').waitFor();
  await expect(page.getByTestId('submenu-backend-group')).toHaveCount(0);
  await go('/');await denied();
  results.push('empty menu can still grant hidden detail; no implicit home entitlement');

  current={...base(),routeGrants:[...base().routeGrants,{kind:'page',pageKey:'untrusted',component:'https://evil.invalid/p.js'}]};
  await go('/dashboard/base');await denied();
  await expect(page.getByTestId('access-status')).toContainText('无效数据');
  assert.equal(await has('demo-map.view'),false);
  status=403;current=base();
  await page.getByTestId('access-refresh').click();await expect(page.getByTestId('access-status')).toContainText('权限服务不可用');
  status=200;
  await page.getByTestId('access-refresh').click();await page.getByTestId('dashboard-base-page').waitFor();
  results.push('invalid/403 fail closed and explicit retry restores authorized snapshot');

  // Two real managed refreshes; old response completes late and cannot restore its tenant/grants.
  nextDelay=1800;current=base();const before=observed.snapshot;
  await refresh();await expect.poll(()=>observed.snapshot).toBeGreaterThan(before);
  await page.evaluate(()=>sessionStorage.setItem('nds-access-token','synthetic-bob'));
  current={...base(),userId:'operator-bob',tenantId:'tenant-b',revision:'4',permissions:['ui:settings'],routeGrants:[pageGrant('dashboard-base')],menus:[]};
  // Deliberately start the same public store operation while a prior HTTP response is pending.
  // Header account/profile DOM can remount during loading; normal UI refresh was tested above.
  assert.equal(delayedPending,true,'The first snapshot response must still be in flight');
  await page.evaluate(()=>document.querySelector('#q-app').__vue_app__.config.globalProperties.$pinia._s.get('nds-auth').refresh());
  await expect(page.getByTestId('header-user-btn')).toContainText('operator-bob');
  await pendingResponse;
  assert.equal(await has('demo-map.view'),false);
  await expect(page.getByTestId('submenu-backend-group')).toHaveCount(0);
  results.push('late captured old-tenant response cannot restore grants after account switch');
  await page.evaluate(()=>document.querySelector('#q-app').__vue_app__.config.globalProperties.$pinia._s.get('nds-layout').applyStyleConfig({layout:'top'},{immediate:true}));
  await expect(page.getByTestId('admin-shell')).toHaveAttribute('data-layout-mode','top');
  current={...current,tenantId:'tenant-c',revision:'5'};
  await refresh();
  await expect.poll(()=>page.evaluate(()=>document.querySelector('#q-app').__vue_app__.config.globalProperties.$pinia._s.get('nds-layout').activeUserId))
    .toBe('managed:'+JSON.stringify(['tenant-c','operator-bob']));
  await expect(page.getByTestId('admin-shell')).toHaveAttribute('data-layout-mode','side');
  results.push('same user in a different tenant does not inherit prior layout storage');

  logoutStatus=500;
  await page.getByTestId('header-user-btn').click();await page.getByText('退出登录',{exact:true}).click();await denied();
  await expect.poll(()=>observed.logout).toBe(1);
  await expect.poll(()=>page.evaluate(()=>sessionStorage.getItem('nds-access-token'))).toBe(null);
  const count=observed.snapshot;
  await page.getByTestId('access-refresh').click();
  await expect(page.getByTestId('access-status')).toContainText('会话已退出');
  assert.equal(observed.snapshot,count);
  results.push('server logout error still clears credential/local grants; refresh cannot reopen closed session');

  mode='disabled';const beforeDisabled=observed.snapshot;
  await go('/dashboard/base');await denied();
  assert.equal(observed.snapshot,beforeDisabled);
  assert.equal(await has('demo-map.view'),false);
  assert.equal(observed.authHeaders,observed.snapshot,'every real snapshot call used managed synthetic bearer');
  assert.deepEqual(errors,[]);
  results.push('missing access config defaults closed; no IAM network request');
  console.log(JSON.stringify({browser:browser.version(),basePath,observed,results,pageErrors:errors},null,2));
}finally{
  await context.close();await browser.close();await new Promise(resolve=>server.close(resolve));
}
