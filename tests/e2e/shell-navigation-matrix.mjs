import assert from 'node:assert/strict';
import http from 'node:http';
import path from 'node:path';
import { readFile } from 'node:fs/promises';
import { expect } from '@playwright/test';
import { launchBrowser } from '../browser-launch.mjs';
import { expandSideGroup } from '../admin-navigation.mjs';

const layouts = [
  ['side','side',false], ['top','full',false], ['mix','split',false],
  ['dual-column','rail',true], ['mix-vertical','split',false], ['mix-horizontal','full',true]
];
const presets = [['tdesign-default','#0052D9'],['tencent-cloud','#006EFF']];
const frameOrigin='https://frames.example.test', linkOrigin='https://links.example.test';
const resources={
  allowedOrigins:[frameOrigin,linkOrigin],
  frames:{gis:{label:'GIS 演示',url:frameOrigin+'/gis',menu:true,allowScripts:true,fallbackLinkId:'help'}},
  links:{help:{label:'帮助外链',url:linkOrigin+'/help',menu:true,open:'new-tab'}}
};
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.json':'application/json'};
async function serve(dist) {
  const server=http.createServer(async(req,res)=>{
    const url=new URL(req.url,'http://127.0.0.1');
    const file=path.join(dist,url.pathname==='/'?'index.html':url.pathname);
    try{const data=await readFile(file);res.setHeader('content-type',mime[path.extname(file)]||'application/octet-stream');res.end(data);}
    catch{res.setHeader('content-type','text/html');res.end(await readFile(path.join(dist,'index.html')));}
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  return {origin:'http://127.0.0.1:'+server.address().port,close:()=>new Promise(resolve=>server.close(resolve))};
}
async function openGroup(page,kind) {
  if(kind==='full') await page.getByTestId('top-submenu-integrations').hover();
  else if(kind==='split') await page.getByTestId('top-nav-item-integrations').click();
  else if(kind==='rail') await page.getByTestId('rail-item-integrations').click();
  else await expandSideGroup(page,'integrations');
}
const leaf=(page,kind,key)=>page.getByTestId((kind==='full'?'top-':'')+'nav-item-'+key);
const tabs=page=>page.evaluate(()=>window.__NDS_LAYOUT_STORE__.openTabs.map(t=>t.path));
async function checkFrame(page,kind,rail,mode,brand,layout,header,preset) {
  await expect(page).toHaveURL(/\/_nds\/embedded\/gis$/);
  await expect(page.getByTestId('admin-shell')).toHaveAttribute('data-layout-mode',layout);
  await expect(page.getByTestId('embedded-iframe')).toHaveAttribute('sandbox','allow-scripts');
  await expect(page.getByTestId('embedded-iframe')).toHaveAttribute('referrerpolicy','no-referrer');
  await expect(page.frameLocator('[data-testid=embedded-iframe]').getByTestId('frame-content')).toHaveText('gis');
  await expect(page.getByTestId('admin-tab-frame:gis')).toBeVisible();
  await expect(page.getByTestId('admin-breadcrumb')).toContainText('GIS 演示');
  if(kind==='full')await openGroup(page,kind);
  await expect(leaf(page,kind,'frame:gis')).toHaveClass(/t-is-active/);
  if(kind==='split')await expect(page.getByTestId('top-nav-item-integrations')).toHaveClass(/t-is-active/);
  if(rail)await expect(page.getByTestId('rail-item-integrations')).toHaveAttribute('aria-current','true');
  assert.deepEqual(await page.evaluate(()=>({
    mode:document.documentElement.getAttribute('theme-mode'),brand:document.documentElement.getAttribute('theme-color'),preset:window.__NDS_LAYOUT_STORE__.adminTheme.effective.presetId,
    header:!!document.querySelector('[data-testid=admin-header-full], [data-testid=admin-header-content]'),owner:document.querySelectorAll('#nds-theme-stylesheet').length
  })),{mode,brand,preset,header,owner:1});
}
async function runCase(browser,origin,product,layout,kind,rail,preset,brand,mode,header) {
  const label={product,layout,preset,mode,header};
  const context=await browser.newContext({viewport:{width:1440,height:900}});
  const errors=[],observed={frame:0,link:0};
  let page;
  try {
    await context.route('**/config.js',r=>r.fulfill({contentType:'application/javascript',body:'window.__NDS_CFG__='+JSON.stringify({
      origins:[{tag:'api',baseURL:origin+'/api/'}],requestDemo:false,access:{mode:'demo'},allowedPluginOrigins:[origin],hostCapabilities:[],
      assetPolicy:{mode:'local'},navigationResources:resources
    })+';'}));
    await context.route(frameOrigin+'/**',async r=>{
      observed.frame++;assert.equal(r.request().headers().authorization,undefined);
      await r.fulfill({contentType:'text/html',headers:{'cache-control':'no-store'},body:'<h1 data-testid="frame-content">gis</h1>'});
    });
    await context.route(linkOrigin+'/**',async r=>{
      observed.link++;assert.equal(r.request().headers().authorization,undefined);
      await r.fulfill({contentType:'text/html',body:'<h1 data-testid="external-content">help</h1>'});
    });
    page=await context.newPage();
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(origin+'/',{waitUntil:'networkidle'});
    await page.getByTestId('dashboard-base-page').waitFor();
    assert.equal(observed.frame,0);
    assert.equal(await page.evaluate(async ({layout,preset,brand,mode,header})=>{
      const s=window.__NDS_LAYOUT_STORE__;
      s.adminTheme.begin();if(!s.adminTheme.change({presetId:preset,brandInput:brand,brandRegenerated:false,overrides:{}}))return false;
      await s.saveAdminTheme();
      return s.applyStyleConfig({layout,mode,sideMode:mode,showHeader:header,splitMenu:true,isUseTabsRouter:true,showBreadcrumb:true,isSidebarCompact:false},{immediate:true});
    },{...label,brand}),true);
    await expect(page.getByTestId('admin-shell')).toHaveAttribute('data-layout-mode',layout);
    await openGroup(page,kind);
    await leaf(page,kind,'frame:gis').click();
    await checkFrame(page,kind,rail,mode,brand,layout,header,preset);
    const prior=observed.frame;
    await page.reload({waitUntil:'networkidle'});
    await checkFrame(page,kind,rail,mode,brand,layout,header,preset);
    assert.ok(observed.frame>prior,'reload must fetch the frame again');
    // External menu action must not mutate the active frame/route or tab list.
    const original=page.url(),before=await tabs(page),frameRequests=observed.frame;
    if(kind==='full')await openGroup(page,kind);
    const popupPromise=context.waitForEvent('page');
    await leaf(page,kind,'link:help').click();
    const popup=await popupPromise;
    await popup.getByTestId('external-content').waitFor();
    assert.equal(await popup.evaluate(()=>window.opener===null),true);
    assert.equal(await popup.evaluate(()=>document.referrer),'');
    assert.equal(page.url(),original);assert.deepEqual(await tabs(page),before);
    assert.equal(observed.frame,frameRequests);assert.equal(observed.link,1);
    await popup.close();
    await page.getByTestId('admin-tab-frame:gis').click({button:'right'});
    if(layout==='mix-horizontal'&&preset==='tencent-cloud'&&header){
      // Reproduce the real overlap: while the tab's context menu is open,
      // passing over the neighboring top navigation opens its hover menu.
      await page.getByTestId('top-submenu-workspace').hover();
      await expect(page.getByTestId('top-nav-item-workspace-workbench')).toBeVisible();
      const action=page.getByText('关闭当前',{exact:true});
      await expect(action).toBeVisible();
      await expect.poll(()=>action.evaluate(el=>{
        const r=el.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
        return hit===el||el.contains(hit);
      })).toBe(true);
    }
    await page.getByText('关闭当前',{exact:true}).click();
    await page.getByTestId('dashboard-base-page').waitFor();
    assert.equal(await page.getByTestId('embedded-iframe').count(),0);
    assert.equal(await page.getByTestId('admin-tab-frame:gis').count(),0);
    assert.deepEqual(errors,[]);
    return {...label,requests:observed,frameActive:true,refresh:true,externalIsolated:true,closeDisposes:true,pageErrors:errors};
  }catch(e){
    console.error('Navigation matrix failed:',JSON.stringify({...label,observed,errors}));
    if(page){
      const details=await page.evaluate(()=>{
        const info=el=>{if(!el)return null;const r=el.getBoundingClientRect(),s=getComputedStyle(el);return {tag:el.tagName,cls:String(el.className),text:el.textContent?.slice(0,80),rect:[r.x,r.y,r.width,r.height],visibility:s.visibility,display:s.display,position:s.position,zIndex:s.zIndex,pointer:s.pointerEvents};};
        const item=[...document.querySelectorAll('.t-dropdown__item-text')].find(el=>el.textContent==='关闭当前');
        const r=item?.getBoundingClientRect();const hit=r?document.elementsFromPoint(r.x+r.width/2,r.y+r.height/2).slice(0,8).map(info):[];
        const ancestors=[];for(let el=item;el;el=el.parentElement)ancestors.push(info(el));
        return {hit,ancestors,popups:[...document.querySelectorAll('.t-popup')].map(info)};
      });
      console.error('Navigation matrix hit evidence',JSON.stringify(details));
      if(process.env.NDS_MATRIX_SCREENSHOT)await page.screenshot({path:process.env.NDS_MATRIX_SCREENSHOT});
    }
    throw e;
  }
  finally{await context.close();}
}
const products=[['hybrid',process.env.NDS_HYBRID_DIST||'dist/spa']];
if(process.env.NDS_ADMIN_DIST)products.push(['admin',process.env.NDS_ADMIN_DIST]);
const browser=await launchBrowser(),results=[];
const filter=process.env.NDS_MATRIX_CASE;
const selected=(product,layout,preset,mode,header)=>!filter||[product,layout,preset,mode,String(header)].join(':')===filter;
try {
  for(const [product,dist] of products){
    const server=await serve(path.resolve(dist));
    try{
      for(const [layout,kind,rail] of layouts){
        for(const [preset,brand] of presets)for(const mode of ['light','dark']){
          if(!selected(product,layout,preset,mode,true))continue;
          const result=await runCase(browser,server.origin,product,layout,kind,rail,preset,brand,mode,true);
          results.push(result);console.log('Navigation matrix passed',JSON.stringify(result));
        }
        if(!selected(product,layout,presets[0][0],'light',false))continue;
        const result=await runCase(browser,server.origin,product,layout,rail?'rail':'side',rail,presets[0][0],presets[0][1],'light',false);
        results.push(result);console.log('Navigation matrix passed',JSON.stringify(result));
      }
    }finally{await server.close();}
  }
  assert.ok(results.length>0,'No matching matrix case');
  console.log(JSON.stringify({browser:browser.version(),count:results.length,products:products.map(([p])=>p),results},null,2));
}finally{await browser.close();}
