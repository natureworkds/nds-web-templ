import assert from 'node:assert/strict';
import http from 'node:http';
import path from 'node:path';
import { readFile } from 'node:fs/promises';
import { launchBrowser } from './browser-launch.mjs';

const app=process.env.NDS_GENERATED_A;
assert.ok(app);
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml'};
const requests=[];
const remote=http.createServer(async(req,res)=>{
  requests.push({where:'remote',url:req.url});res.setHeader('Access-Control-Allow-Origin','*');
  const file=path.join(app,'dist/plugin',new URL(req.url,'http://127.0.0.1').pathname);
  try{res.setHeader('content-type',mime[path.extname(file)]??'application/octet-stream');res.end(await readFile(file));}
  catch{res.writeHead(404).end();}
});
await new Promise(resolve=>remote.listen(0,'127.0.0.1',resolve));
const remoteOrigin='http://127.0.0.1:'+remote.address().port;
let hostOrigin;
const host=http.createServer(async(req,res)=>{
  const url=new URL(req.url,'http://127.0.0.1');requests.push({where:'host',url:req.url});
  if(url.pathname==='/portal/config.js'){
    res.setHeader('content-type','application/javascript');
    res.end('window.__NDS_CFG__='+JSON.stringify({requestDemo:false,access:{mode:'demo'},origins:[{tag:'api',baseURL:hostOrigin+'/api/'}],allowedPluginOrigins:[hostOrigin,remoteOrigin],hostCapabilities:[],assetPolicy:{mode:'local'}}));return;
  }
  const file=path.join(app,'dist/spa',url.pathname.replace(/^\/portal\//,''));
  try{const bytes=await readFile(file);res.setHeader('content-type',mime[path.extname(file)]??'application/octet-stream');res.end(bytes);}
  catch{res.setHeader('content-type','text/html');res.end(await readFile(path.join(app,'dist/spa/index.html')));}
});
await new Promise(resolve=>host.listen(0,'127.0.0.1',resolve));
hostOrigin='http://127.0.0.1:'+host.address().port;
const browser=await launchBrowser();
try{
 const page=await browser.newPage();
 await page.goto(hostOrigin+'/portal/',{waitUntil:'networkidle'});await page.getByTestId('dashboard-base-page').waitFor();
 const result=await page.evaluate(async url=>{try{const r=await window.__NDS_PLUGIN_HOST__.loadRemoteManifest(url);return {loaded:r.instance.pluginId};}catch(e){return {error:e.message};}},remoteOrigin+'/manifest.json');
 console.log(JSON.stringify({result,entryRequests:requests.filter(r=>r.url.includes('remoteEntry')),manifestRequests:requests.filter(r=>r.url.includes('manifest.json'))},null,2));
 assert.ok(result.loaded,'Relative remote manifest must load against manifest origin');
}finally{await browser.close();await new Promise(resolve=>host.close(resolve));await new Promise(resolve=>remote.close(resolve));}
