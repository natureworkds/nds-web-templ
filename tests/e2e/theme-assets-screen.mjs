import assert from 'node:assert/strict';
import { serveProductDist } from './product-dist-server.mjs';
import path from 'node:path';
import { readFile } from 'node:fs/promises';
import { launchBrowser } from '../browser-launch.mjs';

const root=path.resolve(process.env.NDS_SCREEN_DIST||'dist/spa');
const {server,origin:url,appURL}=await serveProductDist(root,process.env.NDS_ASSET_BASE_PATH||'/');
const browser=await launchBrowser();
try{
  const page=await browser.newPage(), errors=[];
  let remote=0, frames=0;
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('https://assets.example.test/**',async r=>{remote++;await r.abort();});
  await page.route('https://frames.example.test/**',async r=>{frames++;await r.abort();});
  await page.route('**/config.js',r=>r.fulfill({contentType:'application/javascript',body:'window.__NDS_CFG__='+JSON.stringify({
    origins:[{tag:'api',baseURL:url+'/api/'}],requestDemo:false,access:{mode:'demo'},
    allowedPluginOrigins:[url],hostCapabilities:[],
    assetPolicy:{mode:'remote',version:'v1',baseURL:'https://assets.example.test/theme/',allowedOrigins:['https://assets.example.test'],resources:{
      'studio.color':{kind:'image',path:'color.svg',mime:'image/svg+xml'},
      'logo.light':{kind:'image',path:'logo-light.svg',mime:'image/svg+xml',sha256:'0'.repeat(64)},
      'logo.dark':{kind:'image',path:'logo-dark.svg',mime:'image/svg+xml',sha256:'0'.repeat(64)},
      'logo.compact':{kind:'image',path:'logo-compact.svg',mime:'image/svg+xml',sha256:'0'.repeat(64)},
      'menu.dashboard':{kind:'image',path:'dashboard.svg',mime:'image/svg+xml'},
      'font.brand':{kind:'font',path:'brand.woff2',mime:'font/woff2',sha256:'0'.repeat(64)}
    }},
    navigationResources:{allowedOrigins:['https://frames.example.test'],frames:{gis:{label:'GIS',url:'https://frames.example.test/view',menu:true}}}
  })+';'}));
  await page.goto(appURL+'',{waitUntil:'networkidle'});
  await page.getByTestId('screen-shell').waitFor();
  assert.equal(remote,0);
  assert.equal(await page.evaluate(()=>document.documentElement.getAttribute('theme-mode')),'dark');
  await page.goto(appURL+'_nds/embedded/gis',{waitUntil:'networkidle'});
  await page.getByTestId('screen-shell').waitFor();
  assert.match(page.url(),/\/screen\/command$/);
  assert.equal(await page.getByTestId('embedded-iframe').count(),0);
  assert.equal(await page.locator('#nds-navigation-frame-policy').count(),0);
  await page.goto(appURL+'missing-resource-route',{waitUntil:'networkidle'});
  await page.getByTestId('not-found-page').waitFor();
  assert.equal(await page.evaluate(()=>document.documentElement.getAttribute('theme-mode')),'light');
  await page.getByRole('button',{name:'返回首页'}).click();
  await page.getByTestId('screen-shell').waitFor();
  assert.equal(remote,0);assert.equal(frames,0);
  assert.equal(await page.evaluate(()=>[...document.fonts].some(f=>f.family==='NDSRemoteBrand')),false);
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({browser:browser.version(),base:process.env.NDS_ASSET_BASE_PATH||'/',remotePolicyEnabled:true,screenAndBlankRemoteRequests:0,configuredFrameRequests:0,adminFontAbsent:true,pageErrors:errors}));
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
