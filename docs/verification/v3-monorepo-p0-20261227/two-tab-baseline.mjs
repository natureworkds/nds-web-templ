import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
const dir=path.resolve('dist/spa');
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml'};
const server=createServer(async(req,res)=>{
 const u=new URL(req.url,'http://127.0.0.1');
 let file=path.join(dir,u.pathname==='/'?'index.html':u.pathname);
 try {let bytes=await readFile(file);res.setHeader('content-type',mime[path.extname(file)]||'application/octet-stream');res.end(bytes)}
 catch{res.setHeader('content-type','text/html');res.end(await readFile(path.join(dir,'index.html')))}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const url='http://127.0.0.1:'+server.address().port+'/';
const browser=await chromium.launch({headless:true,executablePath:process.env.NDS_TEST_EXECUTABLE});
const results=[];
try {
 for(const order of ['theme-then-layout','layout-then-theme']){
  const context=await browser.newContext();
  const a=await context.newPage(),b=await context.newPage();
  const errors=[];
  for(const p of [a,b]){p.on('pageerror',err=>errors.push(err.message));await p.goto(url,{waitUntil:'networkidle'});await p.getByTestId('dashboard-base-page').waitFor();}
  const theme=()=>a.evaluate(async()=>{
   const s=window.__NDS_LAYOUT_STORE__;
   if(!s.adminTheme.change({brandInput:'#0894FA',brandRegenerated:true}))throw new Error('theme change rejected');
   await s.saveAdminTheme();
  });
  const layout=()=>b.evaluate(async()=>{await window.__NDS_LAYOUT_STORE__.setLayout('dual-column')});
  if(order==='theme-then-layout'){await theme();await layout()}else{await layout();await theme()}
  await b.reload({waitUntil:'networkidle'});await b.getByTestId('dashboard-base-page').waitFor();
  const observed=await b.evaluate(()=>{
   const s=window.__NDS_LAYOUT_STORE__;
   const key=Object.keys(localStorage).find(k=>k.startsWith('nds:theme:'));
   const record=JSON.parse(localStorage.getItem(key));
   return {layout:s.layout,brand:s.brandTheme,storedLayout:record.layout,storedBrand:record.brandTheme,profileBrand:record.adminThemeProfile?.brandInput??null};
  });
  assert.deepEqual(errors,[]);
  results.push({order,observed,pageErrors:errors});
  await context.close();
 }
 console.log(JSON.stringify({browser:browser.version(),source:'f5560e61 original behavioral baseline',results},null,2));
} finally{await browser.close();await new Promise(resolve=>server.close(resolve))}
