import assert from 'node:assert/strict';
import { expect } from '@playwright/test';
import { serveProductDist } from './product-dist-server.mjs';
import { launchBrowser } from '../browser-launch.mjs';

const basePath=process.env.NDS_ACCESS_BASE_PATH||'/';
const {server,origin,appURL}=await serveProductDist(process.env.NDS_ACCESS_DIST||'dist/spa',basePath);
const browser=await launchBrowser(),context=await browser.newContext({viewport:{width:1440,height:900}});
const errors=[],requests=[],results=[];
let granted=true, malformed=false, calls=0;
await context.addInitScript(()=>{
  if(window.top===window)sessionStorage.setItem('nds-access-token','screen-synthetic');
});
await context.route('**/config.js',r=>r.fulfill({contentType:'application/javascript',body:'window.__NDS_CFG__='+JSON.stringify({
  origins:[{tag:'api',baseURL:origin+'/api/',authDomain:'host-sso'}],
  access:{mode:'managed',origin:'api',snapshotPath:'/access/snapshot',logoutPath:'/access/logout'},
  assetPolicy:{mode:'local'},allowedPluginOrigins:[origin],hostCapabilities:[],navigationResources:{allowedOrigins:[],frames:{},links:{}}
})}));
await context.route(origin+'/api/access/snapshot',async r=>{
  calls++;
  assert.equal(r.request().headers().authorization,'Bearer screen-synthetic');
  await r.fulfill({contentType:'application/json',body:JSON.stringify({
    userId:'screen-user',tenantId:'screen-tenant',revision:String(calls),permissions:[],menus:[],
    routeGrants:malformed?[{kind:'page',pageKey:'unknown'}]:granted?[{kind:'page',pageKey:'screen-command'}]:[]
  })});
});
const page=await context.newPage();
page.on('pageerror',err=>errors.push(err.message));page.on('request',req=>requests.push(req.url()));
const go=path=>page.goto(appURL+path.replace(/^\/+/,''),{waitUntil:'networkidle'});
try{
  await go('/screen/command');await page.getByTestId('screen-shell').waitFor();
  assert.equal(await page.evaluate(()=>document.documentElement.getAttribute('theme-mode')),'dark');
  assert.equal(await page.evaluate(()=>typeof window.__NDS_LAYOUT_STORE__),'undefined');
  assert.equal(await page.evaluate(()=>typeof window.__NDS_AUTH_STORE__),'undefined');
  await go('/dashboard/base');await page.getByTestId('screen-shell').waitFor();
  assert.match(page.url(),/\/screen\/command$/);
  results.push('explicit screen grant and product redirect; no Admin store');
  granted=false;
  await go('/screen/command');await page.getByTestId('access-denied-page').waitFor();
  assert.equal(await page.getByTestId('screen-shell').count(),0);
  await go('/dashboard/base');await page.getByTestId('access-denied-page').waitFor();
  results.push('direct and redirected screen routes fail closed after revoke');
  malformed=true;await go('/screen/command');await page.getByTestId('access-denied-page').waitFor();
  await expect(page.getByTestId('access-status')).toContainText('无效数据');
  malformed=false;granted=true;
  await page.getByTestId('access-refresh').click();await page.getByTestId('screen-shell').waitFor();
  results.push('malformed permissions denied; valid refresh recovers screen');
  assert.equal(requests.some(u=>/ThemeStudio|ThemeDock|ThemeFilePanel|admin-theme-files|\/admin\.css/i.test(u)),false);
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({browser:browser.version(),basePath,calls,results,adminThemeRequests:0,pageErrors:errors},null,2));
}finally{
  await context.close();await browser.close();await new Promise(resolve=>server.close(resolve));
}
