import assert from 'node:assert/strict';
import http from 'node:http';
import path from 'node:path';
import { readFile } from 'node:fs/promises';
import { launchBrowser } from '../browser-launch.mjs';

const root=path.resolve(process.env.NDS_SCREEN_DIST||'dist/spa');
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml'};
const server=http.createServer(async(req,res)=>{
  const u=new URL(req.url,'http://127.0.0.1');
  const file=path.join(root,u.pathname==='/'?'index.html':u.pathname);
  try{const data=await readFile(file);res.setHeader('content-type',mime[path.extname(file)]||'application/octet-stream');res.end(data);}
  catch{res.setHeader('content-type','text/html');res.end(await readFile(path.join(root,'index.html')));}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const url='http://127.0.0.1:'+server.address().port;
const browser=await launchBrowser();
const errors=[],requests=[];
try{
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>requests.push(r.url()));
  const snapshot=()=>page.evaluate(()=>{
    const root=document.documentElement;
    return {
      shell:root.getAttribute('data-active-shell'),
      mode:root.getAttribute('theme-mode'),
      brand:root.getAttribute('theme-color'),
      styles:document.querySelectorAll('#nds-theme-stylesheet').length,
      css:document.querySelector('#nds-theme-stylesheet')?.textContent,
      adminStore:typeof window.__NDS_LAYOUT_STORE__!=='undefined'
    };
  });
  const screen={shell:'screen',mode:'dark',brand:'#38BDF8',styles:1,css:'',adminStore:false};
  await page.goto(url+'/',{waitUntil:'networkidle'});
  await page.getByTestId('screen-shell').waitFor();
  assert.match(page.url(),/\/screen\/command$/);
  assert.deepEqual(await snapshot(),screen);
  assert.equal(await page.getByTestId('screen-back-admin').count(),0);
  assert.equal(await page.getByTestId('theme-studio-open').count(),0);
  const counter=await page.getByTestId('screen-session-counter').innerText();
  assert.match(counter,/1$/);
  await page.getByTestId('screen-inc-session').click();
  assert.match(await page.getByTestId('screen-session-counter').innerText(),/2$/);
  await page.getByTestId('screen-mode-toggle').click();
  assert.equal(await page.getByTestId('screen-shell').getAttribute('data-screen-mode'),'fluid-hud');
  await page.getByTestId('screen-open-dialog').click();
  await page.getByTestId('screen-dialog').waitFor();
  assert.equal(await page.getByTestId('screen-dialog').evaluate(el=>Boolean(el.closest('[data-screen-popup-root="true"]'))),true);
  await page.keyboard.press('Escape');
  const plugin=await page.evaluate(()=>window.__NDS_PLUGIN_HOST__?.activeMap?.get('demo-map')?.readShell?.());
  assert.equal(plugin?.current,'screen');
  assert.equal(plugin?.themeMode,'dark');
  for(const link of ['/dashboard/base','/workspace/detail/42?check=1#proof','/_nds/embedded/gis?check=1#proof']){
    await page.goto(url+link,{waitUntil:'networkidle'});
    await page.getByTestId('screen-shell').waitFor();
    assert.ok(new URL(page.url()).pathname==='/screen/command');
    if(link.includes('?')){assert.equal(new URL(page.url()).search,'?check=1');assert.equal(new URL(page.url()).hash,'#proof');}
    assert.deepEqual(await snapshot(),screen);
  }
  await page.goto(url+'/_nds/custom/portal',{waitUntil:'networkidle'});
  await page.getByTestId('unsupported-shell-page').waitFor();
  assert.equal(await page.getByTestId('custom-shell').count(),0);
  assert.deepEqual(await snapshot(),{shell:'blank',mode:'light',brand:'#0052D9',styles:1,css:'',adminStore:false});
  await page.getByRole('button',{name:'返回首页'}).click();await page.getByTestId('screen-shell').waitFor();
  await page.goto(url+'/unknown-screen-route',{waitUntil:'networkidle'});
  await page.getByTestId('not-found-page').waitFor();
  assert.deepEqual(await snapshot(),{shell:'blank',mode:'light',brand:'#0052D9',styles:1,css:'',adminStore:false});
  await page.getByRole('button',{name:'返回首页'}).click();
  await page.getByTestId('screen-shell').waitFor();
  assert.deepEqual(await snapshot(),screen);
  await page.goBack();await page.getByTestId('not-found-page').waitFor();
  assert.equal((await snapshot()).shell,'blank');
  await page.goForward();await page.getByTestId('screen-shell').waitFor();
  assert.deepEqual(await snapshot(),screen);
  assert.equal(requests.some(r=>/ThemeStudio|ThemeDock|ThemeFilePanel/i.test(r)),false);
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({browser:browser.version(),rootScreen:true,adminStoreAbsent:true,modeToggle:true,counter:true,dialogDomain:true,plugin,knownRedirects:true,embeddedAdminRedirect:true,unsupportedCustomRejected:true,unknownBlank:true,backForward:true,themeOwner:true,studioRequests:0,pageErrors:errors},null,2));
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
