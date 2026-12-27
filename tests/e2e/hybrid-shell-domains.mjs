import assert from 'node:assert/strict';
import http from 'node:http';
import path from 'node:path';
import { readFile } from 'node:fs/promises';
import { expect } from '@playwright/test';
import { launchBrowser } from '../browser-launch.mjs';

const root=path.resolve('dist/spa');
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml'};
const server=http.createServer(async(req,res)=>{
  const u=new URL(req.url,'http://127.0.0.1');const file=path.join(root,u.pathname==='/'?'index.html':u.pathname);
  try{res.setHeader('content-type',mime[path.extname(file)]||'application/octet-stream');res.end(await readFile(file));}
  catch{res.setHeader('content-type','text/html');res.end(await readFile(path.join(root,'index.html')));}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const origin='http://127.0.0.1:'+server.address().port,browser=await launchBrowser(),errors=[];
try{
  const page=await browser.newPage({viewport:{width:1440,height:810},colorScheme:'dark'});
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(origin+'/',{waitUntil:'networkidle'});await page.getByTestId('dashboard-base-page').waitFor();
  // Temporary plugin fixture uses the public app context's live Vue Router, not a mocked navigation.
  await page.evaluate(async()=>{
    const host=window.__NDS_PLUGIN_HOST__;
    await host.installPlugin({id:'test-shell-domains',version:'1.0.0',install(ctx){
      window.__TEST_SHELL_NAV__=path=>ctx.app.config.globalProperties.$router.push(path);
      ctx.onDispose(()=>delete window.__TEST_SHELL_NAV__);
    },routes:[
      {path:'/test-local-portal',name:'test-local-portal',meta:{shell:'blank',shellId:'portal',hidden:true},component:{render:()=> 'local portal plugin fixture'}},
      {path:'/test-unknown-shell',name:'test-unknown-shell',meta:{shell:'blank',shellId:'unknown-implementation',hidden:true},component:{render:()=> 'forbidden unknown shell content'}}
    ]});
  });
  const go=path=>page.evaluate(path=>window.__TEST_SHELL_NAV__(path),path);
  const snapshot=()=>page.evaluate(()=>{
    const d=document.documentElement,s=window.__NDS_LAYOUT_STORE__;
    return {shell:d.getAttribute('data-active-shell'),mode:d.getAttribute('theme-mode'),side:d.getAttribute('side-mode'),brand:d.getAttribute('theme-color'),
      css:document.querySelector('#nds-theme-stylesheet')?.textContent.length,styles:document.querySelectorAll('#nds-theme-stylesheet').length,
      mediaListeners:window.__NDS_THEME_METRICS__?.autoMediaListeners,savedMode:s.mode,savedBrand:s.brandTheme,draft:s.adminTheme.draft!=null};
  });
  await page.evaluate(async()=>{const s=window.__NDS_LAYOUT_STORE__;await s.setThemeMode('auto');await s.setBrandTheme('#E34D59',true);});
  const admin=await snapshot();assert.equal(admin.mode,'dark');assert.equal(admin.brand,'#E34D59');assert.ok(admin.css>0);assert.equal(admin.mediaListeners,1);
  await page.evaluate(()=>{const s=window.__NDS_LAYOUT_STORE__;s.adminTheme.begin();s.adminTheme.change({brandInput:'#0894FA',brandRegenerated:true});});
  assert.equal((await snapshot()).draft,true);
  await go('/screen/command');await page.getByTestId('screen-shell').waitFor();
  const screen=await snapshot();assert.deepEqual(screen,{shell:'screen',mode:'dark',side:'dark',brand:'#38BDF8',css:0,styles:1,mediaListeners:0,savedMode:'auto',savedBrand:'#E34D59',draft:false});
  await page.getByTestId('screen-layer-select').click();
  const option=page.getByText('卫星影像',{exact:true});
  await option.click();
  await expect(page.getByText('当前底图图层：satellite',{exact:true})).toBeVisible();
  await page.getByTestId('screen-open-dialog').click();await page.getByTestId('screen-dialog').waitFor();
  assert.equal(await page.getByTestId('screen-dialog').evaluate(el=>!!el.closest('[data-screen-popup-root="true"]')),true);
  await page.keyboard.press('Escape');
  await page.getByTestId('screen-open-ai').click();await page.getByTestId('copilot-drawer').waitFor();
  assert.equal(await page.getByTestId('copilot-drawer').evaluate(el=>!!el.closest('[data-screen-popup-root="true"]')),true);
  await page.keyboard.press('Escape');
  await page.getByTestId('screen-mode-toggle').click(); // real pointer action: closed drawer must not intercept
  await page.getByTestId('screen-open-ai').click();await page.getByTestId('copilot-drawer').waitFor();
  await go('/missing-hybrid-domain');await page.getByTestId('not-found-page').waitFor();
  await expect(page.getByTestId('copilot-drawer')).not.toBeVisible();
  assert.equal(await page.locator('[data-screen-popup-root]').count(),0);
  const blank=await snapshot();
  assert.deepEqual(blank,{shell:'blank',mode:'light',side:'light',brand:'#0052D9',css:0,styles:1,mediaListeners:0,savedMode:'auto',savedBrand:'#E34D59',draft:false});
  await go('/_nds/custom/portal');await page.getByTestId('custom-portal-page').waitFor();
  await expect(page.getByTestId('custom-shell')).toBeVisible();
  assert.equal(await page.getByTestId('custom-shell').evaluate(el=>getComputedStyle(el).getPropertyValue('--nds-portal-accent').trim()),'#0f766e');
  assert.equal(await page.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--nds-portal-accent').trim()),'');
  assert.deepEqual(await snapshot(),blank);
  await go('/test-unknown-shell');await page.getByTestId('unsupported-shell-page').waitFor();
  assert.equal(await page.getByText('forbidden unknown shell content',{exact:true}).count(),0);
  assert.equal(await page.getByTestId('custom-shell').count(),0);
  assert.deepEqual(await snapshot(),blank);
  await go('/test-local-portal');await page.getByText('local portal plugin fixture',{exact:true}).waitFor();
  await expect(page.getByTestId('custom-shell')).toBeVisible();
  const unloaded=await page.evaluate(()=>window.__NDS_PLUGIN_HOST__.unloadPlugin('test-shell-domains'));
  assert.equal(unloaded.unloaded,true);
  await page.getByTestId('dashboard-base-page').waitFor();
  const restored=await snapshot();
  assert.deepEqual(restored,admin);
  assert.equal(await page.getByTestId('custom-shell').count(),0);
  assert.equal(await page.evaluate(()=>window.__TEST_SHELL_NAV__===undefined),true);
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({browser:browser.version(),admin,screen,blank,restored,screenPopupScoped:true,interactiveSelect:true,closedDrawerPointerReleased:true,customLocalTokens:true,unknownShellDenied:true,dynamicPluginUnload:true,pageErrors:errors},null,2));
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
