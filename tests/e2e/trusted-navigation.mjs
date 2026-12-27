import assert from 'node:assert/strict';
import http from 'node:http';
import path from 'node:path';
import { readFile } from 'node:fs/promises';
import { expect } from '@playwright/test';
import { launchBrowser } from '../browser-launch.mjs';
import { expandSideGroup } from '../admin-navigation.mjs';

const dist=path.resolve(process.env.NDS_TRUSTED_NAV_DIST||'dist/spa');
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.json':'application/json'};
const server=http.createServer(async(req,res)=>{
  const url=new URL(req.url,'http://127.0.0.1');
  const file=path.join(dist,url.pathname==='/'?'index.html':url.pathname);
  try{const data=await readFile(file);res.setHeader('content-type',mime[path.extname(file)]||'application/octet-stream');res.end(data);}
  catch{res.setHeader('content-type','text/html');res.end(await readFile(path.join(dist,'index.html')));}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const origin='http://127.0.0.1:'+server.address().port;
const frameOrigin='https://frames.example.test', linkOrigin='https://links.example.test', blockedOrigin='https://untrusted.example.test';
const resources={
  allowedOrigins:[frameOrigin,linkOrigin],
  frames:{
    gis:{label:'GIS 演示',url:frameOrigin+'/gis',menu:true,allowScripts:true,fallbackLinkId:'help'},
    redirect:{label:'重定向反例',url:frameOrigin+'/redirect',menu:true,fallbackLinkId:'help'},
    xfo:{label:'禁止嵌入反例',url:frameOrigin+'/xfo',menu:true,fallbackLinkId:'help'}
  },
  links:{
    help:{label:'帮助外链',url:linkOrigin+'/help',menu:true,open:'new-tab'},
    same:{label:'同页外链',url:linkOrigin+'/same',menu:true,open:'same-tab'}
  }
};
const browser=await launchBrowser();
const errors=[],observed={gis:0,redirect:0,xfo:0,blocked:0,help:0,same:0};
const fullConfig=policy=>({origins:[{tag:'api',baseURL:origin+'/api/'}],requestDemo:false,access:{mode:'demo'},allowedPluginOrigins:[origin],hostCapabilities:[],assetPolicy:{mode:'local'},navigationResources:policy});
async function config(context,policy){
  await context.route('**/config.js',r=>r.fulfill({contentType:'application/javascript',body:'window.__NDS_CFG__='+JSON.stringify(fullConfig(policy))+';'}));
}
const context=await browser.newContext({viewport:{width:1440,height:900}});
try{
  await config(context,resources);
  await context.route(frameOrigin+'/**',async r=>{
    const p=new URL(r.request().url()).pathname.slice(1);observed[p]++;
    assert.equal(r.request().headers().authorization,undefined);
    if(p==='redirect')return r.fulfill({status:302,headers:{location:blockedOrigin+'/blocked'}});
    return r.fulfill({contentType:'text/html',headers:{'cache-control':'no-store',...(p==='xfo'?{'X-Frame-Options':'DENY'}:{})},body:'<h1 data-testid="frame-content">'+p+'</h1>'});
  });
  await context.route(blockedOrigin+'/**',async r=>{observed.blocked++;await r.fulfill({contentType:'text/html',body:'<h1>Untrusted</h1>'});});
  await context.route(linkOrigin+'/**',async r=>{
    const p=new URL(r.request().url()).pathname.slice(1);observed[p]++;
    assert.equal(r.request().headers().authorization,undefined);
    await r.fulfill({contentType:'text/html',body:'<h1 data-testid="external-content">'+p+'</h1>'});
  });
  const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
  await page.goto(origin+'/',{waitUntil:'networkidle'});
  await page.getByTestId('dashboard-base-page').waitFor();
  assert.equal(observed.gis,0,'registry must not initiate frame requests at boot');
  await page.getByTestId('open-settings-btn').click();
  await page.getByTestId('switch-use-tabs').click();await page.keyboard.press('Escape');
  await page.getByTestId('header-search-input').click();
  await page.getByText('外部系统 / GIS 演示',{exact:true}).click();
  await expect(page).toHaveURL(/\/_nds\/embedded\/gis$/);
  await expect(page.getByTestId('embedded-iframe')).toHaveAttribute('sandbox','allow-scripts');
  await expect(page.getByTestId('embedded-iframe')).toHaveAttribute('referrerpolicy','no-referrer');
  await expect(page.frameLocator('[data-testid=embedded-iframe]').getByTestId('frame-content')).toHaveText('gis');
  await expect(page.getByTestId('nav-item-frame:gis')).toHaveClass(/t-is-active/);
  await expect(page.getByTestId('admin-tab-frame:gis')).toBeVisible();
  const countBeforeReload=observed.gis;
  await page.reload({waitUntil:'networkidle'});
  await expect(page.frameLocator('[data-testid=embedded-iframe]').getByTestId('frame-content')).toHaveText('gis');
  assert.ok(observed.gis>countBeforeReload,'reload must actually request registered frame');
  await page.evaluate(()=>{
    window.__ndsTabClickTrace=[];
    for(const event of ['pointerdown','pointerup','click','contextmenu'])document.addEventListener(event,e=>{
      const el=e.target;
      window.__ndsTabClickTrace.push({event,button:e.button,target:el?.tagName,cls:String(el?.className),text:el?.textContent?.slice(0,42),x:e.clientX,y:e.clientY});
    },{capture:true});
  });
  try{
    await page.getByTestId('admin-tab-frame:gis').click({button:'right'});
    await page.getByText('关闭当前',{exact:true}).click();
    await page.getByTestId('dashboard-base-page').waitFor();
  }catch(error){
    console.error('Trusted navigation close evidence',JSON.stringify(await page.evaluate(()=>({
      trace:window.__ndsTabClickTrace,url:location.href,route:document.querySelector('#q-app')?.__vue_app__?.config.globalProperties.$route?.fullPath,
      tabs:window.__NDS_LAYOUT_STORE__?.openTabs,body:document.body.innerText.slice(0,500)
    }))),JSON.stringify(errors));
    throw error;
  }
  assert.equal(await page.getByTestId('embedded-iframe').count(),0);
  assert.equal(await page.getByTestId('admin-tab-frame:gis').count(),0);

  await expandSideGroup(page,'integrations');await page.getByTestId('nav-item-frame:redirect').click();
  await expect(page).toHaveURL(/\/_nds\/embedded\/redirect$/);
  await expect(page.getByTestId('embedded-status')).toContainText('浏览器安全策略阻止');
  assert.equal(observed.blocked,0,'CSP must prevent redirected frame request to unlisted origin');
  await expect(page.getByTestId('embedded-fallback')).toBeVisible();

  await expandSideGroup(page,'integrations');await page.getByTestId('nav-item-frame:xfo').click();
  await expect(page).toHaveURL(/\/_nds\/embedded\/xfo$/);
  await expect.poll(()=>observed.xfo).toBe(1);
  await expect(page.getByTestId('embedded-fallback')).toBeVisible();
  // Browser does not expose reliable generic cross-origin XFO detection; the safe fallback stays available.
  const hostUrl=page.url(),tabsBefore=await page.evaluate(()=>window.__NDS_LAYOUT_STORE__.openTabs.map(t=>t.path));
  const popupPromise=context.waitForEvent('page');
  await page.getByTestId('embedded-fallback').click();
  const popup=await popupPromise;await popup.getByTestId('external-content').waitFor();
  assert.equal(await popup.evaluate(()=>window.opener===null),true);
  assert.equal(await popup.evaluate(()=>document.referrer),'');
  assert.equal(page.url(),hostUrl);
  assert.deepEqual(await page.evaluate(()=>window.__NDS_LAYOUT_STORE__.openTabs.map(t=>t.path)),tabsBefore);
  await popup.close();
  await expandSideGroup(page,'integrations');
  const directPopupPromise=context.waitForEvent('page');
  await page.getByTestId('nav-item-link:help').click();
  const directPopup=await directPopupPromise;await directPopup.getByTestId('external-content').waitFor();
  assert.equal(await directPopup.evaluate(()=>window.opener===null),true);
  assert.equal(page.url(),hostUrl);
  assert.deepEqual(await page.evaluate(()=>window.__NDS_LAYOUT_STORE__.openTabs.map(t=>t.path)),tabsBefore);
  await directPopup.close();
  await page.goto(origin+'/_nds/embedded/unknown',{waitUntil:'networkidle'});
  await page.getByTestId('embedded-unavailable').waitFor();
  assert.equal(await page.getByTestId('embedded-iframe').count(),0);
  assert.equal(await page.evaluate(()=>window.__NDS_LAYOUT_STORE__.openTabs.some(t=>t.path.endsWith('/unknown'))),false);

  await expandSideGroup(page,'integrations');await page.getByTestId('nav-item-link:same').click();
  await page.getByTestId('external-content').waitFor();
  await expect(page).toHaveURL(linkOrigin+'/same');
  assert.equal(await page.evaluate(()=>document.referrer),'');
  const malformed=await browser.newContext();
  try{
    await config(malformed,{...resources,frames:{bad:{label:'Bad',url:'javascript:alert(1)',menu:true}}});
    const p=await malformed.newPage();p.on('pageerror',e=>errors.push(e.message));
    await p.goto(origin+'/',{waitUntil:'networkidle'});await p.getByTestId('dashboard-base-page').waitFor();
    assert.equal(await p.getByTestId('submenu-integrations').count(),0);
    await p.goto(origin+'/_nds/embedded/gis',{waitUntil:'networkidle'});await p.getByTestId('embedded-unavailable').waitFor();
    assert.equal(await p.getByTestId('embedded-iframe').count(),0);
  }finally{await malformed.close();}
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({browser:browser.version(),observed,registeredFrame:true,headerSearch:true,refresh:true,closeDisposesFrame:true,redirectCspBlocked:true,xfoFallbackVisible:true,newTabNoOpener:true,directMenuNewTab:true,noReferrer:true,sameTab:true,unknownRefused:true,invalidPolicyDisabled:true,pageErrors:errors}));
}finally{await context.close();await browser.close();await new Promise(resolve=>server.close(resolve));}
