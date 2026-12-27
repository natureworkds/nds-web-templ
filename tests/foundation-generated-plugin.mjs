import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, readdir, realpath, rm } from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { launchBrowser } from './browser-launch.mjs';
import { expandSideGroup } from './admin-navigation.mjs';

const repo=process.cwd(),pnpm=process.env.npm_execpath;
assert.ok(pnpm,'Run pnpm test:foundation:generated-plugin');
const work=await mkdtemp(path.join(os.tmpdir(),'nds-foundation-generated-plugin-'));
const app=path.join(work,'external plugin');
const hostDir=path.join(repo,'dist/spa'),pluginDir=path.join(app,'dist');
const id='foundation-gis',version='1.0.0';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml'};
const requests=[];
let browser,host,remote,success=false;
function run(cwd,args,env={}){
  const r=spawnSync(process.execPath,[pnpm,...args],{cwd,encoding:'utf8',env:{...process.env,...env}});
  if(r.status!==0)throw Error([args.join(' '),r.stdout,r.stderr].join('\n'));
  return r.stdout;
}
async function hashTree(dir,base=dir){
  const result={};
  for(const file of (await readdir(dir,{withFileTypes:true})).sort((a,b)=>a.name.localeCompare(b.name))){
    const full=path.join(dir,file.name);
    if(file.isDirectory())Object.assign(result,await hashTree(full,base));
    else if(file.isFile())result[path.relative(base,full)]=createHash('sha256').update(await readFile(full)).digest('hex');
  }
  return result;
}
const listen=async(server)=>{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));return 'http://127.0.0.1:'+server.address().port;
};
async function content(req,res,dir,fallback){
  const u=new URL(req.url,'http://127.0.0.1'),file=path.join(dir,u.pathname==='/'?'index.html':u.pathname);
  try{const bytes=await readFile(file);res.setHeader('content-type',mime[path.extname(file)]||'application/octet-stream');res.end(bytes);}
  catch{if(fallback){res.setHeader('content-type','text/html');res.end(await readFile(path.join(dir,'index.html')));}else res.writeHead(404).end('not found');}
}
try{
  const before=await hashTree(hostDir);
  remote=http.createServer(async(req,res)=>{
    requests.push(req.url);res.setHeader('Access-Control-Allow-Origin','*');
    if(req.url==='/bad-manifest.json'){
      const manifest=JSON.parse(await readFile(path.join(pluginDir,'manifest.json'),'utf8'));
      res.setHeader('Content-Type','application/json');res.end(JSON.stringify({...manifest,sdkRange:'^99.0.0'}));return;
    }
    await content(req,res,pluginDir,false);
  });
  const remoteOrigin=await listen(remote);
  run(repo,['scaffold:plugin','--dir',app,'--id',id,'--version',version,'--title','Foundation GIS']);
  const install=['install','--prefer-offline'];
  if(process.env.NDS_TEST_PNPM_STORE)install.push('--store-dir',process.env.NDS_TEST_PNPM_STORE);
  run(app,install);
  run(app,['install','--frozen-lockfile','--offline',...(process.env.NDS_TEST_PNPM_STORE?['--store-dir',process.env.NDS_TEST_PNPM_STORE]:[])]);
  const vendor=path.join(app,'vendor/plugin-sdk');
  assert.ok((await readdir(vendor)).includes('dist'));assert.ok(!(await readdir(vendor)).includes('src'));
  const installed=await realpath(path.join(app,'node_modules/@nds/plugin-sdk'));
  assert.ok((await readdir(installed)).includes('dist')&&!(await readdir(installed)).includes('src'));
  run(app,['typecheck']);run(app,['build'],{NDS_PLUGIN_BASE:remoteOrigin+'/'});
  const manifest=JSON.parse(await readFile(path.join(pluginDir,'manifest.json'),'utf8'));
  assert.equal(manifest.id,id);assert.equal(manifest.version,version);assert.equal(manifest.sdkRange,'^3.0.0');
  assert.equal(manifest.remoteName,'foundation_gis__v1_0_0');
  assert.equal(manifest.integrity,'sha256-'+createHash('sha256').update(await readFile(path.join(pluginDir,'remoteEntry.js'))).digest('base64'));
  let hostOrigin;
  host=http.createServer(async(req,res)=>{
    if(req.url==='/config.js'){
      res.setHeader('Content-Type','application/javascript');
      res.end('window.__NDS_CFG__='+JSON.stringify({requestDemo:false,origins:[{tag:'api',baseURL:hostOrigin+'/api/'}],allowedPluginOrigins:[hostOrigin,remoteOrigin],hostCapabilities:[],assetPolicy:{mode:'local'}})+';');return;
    }
    await content(req,res,hostDir,true);
  });
  hostOrigin=await listen(host);
  browser=await launchBrowser();const page=await browser.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(hostOrigin+'/',{waitUntil:'networkidle'});
  await page.getByTestId('dashboard-base-page').waitFor();
  const reject=await page.evaluate(async url=>{try{await window.__NDS_PLUGIN_HOST__.loadRemoteManifest(url);return '';}catch(e){return e.message;}},remoteOrigin+'/bad-manifest.json');
  assert.match(reject,/Incompatible sdkRange/);
  assert.equal(requests.filter(u=>u?.includes('remoteEntry.js')).length,0);
  const loaded=await page.evaluate(async url=>{const r=await window.__NDS_PLUGIN_HOST__.loadRemoteManifest(url);return {id:r.instance.pluginId,version:r.instance.plugin.version};},remoteOrigin+'/manifest.json');
  assert.deepEqual(loaded,{id,version});
  await expandSideGroup(page,'plugins');await page.getByTestId('nav-item-'+id+'.view').click();
  await page.getByTestId(id+'-view').waitFor();assert.match(page.url(),new RegExp('/'+id+'/view$'));
  const action=await page.evaluate(async name=>window.__NDS_PLUGIN_HOST__.actions.requestAiAction(name,{echo:'SDK ABI'}),id+'.ping');
  assert.deepEqual(action.output,{pong:'SDK ABI'});
  const unloaded=await page.evaluate(id=>window.__NDS_PLUGIN_HOST__.unloadPlugin(id),id);
  assert.equal(unloaded.unloaded,true);await page.getByTestId('dashboard-base-page').waitFor();
  await expandSideGroup(page,'plugins');
  assert.equal(await page.getByTestId('nav-item-'+id+'.view').count(),0);
  assert.equal(await page.evaluate(id=>window.__NDS_PLUGIN_HOST__.activeMap.has(id),id),false);
  assert.deepEqual(await hashTree(hostDir),before,'host dist must remain unchanged');
  assert.deepEqual(errors,[]);
  success=true;
  console.log(JSON.stringify({browser:browser.version(),actualScaffold:true,initialAndFrozenInstall:true,compiledVendoredSdk:true,types:true,independentBuild:true,manifestIntegrity:true,incompatibleRangePreEntryRejected:true,remoteRoute:true,ping:true,activeUnload:true,hostFiles:Object.keys(before).length,hostBytesUnchanged:true,requests,pageErrors:errors},null,2));
}finally{
  if(browser)await browser.close();if(host)await new Promise(r=>host.close(r));if(remote)await new Promise(r=>remote.close(r));
  if(success||!process.env.NDS_KEEP_FAILED_CONSUMER)await rm(work,{recursive:true,force:true});else console.log('Failed generated fixture retained',work);
}
