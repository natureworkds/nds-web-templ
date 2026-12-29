import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import * as fs from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import { spawn, spawnSync } from 'node:child_process';
import { launchBrowser } from './browser-launch.mjs';
import { launchSafariBrowser, instrumentSafariHtml } from './safari-native-page.mjs';
const safari=process.env.NDS_TEST_CHANNEL==='safari';
const [fixture,proofDir]=process.argv.slice(2);
const pnpm=process.env.NDS_TEST_PNPM||process.env.npm_execpath;
assert.ok(fixture&&proofDir&&pnpm);
const id=JSON.parse(await fs.readFile(path.join(fixture,'dist/manifest.json'),'utf8')).id;
const dist=path.join(fixture,'dist'),component=path.join(fixture,'src/components/PluginView.vue'),css=path.join(fixture,'src/components/plugin-view.css');
async function tree(dir){
 const files={};for(const e of await fs.readdir(dir,{recursive:true,withFileTypes:true})){
  if(!e.isFile())continue;
  const file=path.join(e.parentPath??e.path,e.name),bytes=await fs.readFile(file);
  files[path.relative(dir,file)]=createHash('sha256').update(bytes).digest('hex');
  if(/\.(?:html|js|css)$/.test(file))assert.doesNotMatch(bytes.toString(),/playground-ping|playground-result|插件本地调试/);
 }return files;
}
const before=await tree(dist),originalVue=await fs.readFile(component,'utf8'),originalCss=await fs.readFile(css,'utf8');
const html=path.join(fixture,'playground/index.html'),originalHtml=await fs.readFile(html,'utf8');
assert.match(originalVue,/计数 \{\{ count \}\}/);assert.match(originalCss,/3px solid/);
const server=http.createServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));const port=server.address().port;await new Promise(r=>server.close(r));const origin='http://127.0.0.1:'+port;
const channel=process.env.NDS_TEST_CHANNEL||'native';
let browser,page,child,log,errors=[];
try{
 if(safari)await fs.writeFile(html,instrumentSafariHtml(originalHtml));
 log=await fs.open(path.join(proofDir,channel+'-pure-playground.log'),'w');
 child=spawn(process.execPath,[pnpm,'dev','--port',String(port),'--strictPort'],{cwd:fixture,detached:process.platform!=='win32',stdio:['ignore','pipe','pipe']});
 for(const io of [child.stdout,child.stderr])io.on('data',b=>log.write(b).catch(()=>{}));
 let ready=false;for(let i=0;i<240;i++){
  assert.equal(child.exitCode,null);
  try{if((await fetch(origin)).ok){ready=true;break}}catch{}
  await new Promise(r=>setTimeout(r,500));
 }assert.ok(ready,'playground dev start timeout');
 browser=await (safari?launchSafariBrowser():launchBrowser());page=await browser.newPage();page.setDefaultTimeout(60000);
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto(origin+'/',{waitUntil:'networkidle'});
 const view=page.getByTestId(id+'-view');await view.waitFor();
 await page.getByTestId('plugin-increment').click();assert.match(await page.getByTestId('playground-count').innerText(),/1/);
 await page.getByTestId('playground-ping').click();await page.getByTestId('playground-result').waitFor();
 await page.waitForFunction(()=>document.querySelector('[data-testid=playground-result]')?.textContent==='playground');
 await fs.writeFile(css,originalCss.replace('3px solid','5px solid'));
 await page.waitForFunction(testId=>getComputedStyle(document.querySelector('[data-testid="'+testId+'"]')).borderInlineStartWidth==='5px',id+'-view');
 await fs.writeFile(component,originalVue.replace('计数 {{ count }}','热更新 {{ count }}'));
 await page.waitForFunction(()=>document.querySelector('[data-testid=plugin-increment]')?.textContent.includes('热更新'));
 assert.match(await page.getByTestId('plugin-increment').innerText(),/1/);await page.flushObservedErrors?.();assert.deepEqual(errors,[]);
 await page.goto('about:blank');assert.deepEqual(errors,[]);assert.deepEqual(await tree(dist),before);
 const proof={platform:process.platform,browser:browser.version(),id,realSfc:true,event:true,mockAction:true,cssHmr:true,vueHmr:true,stateRetained:true,productionUnchanged:true,pageErrors:errors};
 await fs.writeFile(path.join(proofDir,channel+'-pure-playground.json'),JSON.stringify(proof,null,2));console.log(proof);
}finally{
 try{await browser?.close();}finally{
  if(child?.pid){if(process.platform==='win32')spawnSync('taskkill',['/PID',String(child.pid),'/T','/F'],{stdio:'ignore'});else try{process.kill(-child.pid,'SIGTERM')}catch{}}
  await fs.writeFile(component,originalVue);await fs.writeFile(css,originalCss);if(safari)await fs.writeFile(html,originalHtml);await new Promise(r=>setTimeout(r,250));await log?.close();
 }
}
