/** Native Safari complementary acceptance probe. Chromium preparation mode is never native evidence. */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import http from 'node:http';
import { createHash } from 'node:crypto';
import { readFile, writeFile, readdir, mkdir, realpath } from 'node:fs/promises';
import path from 'node:path';
import { openNativeSafari, loopbackPort } from './safari-native-driver.mjs';
import { instrumentSafariHtml } from './safari-native-page.mjs';

const prepare = process.env.NDS_SAFARI_PREP_TEST === 'chromium';
const matrix = process.env.NDS_GENERATED_MATRIX_DIR;
const pnpm = process.env.NDS_TEST_PNPM || process.env.npm_execpath;
const proof = process.env.NDS_SAFARI_PROOF_DIR;
assert.ok(matrix && pnpm && proof, 'Set generated matrix, pinned pnpm CLI, new proof directory');
assert.ok(prepare || process.platform === 'darwin', 'Safari evidence must be native macOS');
assert.equal(process.version,'v22.22.2');
const repo = await realpath(process.cwd()), fixtureRoot = await realpath(matrix);
const inside=(a,b)=>b===a||b.startsWith(a+path.sep);
assert.ok(!inside(repo,fixtureRoot) && !inside(fixtureRoot,repo),'Use isolated generated matrix');
await mkdir(proof);
const report={platform:process.platform,arch:process.arch,node:process.version,nativeSafari:false,preparationOnly:prepare,complete:false,results:[],previewObservation:'Actual preview plus loopback observer proxy; only HTML response instrumented, production bytes unchanged'};
let browser;
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
async function tree(dir){
 const files={};
 for(const item of await readdir(dir,{recursive:true,withFileTypes:true})){
  if(!item.isFile())continue;
  const full=path.join(item.parentPath??item.path,item.name);
  files[path.relative(dir,full).split(path.sep).join('/')]=sha(await readFile(full));
 }
 return files;
}
async function startServer(spec,mode,env={}) {
 const port=await loopbackPort(),origin='http://127.0.0.1:'+port;
 const args=mode==='preview'?[pnpm,'preview','--port',String(port),'--strictPort']:[pnpm,'dev'];
 const child=spawn(process.execPath,args,{
  cwd:spec.app,env:{...process.env,...env,NDS_DEV_PORT:String(port)},detached:true,stdio:['ignore','pipe','pipe']
 });
 const output=[];
 child.stdout.on('data',b=>output.push(b));child.stderr.on('data',b=>output.push(b));
 const stop=async()=>{
  if(child.exitCode===null)try{process.kill(-child.pid,'SIGTERM');}catch{}
  await new Promise(r=>setTimeout(r,250));
  await writeFile(path.join(proof,spec.key+'-'+mode+'.log'),Buffer.concat(output));
 };
 try{
  for(let i=0;i<160;i++){
   assert.equal(child.exitCode,null,mode+' unexpectedly exited');
   try{if((await fetch(origin+spec.base+'config.js')).ok)return {origin,stop};}catch{}
   await new Promise(r=>setTimeout(r,250));
  }
  throw new Error(mode+' not ready');
 }catch(error){await stop();throw error;}
}
/** Observe production startup before application scripts without modifying any dist file. */
async function observedPreview(upstream){
 const expected=new URL(upstream).origin;
 const server=http.createServer(async(req,res)=>{
  try{
   const url=new URL(req.url,upstream);
   if(url.origin!==expected||!['GET','HEAD'].includes(req.method)){res.writeHead(400).end();return;}
   const response=await fetch(url,{method:req.method,redirect:'manual'});
   const type=response.headers.get('content-type')||'application/octet-stream';
   res.setHeader('Content-Type',type);res.setHeader('Cache-Control','no-store');
   const data=Buffer.from(await response.arrayBuffer());
   res.statusCode=response.status;
   res.end(req.method==='HEAD'?undefined:/text\/html/i.test(type)&&response.ok?instrumentSafariHtml(data.toString('utf8')):data);
  }catch(error){res.writeHead(500).end('Observer proxy fixture error');console.error(error);}
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 return {origin:'http://127.0.0.1:'+server.address().port,stop:()=>new Promise(resolve=>{server.close(resolve);server.closeAllConnections();})};
}
async function waitUntil(fn,arg,label){
 for(let i=0;i<120;i++){
  if(await browser.evaluate(fn,arg))return;
  await new Promise(r=>setTimeout(r,500));
 }
 throw new Error(label+' timeout');
}
const waitFor=marker=>waitUntil(id=>Boolean(document.querySelector('[data-testid="'+id+'"]')),marker,'Missing marker '+marker);
async function assertPage(spec,marker,business){
 await waitFor(marker);
 const seen=await browser.evaluate(({base,business,screen})=>({
  url:location.pathname, mode:window.__NDS_CFG__?.access?.mode,
  studio:document.querySelectorAll('[data-testid=theme-studio-open]').length,
  adminRequests:performance.getEntriesByType('resource').filter(x=>/ThemeStudio|ThemeDock|admin-theme-files/i.test(x.name)).length,
  browserAgent:navigator.userAgent
 }),{base:spec.base,business,screen:spec.kind==='screen'});
 assert.equal(seen.url,spec.base+business);
 assert.equal(seen.mode,'demo');
 if(spec.kind==='screen'){assert.equal(seen.studio,0);assert.equal(seen.adminRequests,0);}
 if(!prepare){assert.match(seen.browserAgent,/Safari\//);assert.doesNotMatch(seen.browserAgent,/Chrome\/|Chromium\//);}
 return seen;
}

async function devProbe(spec){
 const calls=[];
 const mock=http.createServer((req,res)=>{
  if(req.url!=='/api/echo'){res.writeHead(404).end();return;}
  calls.push(req.headers.authorization??null);
  res.setHeader('Content-Type','application/json');
  res.end(JSON.stringify({host:'safari-dev-fixture',auth:req.headers.authorization??null}));
 });
 const css=path.join(spec.app,'src/features/generated-business/style.css'),entry=path.join(spec.app,'src/features/generated-business/index.ts');
 const cssOriginal=await readFile(css,'utf8'),entryOriginal=await readFile(entry,'utf8');
 const html=path.join(spec.app,'index.html'),htmlOriginal=await readFile(html,'utf8');
 // Inject an error recorder before application startup in the isolated dev fixture only.
 // It persists through Vite full-page reloads and is always restored; production stays intact.
 const observer=`<script>(function(){
  const key='nds-safari-probe-errors';
  function record(message){const errors=JSON.parse(sessionStorage.getItem(key)||'[]');errors.push(String(message));sessionStorage.setItem(key,JSON.stringify(errors));}
  window.__ndsSafariProbeErrors=()=>JSON.parse(sessionStorage.getItem(key)||'[]');
  addEventListener('error',e=>record(e.message||'error'));
  addEventListener('unhandledrejection',e=>record(e.reason));
  const error=console.error;console.error=function(...args){if(/\\[Quasar\\] boot error|Unhandled rejection/i.test(args.join(' ')))record(args.join(' '));return error.apply(console,args)};
 })()</script>`;
 const instrumented=htmlOriginal.replace(/<head[^>]*>/i,match=>match+observer);
 assert.notEqual(instrumented,htmlOriginal,'Dev HTML head not found');
 let dev;
 await new Promise(resolve=>mock.listen(0,'127.0.0.1',resolve));
 try{
  await writeFile(html,instrumented);
  dev=await startServer(spec,'dev',{VITE_HTTP_PROXY:'Y',VITE_SERVICE_BASE_URL:'http://127.0.0.1:'+mock.address().port});
  const business=spec.id+'/view';
  await browser.goto(dev.origin+spec.base+business);
  await assertPage(spec,spec.id+'-view',business);
  assert.deepEqual(await browser.evaluate(()=>window.__ndsSafariProbeErrors?.()),[],'Dev startup errors');
  const probe=async()=>assert.deepEqual(await browser.evaluate(async id=>{
   sessionStorage.setItem('nds-access-token','synthetic-dev');
   return window.__NDS_PLUGIN_HOST__.actions.dispatch(id+'.probeApi',{}, {caller:'user'});
  },spec.id),{host:'safari-dev-fixture',auth:'Bearer synthetic-dev'});
  await probe();
  await writeFile(css,cssOriginal+'\n.generated-business { border-top: 5px solid rgb(1, 120, 1); }\n');
  await waitUntil(id=>getComputedStyle(document.querySelector('[data-testid="'+id+'-view"]')).borderTopWidth==='5px',spec.id,'CSS HMR');
  const next=entryOriginal.replace("h('h2', descriptor.title)","h('h2', descriptor.title + ' HMR_CHECK')");
  assert.notEqual(next,entryOriginal);
  await writeFile(entry,next);
  await waitUntil(id=>document.querySelector('[data-testid="'+id+'-view"]')?.textContent.includes('HMR_CHECK'),spec.id,'Code HMR');
  await probe();
  assert.deepEqual(calls,['Bearer synthetic-dev','Bearer synthetic-dev']);
  const errors=await browser.evaluate(()=>window.__ndsSafariProbeErrors?.());
  assert.deepEqual(errors,[],'Dev observer missing or runtime errors after HMR');
  return {cssHmr:true,codeHmr:true,devAeRequests:calls.length,devErrors:errors,devObserverRetained:true};
 }finally{
  await browser.goto('about:blank').catch(()=>{});
  await writeFile(css,cssOriginal);await writeFile(entry,entryOriginal);await writeFile(html,htmlOriginal);
  await dev?.stop();
  await new Promise(resolve=>mock.close(resolve));
  assert.equal(await readFile(css,'utf8'),cssOriginal);assert.equal(await readFile(entry,'utf8'),entryOriginal);assert.equal(await readFile(html,'utf8'),htmlOriginal);
 }
}

try{
 if(prepare){
  const {launchBrowser}=await import('./browser-launch.mjs');
  const engine=await launchBrowser(),page=await engine.newPage();
  browser={version:engine.version(),goto:url=>page.goto(url,{waitUntil:'networkidle'}),reload:()=>page.reload({waitUntil:'networkidle'}),evaluate:(fn,arg)=>page.evaluate(fn,arg),close:()=>engine.close()};
 }else browser=await openNativeSafari();
 report.browserVersion=browser.version;report.capabilities=browser.capabilities??null;
 report.nativeSafari=!prepare && browser.capabilities?.browserName?.toLowerCase()==='safari';
 for(const key of ['E','B','G']){
  const spec=JSON.parse(await readFile(path.join(fixtureRoot,key+'-build-evidence.json'),'utf8'));
  assert.equal(spec.key,key);assert.ok(inside(fixtureRoot,await realpath(spec.app)));
  const spa=path.join(spec.app,'dist/spa'),remote=path.join(spec.app,'dist/plugin');
  const before=await tree(spa),remoteBefore=await tree(remote);
  assert.deepEqual(before,spec.hostFiles,'Host differs from recorded build');
  // Historical Linux preparation fixtures predate the complete native remote digest field.
  // Native Safari never permits this omission; preparation-only mode measures before/after.
  if (!prepare || spec.remoteFiles) assert.deepEqual(remoteBefore,spec.remoteFiles,'Remote differs from recorded build');
  const {origin,stop}=await startServer(spec,'preview');
  try{
   const cfg=await fetch(origin+spec.base+'config.js');
   assert.equal(cfg.status,200);assert.match(cfg.headers.get('content-type'),/javascript/);assert.match(await cfg.text(),/__NDS_CFG__/);
   const landing=spec.kind==='screen'?'screen/command':'dashboard/base',marker=spec.kind==='screen'?'screen-shell':'dashboard-base-page';
   await browser.goto(origin+spec.base+landing);await assertPage(spec,marker,landing);
   const business=spec.id+'/view';
   await browser.goto(origin+spec.base+business);
   const seen=await assertPage(spec,spec.id+'-view',business);
   await browser.reload();await assertPage(spec,spec.id+'-view',business);
   const observed=await observedPreview(origin);
   try {
    await browser.goto(observed.origin+spec.base+landing);await assertPage(spec,marker,landing);
    assert.deepEqual(await browser.evaluate(()=>window.__ndsNativeErrors?.()),[],'Observed preview startup');
    await browser.goto(observed.origin+spec.base+business);await assertPage(spec,spec.id+'-view',business);
    assert.deepEqual(await browser.evaluate(()=>window.__ndsNativeErrors?.()),[],'Observed preview direct deep link');
    await browser.reload();await assertPage(spec,spec.id+'-view',business);
    assert.deepEqual(await browser.evaluate(()=>window.__ndsNativeErrors?.()),[],'Observed preview reload');
   } finally {await browser.goto('about:blank').catch(()=>{});await observed.stop();}
   await browser.goto('about:blank');
   report.results.push({key,kind:spec.kind,base:spec.base,configMime:cfg.headers.get('content-type'),deepLink:true,reload:true,previewDirect:true,previewObservedErrors:[],screenIsolation:spec.kind==='screen'?true:null,agent:seen.browserAgent,hostBytesUnchanged:true,remoteBytesUnchanged:true,recordedRemoteBaseline:Boolean(spec.remoteFiles)});
  }finally{
   await browser.goto('about:blank').catch(()=>{});await stop();
   assert.deepEqual(await tree(spa),before);assert.deepEqual(await tree(remote),remoteBefore);
  }
  Object.assign(report.results.at(-1),await devProbe(spec));
  assert.deepEqual(await tree(spa),before);assert.deepEqual(await tree(remote),remoteBefore);
 }
 report.complete=report.results.length===3;
}finally{
 try{await browser?.close();}finally{await writeFile(path.join(proof,'safari-preview-probe.json'),JSON.stringify(report,null,2)+'\n');}
}
assert.equal(report.results.length,3);
console.log(JSON.stringify(report,null,2));
