/** Narrow adapter for the two existing pure-plugin browser tests, using actual native Safari. */
import assert from 'node:assert/strict';
import { openNativeSafari } from './safari-native-driver.mjs';

export function instrumentSafariHtml(html) {
 const observer=`<script>(function(){
  const key='nds-native-browser-errors';
  function record(message){const list=JSON.parse(sessionStorage.getItem(key)||'[]');list.push(String(message));sessionStorage.setItem(key,JSON.stringify(list));}
  window.__ndsNativeErrors=()=>JSON.parse(sessionStorage.getItem(key)||'[]');
  addEventListener('error',event=>record(event.message||'error'));
  addEventListener('unhandledrejection',event=>record(event.reason));
  const old=console.error;console.error=function(...args){if(/\\[Quasar\\] boot error|Unhandled rejection/i.test(args.join(' ')))record(args.join(' '));return old.apply(console,args)};
 })()</script>`;
 const result=html.replace(/<head[^>]*>/i,match=>match+observer);
 assert.notEqual(result,html,'Safari error observer requires a real HTML head');
 return result;
}

export async function launchSafariBrowser() {
 const driver=await openNativeSafari();
 const compact=process.env.NDS_SAFARI_COMPACT_TEST==='1';
 // Match the desktop composition test viewport (Playwright default 1280×720).
 // Safari default 800px invokes a different compact-menu interaction. No forced click.
 try {await driver.setWindowRect({width:compact?800:1280,height:850,x:0,y:0});}
 catch(error){await driver.close();throw error;}
 let timeout=60000, pageCreated=false;
 const listeners=[];
 async function wait(fn,arg,description) {
  const deadline=Date.now()+timeout;
  do {
   if(await driver.evaluate(fn,arg)) return;
   await new Promise(resolve=>setTimeout(resolve,200));
  } while(Date.now()<deadline);
  throw new Error('Native Safari timeout: '+description);
 }
 const selectorFor=id=>'[data-testid='+JSON.stringify(id)+']';
 function locator(selector) {
  const waitFor=()=>wait(sel=>{const e=document.querySelector(sel);return Boolean(e?.getClientRects().length)&&getComputedStyle(e).visibility!=='hidden';},selector,selector);
  const element=async()=>{await waitFor();return driver.findElement(selector);};
  return {
   waitFor,
   count:()=>driver.evaluate(sel=>document.querySelectorAll(sel).length,selector),
   click:async()=>{
    const initial=await element();
    await driver.evaluate(e=>{e.scrollIntoView({block:'center',inline:'nearest'});return true;},initial);
    const deadline=Date.now()+timeout;let previous=null,last=null;
    do{
     last=await driver.evaluate(sel=>{
      const e=document.querySelector(sel);if(!e)return null;
      const r=e.getBoundingClientRect(),left=Math.max(r.left,0),right=Math.min(r.right,innerWidth),top=Math.max(r.top,0),bottom=Math.min(r.bottom,innerHeight);
      const x=(left+right)/2,y=(top+bottom)/2,hit=document.elementFromPoint(x,y);
      return {rect:[r.x,r.y,r.width,r.height],x,y,hit:String(hit?.className||''),receives:right>left&&bottom>top&&(hit===e||Boolean(e.contains(hit)))};
     },selector);
     if(last?.receives&&previous?.receives&&JSON.stringify(last.rect)===JSON.stringify(previous.rect))break;
     previous=last;await new Promise(r=>setTimeout(r,100));
    }while(Date.now()<deadline);
    assert.ok(last?.receives&&previous?.receives&&JSON.stringify(last.rect)===JSON.stringify(previous.rect),'Native Safari click target not stable: '+selector+' '+JSON.stringify(last));
    const ref=await element();
    await driver.evaluate(e=>{
     window.__ndsNativeClickWitness=null;
     document.addEventListener('click',event=>{
      window.__ndsNativeClickWitness={matches:event.composedPath().includes(e),target:event.target?.tagName,selector:e.getAttribute('data-testid'),trusted:event.isTrusted};
     },{capture:true,once:true});
     return true;
    },ref);
    try{
     await driver.clickElement(ref);
     const witness=await driver.evaluate(()=>window.__ndsNativeClickWitness);
     assert.equal(witness?.matches,true,'WebDriver click did not reach intended real element '+selector+' '+JSON.stringify(witness));
     assert.equal(witness?.trusted,true,'Click was not trusted browser input');
    }catch(error){
     const geometry=await driver.evaluate(e=>{
      const r=e.getBoundingClientRect(),x=Math.max(0,Math.min(innerWidth-1,r.left+r.width/2)),y=Math.max(0,Math.min(innerHeight-1,r.top+r.height/2));
      const hit=document.elementFromPoint(x,y);
      return {viewport:[innerWidth,innerHeight],rect:{x:r.x,y:r.y,width:r.width,height:r.height},hit:hit?.tagName,hitClass:String(hit?.className||''),hitTestId:hit?.getAttribute('data-testid'),receives:hit===e||Boolean(e.contains(hit)),url:location.pathname};
     },ref).catch(()=>null);
     console.error('Native Safari click diagnostic',selector,JSON.stringify(geometry));throw error;
    }
   },
   evaluate:async fn=>driver.evaluate(fn,await element()),
   innerText:async()=>driver.evaluate(e=>e.innerText,await element()),
   locator:child=>locator(child.startsWith(':scope')?selector+child.slice(6):selector+' '+child)
  };
 }
 const page={
  setDefaultTimeout:ms=>{timeout=ms;},
  on:(event,fn)=>{assert.equal(event,'pageerror');listeners.push(fn);},
  goto:async url=>{await driver.goto(url);if(url.startsWith('http://127.0.0.1:')){const viewport=await driver.evaluate(()=>({width:innerWidth,height:innerHeight}));assert.ok(compact?viewport.width<960:viewport.width>=1200,'Requested Safari viewport unavailable');console.log('Native Safari viewport',JSON.stringify({...viewport,compact}));}},
  evaluate:(fn,arg)=>driver.evaluate(fn,arg),
  getByTestId:id=>locator(selectorFor(id)),
  locator,
  waitForFunction:(fn,arg)=>wait(fn,arg,'callback'),
  async leaveCompactMenu(){
   if(!compact)return;
   const position=await driver.evaluate(()=>({x:innerWidth-20,y:innerHeight-20}));
   await driver.movePointer(position.x,position.y);
  },
  async flushObservedErrors(){
   const errors=await driver.evaluate(()=>window.__ndsNativeErrors?.());
   assert.ok(Array.isArray(errors),'Native Safari startup observer not installed');
   for(const message of errors)for(const fn of listeners)fn(new Error(message));
  }
 };
 return {
  version:()=>driver.version,
  async newPage(){assert.ok(!pageCreated,'Native Safari uses a single test page');pageCreated=true;return page;},
  close:()=>driver.close()
 };
}
