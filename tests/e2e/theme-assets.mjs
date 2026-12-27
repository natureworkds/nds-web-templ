import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { expect } from '@playwright/test';
import { launchBrowser } from '../browser-launch.mjs';

const root=path.resolve('dist/spa'), require=createRequire(import.meta.url);
const font=await readFile(path.join(path.dirname(require.resolve('katex')),'fonts/KaTeX_SansSerif-Regular.woff2'));
const svg=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#0052D9"/></svg>');
const badSvg=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>throw new Error("unsafe")</script></svg>');
const hash=b=>createHash('sha256').update(b).digest('hex');
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml'};
const server=http.createServer(async(req,res)=>{
  const u=new URL(req.url,'http://127.0.0.1');
  const file=path.join(root,u.pathname==='/'?'index.html':u.pathname);
  try{const bytes=await readFile(file);res.setHeader('content-type',mime[path.extname(file)]||'application/octet-stream');res.end(bytes);}
  catch{res.setHeader('content-type','text/html');res.end(await readFile(path.join(root,'index.html')));}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const origin='http://127.0.0.1:'+server.address().port;
const host='https://assets.example.test';
const browser=await launchBrowser();
const errors=[],requests=[],failures=[];
const entry=(file,extra={})=>({kind:'image',mime:'image/svg+xml',path:file+'.svg',...extra});
const policy=(resources,timeoutMs=1000)=>({mode:'hybrid',version:'v1',baseURL:host+'/theme/',allowedOrigins:[host],timeoutMs,resources});
async function pageFor(config){
  const context=await browser.newContext({viewport:{width:1440,height:900}});
  const page=await context.newPage();
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.text().startsWith('Theme asset fallback'))failures.push(m.text());});
  await page.addInitScript(()=>{
    const create=URL.createObjectURL,revoke=URL.revokeObjectURL;
    window.__assetTrace={created:[],revoked:[]};
    URL.createObjectURL=function(blob){const url=create.call(this,blob);window.__assetTrace.created.push(url);return url;};
    URL.revokeObjectURL=function(url){window.__assetTrace.revoked.push(url);return revoke.call(this,url);};
  });
  if(config!==undefined)await page.route('**/config.js',r=>r.fulfill({contentType:'application/javascript',body:'window.__NDS_CFG__='+JSON.stringify({
    origins:[{tag:'api',baseURL:origin+'/api/'}],requestDemo:false,allowedPluginOrigins:[origin],hostCapabilities:[],assetPolicy:config
  })+';'}));
  return {context,page};
}
const img=(page,key)=>page.getByTestId('studio-tab-'+key).locator('img');
const mask=(page,key)=>page.getByTestId(key).locator('.dock-icon');
const src=target=>target.getAttribute('src');
const getMask=target=>target.evaluate(el=>el.style.getPropertyValue('--nds-dock-icon-mask'));
async function open(page){
  await page.goto(origin+'/',{waitUntil:'networkidle'});
  await page.getByTestId('dashboard-base-page').waitFor();
  await page.getByTestId('theme-studio-open').click();
  await page.getByTestId('theme-studio').waitFor();
}
try{
  const base=await pageFor(undefined);
  const defaultRemote=[];
  base.page.on('request',r=>{if(/^https?:/.test(r.url())&&new URL(r.url()).origin!==origin)defaultRemote.push(r.url());});
  await open(base.page);
  const local={};
  for(const k of ['color','font','radius','shadow','size'])local[k]=await src(img(base.page,k));
  const localMask={};
  for(const k of ['studio-preset-open','theme-studio-open','theme-file-open'])localMask[k]=await getMask(mask(base.page,k));
  assert.ok(Object.values(local).every(Boolean));
  assert.deepEqual(defaultRemote,[]);
  assert.equal(await base.page.evaluate(()=>window.__assetTrace.created.length),0);
  await base.context.close();

  const config=policy({
    'studio.color':entry('color',{sha256:hash(svg)}),
    'studio.font':entry('font'),
    'studio.radius':entry('radius'),
    'studio.shadow':entry('shadow'),
    'studio.size':entry('size'),
    'studio.dock-palette':entry('palette'),
    'studio.dock-adjust':entry('adjust'),
    'studio.dock-setting':entry('setting',{maxBytes:8}),
    'studio.dock-download':entry('download',{sha256:'0'.repeat(64)}),
    'studio.dock-recover':entry('recover'),
    'font.brand':{kind:'font',mime:'font/woff2',path:'brand.woff2',sha256:hash(font)}
  });
  const remote=await pageFor(config);
  await remote.context.addCookies([{name:'synthetic_asset_cookie',value:'not-secret',domain:'assets.example.test',path:'/',sameSite:'None',secure:true}]);
  let forbidden=0;
  await remote.page.route('https://forbidden.example.test/**',async r=>{forbidden++;await r.abort();});
  await remote.page.route(host+'/**',async r=>{
    const file=new URL(r.request().url()).pathname.split('/').at(-1);
    const headers=await r.request().allHeaders();
    requests.push({file,cookie:!!headers.cookie,auth:!!headers.authorization});
    const cors={'access-control-allow-origin':origin};
    try{
      if(file==='brand.woff2')return await r.fulfill({contentType:'font/woff2',headers:cors,body:font});
      if(file==='font.svg')return await r.fulfill({status:404,headers:cors,body:'missing'});
      if(file==='radius.svg')return await r.fulfill({contentType:'image/svg+xml',headers:cors,body:badSvg});
      if(file==='shadow.svg')return await r.fulfill({contentType:'text/html',headers:cors,body:svg});
      if(file==='size.svg'){await new Promise(resolve=>setTimeout(resolve,2300));return await r.fulfill({contentType:'image/svg+xml',headers:cors,body:svg});}
      if(file==='adjust.svg')return await r.fulfill({status:302,headers:{...cors,location:'https://forbidden.example.test/not-allowed.svg'},body:''});
      if(file==='recover.svg')return await r.fulfill({contentType:'image/svg+xml',headers:{'access-control-allow-origin':'https://not-the-host.example.test'},body:svg});
      return await r.fulfill({contentType:'image/svg+xml',headers:cors,body:svg});
    }catch{/* aborted timeout or scope transition */}
  });
  await open(remote.page);
  await expect.poll(()=>src(img(remote.page,'color'))).toMatch(/^blob:/);
  await expect.poll(()=>getMask(mask(remote.page,'studio-preset-open'))).toContain('blob:');
  await remote.page.waitForFunction(()=>[...document.fonts].some(face=>face.family==='NDSRemoteBrand'&&face.status==='loaded'));
  assert.ok((await remote.page.getByTestId('admin-shell').evaluate(el=>getComputedStyle(el).fontFamily)).includes('NDSRemoteBrand'));
  await expect.poll(()=>failures.filter(f=>/studio\.(font|radius|shadow|size|dock-adjust|dock-setting|dock-download|dock-recover)\b/.test(f)).length).toBe(8);
  for(const k of ['font','radius','shadow','size']) assert.equal(await src(img(remote.page,k)),local[k]);
  assert.equal(await getMask(mask(remote.page,'theme-studio-open')),localMask['theme-studio-open']);
  assert.equal(await getMask(mask(remote.page,'theme-file-open')),localMask['theme-file-open']);
  assert.equal(forbidden,0);
  assert.ok(requests.length>=11);
  assert.ok(requests.every(r=>!r.cookie&&!r.auth));
  // Rejected image decodes can create a provisional URL; it must be revoked immediately.
  // Count usable resources, not transient URLs that were already released.
  const loaded=await remote.page.evaluate(()=>window.__assetTrace.created.filter(url=>!window.__assetTrace.revoked.includes(url)).length);
  assert.equal(loaded,2);
  assert.ok(failures.some(f=>f.includes('studio.dock-setting size-limit')));
  assert.ok(failures.some(f=>f.includes('studio.dock-download integrity')));
  await remote.page.getByTestId('studio-cancel').click();
  await remote.page.getByTestId('theme-studio').waitFor({state:'detached'});
  const count=requests.length;
  await remote.page.getByTestId('goto-screen-btn').click();
  await remote.page.getByTestId('screen-shell').waitFor();
  await expect.poll(()=>remote.page.evaluate(()=>window.__assetTrace.created.filter(url=>!window.__assetTrace.revoked.includes(url)).length)).toBe(0);
  assert.equal(await remote.page.evaluate(()=>[...document.fonts].some(f=>f.family==='NDSRemoteBrand')),false);
  assert.equal(requests.length,count);
  await remote.context.close();

  const cancelled=await pageFor(policy({'studio.color':entry('slow')},4000));
  let slow=0;
  await cancelled.page.route(host+'/**',async r=>{
    slow++;await new Promise(resolve=>setTimeout(resolve,1200));
    try{await r.fulfill({contentType:'image/svg+xml',headers:{'access-control-allow-origin':origin},body:svg});}catch{}
  });
  await open(cancelled.page);
  await expect.poll(()=>slow).toBe(1);
  await cancelled.page.evaluate(()=>window.__NDS_AUTH_STORE__.setSession('operator-bob',[]));
  await cancelled.page.getByTestId('theme-studio').waitFor({state:'detached'});
  await new Promise(resolve=>setTimeout(resolve,1500));
  const scopeTrace=await cancelled.page.evaluate(()=>({created:window.__assetTrace.created.length,revoked:window.__assetTrace.revoked.length}));
  console.log('Scope cancellation evidence',JSON.stringify({requests:slow,...scopeTrace}));
  assert.equal(slow,1,'closing editor must not start a request in the new scope');
  assert.equal(scopeTrace.created,0);
  await cancelled.context.close();

  const failedFont=await pageFor(policy({'font.brand':{kind:'font',mime:'font/woff2',path:'bad-font.woff2',sha256:'0'.repeat(64)}}));
  await failedFont.page.route(host+'/**',r=>r.fulfill({contentType:'font/woff2',headers:{'access-control-allow-origin':origin},body:font}));
  await open(failedFont.page);
  await expect.poll(()=>failures.some(f=>f.includes('font.brand integrity'))).toBe(true);
  assert.equal(await failedFont.page.evaluate(()=>[...document.fonts].some(f=>f.family==='NDSRemoteBrand')),false);
  assert.ok(!(await failedFont.page.getByTestId('admin-shell').evaluate(el=>getComputedStyle(el).fontFamily)).includes('NDSRemoteBrand'));
  await failedFont.context.close();

  // Malformed optional asset policy is rejected without making remote resources a hard startup dependency.
  const invalid=await pageFor({...policy({}),baseURL:'https://user:secret@assets.example.test/'});
  await open(invalid.page);
  assert.equal(await src(img(invalid.page,'color')),local.color);
  await invalid.context.close();
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({browser:browser.version(),defaultRemoteRequests:0,remoteRequests:requests.length,credentialFree:true,redirectBlocked:true,verifiedImages:loaded,remoteFontLoadedAndRemoved:true,fontFallback:true,failures:fallbackReasons(failures),scopeCancelled:true,invalidPolicyLocalFallback:true,pageErrors:errors},null,2));
}catch(error){console.error('Asset diagnostic evidence',JSON.stringify({requests,failures,errors}));throw error;}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
function fallbackReasons(messages){return messages.map(s=>s.replace(/^Theme asset fallback /,''));}
