import { chromium } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import assert from 'node:assert/strict';
import { expandSideGroup } from './tests/admin-navigation.mjs';

const variants=[
 ['baseline-admin','../../nds-evidence/P0/matrix/matrix-admin'],
 ['candidate-hybrid','dist/spa']
];
const browser=await chromium.launch({headless:true,executablePath:process.env.NDS_TEST_EXECUTABLE});
const verdict=[];
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml'};
try{
 for(const [label,rel] of variants){
  const root=path.resolve(rel);
  const server=http.createServer(async(req,res)=>{
   const u=new URL(req.url,'http://127.0.0.1');
   const file=path.join(root,u.pathname==='/'?'index.html':u.pathname);
   try{const bytes=await readFile(file);res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});res.end(bytes)}
   catch{res.writeHead(200,{'Content-Type':'text/html'});res.end(await readFile(path.join(root,'index.html')))}
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const url='http://127.0.0.1:'+server.address().port+'/';
  const p=await browser.newPage({viewport:{width:1440,height:1080}});
  const errs=[];p.on('pageerror',err=>errs.push(err.message));
  const read=()=>p.evaluate(()=>({path:location.pathname,router:document.querySelector('#q-app')?.__vue_app__?.config.globalProperties.$route?.fullPath,history:history.state?.current??null,log:window.__navDiag}));
  const cases=[];
  try{
   for(let i=0;i<12;i++){
    await p.goto(url,{waitUntil:'networkidle'});
    await p.getByTestId('dashboard-base-page').waitFor();
    await p.evaluate(()=>window.__NDS_LAYOUT_STORE__.applyStyleConfig({layout:'top',showHeader:false,splitMenu:true,menuAutoCollapsed:false},{immediate:true}));
    await p.reload({waitUntil:'networkidle'});
    await p.getByTestId('floating-settings-btn').waitFor();
    await p.evaluate(()=>{
     const log=window.__navDiag=[];
     const router=document.querySelector('#q-app')?.__vue_app__?.config.globalProperties.$router;
     router?.afterEach((to,from,failure)=>log.push({kind:'route',to:to.fullPath,from:from.fullPath,failure:failure?.message}));
     for(const kind of ['pointerdown','pointerup','click']){
      document.addEventListener(kind,e=>{let el=e.target instanceof Element?e.target:null;log.push({kind,testid:el?.closest('[data-testid]')?.getAttribute('data-testid'),cls:el?.getAttribute('class')})},true);
     }
    });
    let error=null;
    const seen=[];
    try{
     for(const [g,key,target] of [['workspace','workspace-workbench','/workspace/workbench'],['plugins','demo-dispatch.view','/demo-dispatch/view'],['dashboard','dashboard-base','/dashboard/base']]){
      await expandSideGroup(p,g);
      await p.getByTestId('nav-item-'+key).click();
      await p.waitForFunction(t=>location.pathname===t,target,{timeout:5000});
      const got=await read();assert.equal(got.path,target);assert.equal(got.router,target);
      seen.push(target);
     }
    }catch(e){error=String(e)}
    const obs=await read();
    cases.push({round:i+1,seen,error,...(error?{diagnostics:obs}:{})});
   }
   verdict.push({label,rounds:12,passed:cases.filter(x=>!x.error).length,errors:errs,failures:cases.filter(x=>x.error)});
  } finally{await p.close();await new Promise(resolve=>server.close(resolve))}
 }
 console.log(JSON.stringify({browser:browser.version(),verdict},null,2));
 if(verdict.some(x=>x.passed!==x.rounds||x.errors.length))process.exitCode=1;
}finally{await browser.close()}
