import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { mkdtemp, mkdir, readFile, writeFile, readdir, realpath, rm } from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import os from 'node:os';
import { expect } from '@playwright/test';
import { launchBrowser } from './browser-launch.mjs';
import { copyCandidateArchive } from './e2e/candidate-archive.mjs';

const pnpm=process.env.npm_execpath,candidate=process.env.NDS_PACKAGE_CANDIDATE;
assert.ok(pnpm&&candidate,'Run via pnpm with a verified candidate catalog');
const work=await mkdtemp(path.join(os.tmpdir(),'nds-resource-consumer-'));
const app=path.join(work,'ordinary app');await mkdir(app);
const vendor=path.join(app,'vendor');await mkdir(vendor);
const selected=['@nds/theme-core','@nds/theme-runtime'];
const manifest=JSON.parse(await readFile(path.join(candidate,'compatibility.json'),'utf8'));
const specs={};
for(const name of selected){assert.ok(copyCandidateArchive(name,vendor));specs[name]='file:vendor/'+manifest.packages.find(p=>p.name===name).archive;}
const hash=b=>createHash('sha256').update(b).digest('hex');
const require=createRequire(import.meta.url),font=await readFile(path.join(path.dirname(require.resolve('katex')),'fonts/KaTeX_SansSerif-Regular.woff2'));
const svg=color=>Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24"><rect width="24" height="24" fill="'+color+'"/></svg>');
const local=svg('#999999'),red=svg('#ee1c25'),blue=svg('#0052d9'),unsafe=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
let browser,server,success=false;
function run(args){const r=spawnSync(process.execPath,[pnpm,...args],{cwd:app,encoding:'utf8'});if(r.status!==0)throw Error([args.join(' '),r.stdout,r.stderr].join('\n'));return r.stdout;}
try{
 await writeFile(path.join(app,'package.json'),JSON.stringify({name:'ordinary-theme-resource-consumer',private:true,type:'module',dependencies:{...specs,vue:'3.5.34',zod:'3.24.4'},devDependencies:{vite:'8.3.4',typescript:'6.0.3'},pnpm:{overrides:specs}}));
 await writeFile(path.join(app,'.npmrc'),'node-linker=isolated\nhoist=false\nshamefully-hoist=false\nauto-install-peers=false\n');
 await writeFile(path.join(app,'tsconfig.json'),JSON.stringify({compilerOptions:{target:'ES2022',module:'ESNext',moduleResolution:'Bundler',strict:true,skipLibCheck:false,noEmit:true,lib:['DOM','ES2022'],types:[]},include:['src/*.ts']}));
 await mkdir(path.join(app,'src'));await mkdir(path.join(app,'public'));
 await writeFile(path.join(app,'public','local.svg'),local);
 await writeFile(path.join(app,'index.html'),'<!doctype html><div id="app"></div><script type="module" src="/src/main.ts"></script>');
 await writeFile(path.join(app,'src','main.ts'),`import { createApp, defineComponent, h, ref, type App } from 'vue';
import { parseAssetPolicy, type AssetPolicy } from '@nds/theme-runtime/assets';
import { provideThemeAssetScope, useThemeAssetUrl } from '@nds/theme-runtime/assets-vue';
const trace={created:[] as string[],revoked:[] as string[],failures:[] as {id:string,reason:string}[],invalidPolicy:false};
const create=URL.createObjectURL, revoke=URL.revokeObjectURL;
URL.createObjectURL=function(blob){const url=create.call(this,blob);trace.created.push(url);return url;};
URL.revokeObjectURL=function(url){trace.revoked.push(url);return revoke.call(this,url);};
let app:App|undefined;
const scope=ref<string|null>('alice');
const Child=defineComponent({props:{label:{type:String,required:true}},setup(props){
 const {src}=useThemeAssetUrl('logo.light','/portal/local.svg');
 return ()=>h('img',{'data-testid':props.label,src:src.value,width:24,height:24});
}});
function mount(raw:unknown){
 app?.unmount();trace.failures.length=0;trace.invalidPolicy=false;scope.value='alice';
 let policy:AssetPolicy;
 try{policy=parseAssetPolicy(raw,location.href);}catch{trace.invalidPolicy=true;policy=parseAssetPolicy(undefined,location.href);}
 const Root=defineComponent({setup(){
  const {brandFontLoaded}=provideThemeAssetScope(policy,()=>scope.value,{onFailure:(id,reason)=>trace.failures.push({id,reason})});
  return ()=>h('main',{'data-testid':'resource-root','data-font':String(brandFontLoaded.value)},[h(Child,{label:'first'}),h(Child,{label:'second'})]);
 }});
 app=createApp(Root);app.mount('#app');
}
(window as any).__resourceProbe={mount,scope:(next:string|null)=>{scope.value=next;},dispose:()=>app?.unmount(),trace};
mount(undefined);`);
 const store=process.env.NDS_TEST_PNPM_STORE?['--store-dir',process.env.NDS_TEST_PNPM_STORE]:[];
 run(['install','--ignore-scripts','--prefer-offline',...store]);run(['install','--frozen-lockfile','--offline','--ignore-scripts',...store]);run(['exec','tsc','-p','tsconfig.json']);run(['exec','vite','build','--base','/portal/']);
 assert.ok(!(await readdir(app)).includes('packages'));
 for(const name of selected){
  const installed=await realpath(path.join(app,'node_modules',name));
  assert.ok(installed.startsWith(app+path.sep+'node_modules'+path.sep));
  assert.ok((await readdir(installed)).includes('dist'));
  assert.equal(JSON.parse(await readFile(path.join(installed,'package.json'),'utf8')).version,manifest.packages.find(p=>p.name===name).version);
 }

 const requests=[];let release;
 const gate=new Promise(resolve=>release=resolve);
 const root=path.join(app,'dist'),mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml'};
 server=http.createServer(async(req,res)=>{
   const u=new URL(req.url,'http://127.0.0.1');
   if(u.pathname.startsWith('/portal/cdn/')){
     requests.push({source:'same-origin',path:u.pathname,auth:!!req.headers.authorization,cookie:!!req.headers.cookie});
     if(u.pathname.includes('/v1/'))await gate;
     res.setHeader('Cache-Control','public,max-age=3600');
     const isFont=u.pathname.endsWith('.woff2');res.setHeader('content-type',isFont?'font/woff2':'image/svg+xml');
     res.end(isFont?font:u.pathname.includes('/v1/')?red:blue);return;
   }
   const p=path.join(root,u.pathname.replace(/^\/portal\//,'')||'index.html');
   try{const b=await readFile(p);res.setHeader('content-type',mime[path.extname(p)]??'application/octet-stream');res.end(b);}
   catch{res.setHeader('content-type','text/html');res.end(await readFile(path.join(root,'index.html')));}
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin='http://127.0.0.1:'+server.address().port,cdn='https://resource-cdn.example.test',forbidden='https://blocked-resource.example.test';
 browser=await launchBrowser();const context=await browser.newContext();const page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await context.addCookies([{name:'synthetic_resource_cookie',value:'test',url:origin},{name:'synthetic_cdn_cookie',value:'test',url:cdn,secure:true,sameSite:'None'}]);
 let blocked=0,lateRequests=0,lateFinished=0,releaseLate;
 const lateGate=new Promise(resolve=>releaseLate=resolve);
 await page.route(forbidden+'/**',r=>{blocked++;return r.abort();});
 await page.route(cdn+'/**',async r=>{
   const u=new URL(r.request().url()),headers=await r.request().allHeaders();
   requests.push({source:'cdn',path:u.pathname,auth:!!headers.authorization,cookie:!!headers.cookie});
   const kind=u.pathname.split('/').at(-2),cors={'access-control-allow-origin':origin};
   try{
    if(kind==='cors')return r.fulfill({contentType:'image/svg+xml',headers:{'access-control-allow-origin':'https://wrong.example.test'},body:red});
    if(kind==='missing')return r.fulfill({status:404,headers:cors,body:'missing'});
    if(kind==='redirect')return r.fulfill({status:302,headers:{...cors,location:forbidden+'/logo.svg'},body:''});
    if(kind==='timeout'){await new Promise(resolve=>setTimeout(resolve,600));return r.fulfill({contentType:'image/svg+xml',headers:cors,body:red});}
    if(kind==='offline')return r.abort('failed');
    if(kind==='late'){
      const first=++lateRequests===1;
      if(first)await lateGate;
      try{return await r.fulfill({contentType:'image/svg+xml',headers:cors,body:red});}
      finally{if(first)lateFinished++;}
    }
    if(kind==='mime')return r.fulfill({contentType:'text/html',headers:cors,body:red});
    return r.fulfill({contentType:'image/svg+xml',headers:cors,body:kind==='unsafe'?unsafe:red});
   }catch{/* aborted request */}
 });
 await page.goto(origin+'/portal/',{waitUntil:'networkidle'});
 const img=key=>page.getByTestId(key);
 const src=key=>img(key).getAttribute('src');
 const trace=()=>page.evaluate(()=>window.__resourceProbe.trace);
 const live=async()=>{const t=await trace();return t.created.filter(url=>!t.revoked.includes(url));};
 const mount=policy=>page.evaluate(policy=>window.__resourceProbe.mount(policy),policy);
 const policy=(baseURL,allowedOrigins,version,body,withFont=false,extra={})=>({mode:'hybrid',version,baseURL,allowedOrigins,timeoutMs:version==='timeout'?250:1500,resources:{
  'logo.light':{kind:'image',mime:'image/svg+xml',path:'logo.svg',sha256:hash(body),...extra},
  ...(withFont?{'font.brand':{kind:'font',mime:'font/woff2',path:'brand.woff2',sha256:hash(font)}}:{})
 }});
 const verifyBlob=async body=>{
   await expect.poll(()=>src('first')).toMatch(/^blob:/);await expect.poll(()=>src('second')).toMatch(/^blob:/);
   assert.equal(await src('first'),await src('second'));
   const digest=await img('first').evaluate(async el=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await (await fetch(el.src)).arrayBuffer()))).map(n=>n.toString(16).padStart(2,'0')).join(''));
   assert.equal(digest,hash(body));
 };
 assert.equal(await src('first'),'/portal/local.svg');assert.equal(requests.length,0);
 await mount(policy('cdn/',[origin],'v1',red,true));
 await expect.poll(()=>requests.filter(r=>r.path.includes('/v1/')).length).toBe(2);
 assert.equal(await src('first'),'/portal/local.svg');release();
 await verifyBlob(red);await expect(page.getByTestId('resource-root')).toHaveAttribute('data-font','true');
 assert.equal(requests.filter(r=>r.path.endsWith('/v1/logo.svg')).length,1,'two consumers share one request');
 const firstUrls=await live();
 await page.evaluate(()=>window.__resourceProbe.scope(null));await expect.poll(live).toEqual([]);
 await expect(page.getByTestId('resource-root')).toHaveAttribute('data-font','false');
 assert.equal(await page.evaluate(()=>[...document.fonts].some(f=>f.family==='NDSRemoteBrand')),false);
 const afterRelease=await trace();assert.ok(firstUrls.every(u=>afterRelease.revoked.includes(u)));
 await mount(policy('cdn/',[origin],'v2',blue));await verifyBlob(blue);
 assert.equal(requests.filter(r=>r.path.endsWith('/v2/logo.svg')).length,1,'versioned path prevents reuse of previous bytes');
 await mount(policy(cdn+'/theme/',[origin,cdn],'valid',red));await verifyBlob(red);
 assert.equal(requests.filter(r=>r.source==='cdn'&&r.path.includes('/valid/')).length,1);
 await mount(policy(cdn+'/theme/',[origin,cdn],'late',red));
 await expect.poll(()=>lateRequests).toBe(1);
 assert.equal(await src('first'),'/portal/local.svg');
 const beforeLate=(await trace()).created.length;
 await page.evaluate(()=>window.__resourceProbe.scope('bob'));
 await expect.poll(()=>lateRequests).toBe(2);
 await verifyBlob(red);
 const current=await live();assert.equal(current.length,1);
 releaseLate();await expect.poll(()=>lateFinished).toBe(1);
 assert.deepEqual(await live(),current);
 assert.equal((await trace()).created.length-beforeLate,1,'Old scope bytes must not create an object URL');
 const failures=[];
 for(const [version,reason,body,extra] of [
 ['cors','network',red,{}],['missing','network',red,{}],['redirect','network',red,{}],['timeout','timeout-or-cancelled',red,{}],['offline','network',red,{}],['mime','invalid-content',red,{}],['unsafe','invalid-content',unsafe,{}],['integrity','integrity',red,{sha256:'0'.repeat(64)}],['size','size-limit',red,{maxBytes:4}]
 ]){
   await mount(policy(cdn+'/theme/',[origin,cdn],version,body,false,extra));
   await expect.poll(async()=> (await trace()).failures.map(f=>f.reason)).toContain(reason);
   assert.equal(await src('first'),'/portal/local.svg');assert.equal(await src('second'),'/portal/local.svg');
   assert.deepEqual(await live(),[]);
   failures.push({version,reason});
 }
 const invalid=policy('http://not-the-host.example.test/',[origin],'invalid',red);
 await mount(invalid);assert.equal(await src('first'),'/portal/local.svg');assert.equal((await trace()).invalidPolicy,true);
 assert.equal(blocked,0);assert.ok(requests.every(r=>!r.auth&&!r.cookie));assert.deepEqual(errors,[]);
 await page.evaluate(()=>window.__resourceProbe.dispose());await expect.poll(live).toEqual([]);
 success=true;
 console.log(JSON.stringify({browser:browser.version(),plainVueVite:true,installedArchivesOnly:true,candidateSource:manifest.sourceCommit,firstFrozenTypesBuild:true,base:'/portal/',localFirst:true,sameOriginHttp:true,externalHttps:true,oneRequestPerSemanticScope:true,versionCacheIsolation:true,remoteFontLoadedRemoved:true,credentialFree:true,blockedRedirectDestinationRequests:blocked,failures,invalidPolicyFallback:true,scopeReleased:true,lateAccountResponseCancelled:true,allBlobUrlsReleased:true,requests,pageErrors:errors},null,2));
}finally{if(browser)await browser.close();if(server)await new Promise(resolve=>server.close(resolve));if(success||!process.env.NDS_KEEP_FAILED_CONSUMER)await rm(work,{recursive:true,force:true});else console.log('Retained fixture',work);}
