import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, readFile, readdir, realpath, writeFile, rm, copyFile } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import http from 'node:http';
import { createHash } from 'node:crypto';
import { launchBrowser } from './browser-launch.mjs';
import { expandSideGroup } from './admin-navigation.mjs';

const repo=process.cwd(), pnpm=process.env.npm_execpath;
assert.ok(pnpm,'Run through pnpm test:theme:nds:pack');
function run(cwd,args){
  const r=spawnSync(process.execPath,[pnpm,...args],{cwd,encoding:'utf8',stdio:'pipe'});
  if(r.status!==0)throw new Error([args.join(' '),r.stdout,r.stderr,r.error].join('\n'));
  return r.stdout;
}
const work=await mkdtemp(path.join(os.tmpdir(),'nds-packed-consumer-'));
const app=path.join(work,'nds app');
let browser,server;
try{
  const provided=process.env.NDS_PACKED_CANDIDATE;
  const manifest=provided?JSON.parse(await readFile(path.join(provided,'compatibility.json'),'utf8')):undefined;
  const packages=manifest?manifest.packages.map(p=>p.name.slice('@nds/'.length)):['theme-core','theme-runtime','theme-studio','shell','plugin-sdk','platform-runtime'];
  const digest=async file=>createHash('sha256').update(await readFile(file)).digest('hex');
  if(manifest){
    for(const p of manifest.packages){
      const source=path.join(provided,p.archive);
      assert.equal(await digest(source),p.sha256);
      await copyFile(source,path.join(work,p.archive));
    }
  }else for(const name of packages)run(repo,['--filter','@nds/'+name,'pack','--pack-destination',work]);
  run(repo,['scaffold:app','--dir',app,'--name','packed-nds','--base-path','/portal/','--product-kind','hybrid']);
  const files=await readdir(work);
  const pkg=JSON.parse(await readFile(path.join(app,'package.json'),'utf8'));
  const overrides={};
  // Replace the complete theme and Shell workspace sources with actual candidate archives in this disposable consumer.
  for(const name of packages){
    const file=files.find(f=>f.startsWith('nds-'+name+'-')&&f.endsWith('.tgz'));
    assert.ok(file);const dep='@nds/'+name;
    pkg.dependencies[dep]=overrides[dep]='file:../'+file;
    await rm(path.join(app,'packages',name),{recursive:true,force:!!manifest});
  }
  pkg.pnpm={...pkg.pnpm,overrides:{...pkg.pnpm?.overrides,...overrides}};
  if(manifest)Object.assign(pkg.devDependencies,{'@unocss/core':'66.7.0','@unocss/preset-mini':'66.7.0','magic-string':'0.30.21','unconfig':'7.5.0'});
  delete pkg.scripts['packages:build'];
  for(const [k,v] of Object.entries(pkg.scripts))pkg.scripts[k]=v.replace(/^pnpm packages:build && /,'');
  await writeFile(path.join(app,'package.json'),JSON.stringify(pkg,null,2));
  const install=['install','--prefer-offline'];
  if(process.env.NDS_TEST_PNPM_STORE)install.push('--store-dir',process.env.NDS_TEST_PNPM_STORE);
  run(app,install);
  if(manifest){
    const frozen=['install','--frozen-lockfile','--offline'];if(process.env.NDS_TEST_PNPM_STORE)frozen.push('--store-dir',process.env.NDS_TEST_PNPM_STORE);
    run(app,frozen);
    await writeFile(path.join(app,'src','candidate-package-typecheck.ts'), `import { jsonClone } from '@nds/utils'; import { useBoolean } from '@nds/hooks'; import { presetSoybeanAdmin } from '@nds/uno-preset'; export const probe = [jsonClone({a:1}),useBoolean(false).bool,presetSoybeanAdmin()];`);
    const check=spawnSync(process.execPath,['--input-type=module','-e',`import assert from 'node:assert/strict'; import { jsonClone } from '@nds/utils'; import { useBoolean } from '@nds/hooks'; import { presetSoybeanAdmin } from '@nds/uno-preset'; import {createGenerator} from '@unocss/core'; import {presetMini} from '@unocss/preset-mini'; assert.deepEqual(jsonClone({a:1}),{a:1}); const b=useBoolean(); b.toggle();assert.equal(b.bool.value,true);const u=await createGenerator({presets:[presetMini(),presetSoybeanAdmin()]});assert.match((await u.generate('flex-center')).css,/justify-content:center/);`],{cwd:app,encoding:'utf8'});
    assert.equal(check.status,0,check.stdout+'\n'+check.stderr);
  }
  for(const name of packages){
    const installed=await realpath(path.join(app,'node_modules/@nds/'+name));
    assert.ok(installed.startsWith(app+path.sep+'node_modules'+path.sep));
    assert.ok(!(await readdir(installed)).includes('src') || name==='theme-core','Studio, Runtime and Shell must not resolve to source');
    assert.ok((await readdir(installed)).includes('dist'));
    if(manifest){
      const expected=manifest.packages.find(p=>p.name==='@nds/'+name);
      assert.equal(JSON.parse(await readFile(path.join(installed,'package.json'),'utf8')).version,expected.version);
    }
  }
  run(app,['typecheck']);run(app,['build']);
  const root=path.join(app,'dist/spa');
  const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml'};
  server=http.createServer(async(req,res)=>{
    const u=new URL(req.url,'http://127.0.0.1');
    const file=path.join(root,u.pathname.replace(/^\/portal\//,'')||'index.html');
    try{const bytes=await readFile(file);res.setHeader('content-type',mime[path.extname(file)]||'application/octet-stream');res.end(bytes);}
    catch{res.setHeader('content-type','text/html');res.end(await readFile(path.join(root,'index.html')));}
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  browser=await launchBrowser();
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  const errors=[],requests=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>requests.push(r.url()));
  const base='http://127.0.0.1:'+server.address().port+'/portal/';
  await page.goto(base,{waitUntil:'networkidle'});
  await page.getByTestId('dashboard-base-page').waitFor();
  assert.match(page.url(),/\/portal\/dashboard\/base$/);
  await expandSideGroup(page,'workspace');
  await page.getByTestId('nav-item-workspace-detail').click();
  await page.getByTestId('workspace-detail-page').waitFor();
  assert.match(page.url(),/\/portal\/workspace\/detail\/42$/);
  await expandSideGroup(page,'dashboard');
  await page.getByTestId('nav-item-dashboard-base').click();
  await page.getByTestId('dashboard-base-page').waitFor();
  assert.match(page.url(),/\/portal\/dashboard\/base$/);
  await page.getByTestId('studio-preset-open').click();
  await page.getByTestId('studio-preset-tencent-cloud').click();
  await page.getByTestId('theme-studio').waitFor();
  await page.getByTestId('studio-save').click();
  await page.getByTestId('theme-studio').waitFor({state:'detached'});
  await page.reload({waitUntil:'networkidle'});
  await page.getByTestId('dashboard-base-page').waitFor();
  assert.equal(await page.evaluate(()=>window.__NDS_LAYOUT_STORE__.brandTheme),'#006EFF');
  await page.getByTestId('goto-screen-btn').click();
  await page.getByTestId('screen-shell').waitFor();
  assert.match(page.url(),/\/portal\/screen\/command$/);
  assert.equal(await page.evaluate(()=>document.documentElement.getAttribute('theme-mode')),'dark');
  assert.equal(await page.evaluate(()=>document.querySelector('#nds-theme-stylesheet')?.textContent),'');
  await page.getByTestId('screen-back-admin').click();
  await page.getByTestId('dashboard-base-page').waitFor();
  assert.equal(await page.evaluate(()=>window.__NDS_LAYOUT_STORE__.brandTheme),'#006EFF');
  assert.ok(requests.some(u=>u.endsWith('/portal/config.js')));
  assert.deepEqual(errors,[]);
  if(manifest)for(const p of manifest.packages){
    assert.equal(await digest(path.join(provided,p.archive)),p.sha256);
    assert.equal(await digest(path.join(work,p.archive)),p.sha256);
  }
  console.log(JSON.stringify({browser:browser.version(),archives:packages.length,providedCandidate:!!manifest,candidateSource:manifest?.sourceCommit,frozenReinstall:!!manifest,nativeFoundation:!!manifest,actualNdsConsumer:true,installedDistOnly:true,types:true,build:true,portal:true,packedShellNavigation:true,saveReload:true,screenRoundTrip:true,pageErrors:errors}));
}finally{
  if(browser)await browser.close();
  if(server)await new Promise(resolve=>server.close(resolve));
  await rm(work,{recursive:true,force:true});
}
