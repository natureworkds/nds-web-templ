import { parseArchiveListing } from '../scripts/release-policy.mjs';
import { copyCandidateArchive } from './e2e/candidate-archive.mjs';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, mkdir, readFile, readdir, writeFile, realpath, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { launchBrowser } from './browser-launch.mjs';
import { expect } from '@playwright/test';

const repo=process.cwd(),pnpm=process.env.npm_execpath;
assert.ok(pnpm,'Run pnpm test:foundation:pack');
const names=['utils','hooks','uno-preset','scripts','plugin-sdk'];
const work=await mkdtemp(path.join(os.tmpdir(),'nds-foundation-consumers-'));
let browser,success=false;
function command(cwd,cmd,args){
  return spawnSync(cmd,args,{cwd,encoding:'utf8',stdio:'pipe'});
}
function checked(cwd,cmd,args){
  const r=command(cwd,cmd,args);
  if(r.status!==0)throw new Error([cmd,args.join(' '),r.stdout,r.stderr,r.error].join('\n'));
  return r.stdout;
}
const run=(cwd,args)=>checked(cwd,process.execPath,[pnpm,...args]);
const native=(cwd,args)=>checked(cwd,process.execPath,args);
const archiveFiles={},results=[];
async function consumer(name,suffix,dependencies={},devDependencies={}){
  const dir=path.join(work,name+' '+suffix);
  await mkdir(dir);
  const pkg={name:'consumer-'+name+'-'+suffix,private:true,type:'module',dependencies:{['@nds/'+name]:'file:../'+archiveFiles[name],...dependencies},devDependencies};
  await writeFile(path.join(dir,'package.json'),JSON.stringify(pkg,null,2));
  await writeFile(path.join(dir,'.npmrc'),'node-linker=isolated\nhoist=false\nshamefully-hoist=false\nauto-install-peers=false\n');
  const args=['install','--prefer-offline','--ignore-scripts'];
  if(process.env.NDS_TEST_PNPM_STORE)args.push('--store-dir',process.env.NDS_TEST_PNPM_STORE);
  run(dir,args);
  run(dir,['install','--frozen-lockfile','--offline','--ignore-scripts',...(process.env.NDS_TEST_PNPM_STORE?['--store-dir',process.env.NDS_TEST_PNPM_STORE]:[])]);
  const installed=await realpath(path.join(dir,'node_modules/@nds/'+name));
  assert.ok(installed.startsWith(path.join(dir,'node_modules')+path.sep),installed);
  const files=await readdir(installed);assert.ok(files.includes('dist')&&!files.includes('src'),name);
  return dir;
}
async function typecheck(dir,source,skipLibCheck=false){
  await writeFile(path.join(dir,'check.ts'),source);
  await writeFile(path.join(dir,'tsconfig.json'),JSON.stringify({compilerOptions:{target:'ES2022',module:'NodeNext',moduleResolution:'NodeNext',lib:['ES2022','DOM'],types:[],strict:true,skipLibCheck,noEmit:true},include:['check.ts']}));
  run(dir,['exec','tsc','-p','tsconfig.json']);
}
async function web(dir,source,verify){
  await writeFile(path.join(dir,'index.html'),'<html><body><div id="app"></div><script type="module" src="/main.ts"></script></body></html>');
  await writeFile(path.join(dir,'main.ts'),source);
  run(dir,['exec','vite','build','--base','/portal/']);
  const root=path.join(dir,'dist');
  const server=http.createServer(async(req,res)=>{
    const pathname=new URL(req.url,'http://127.0.0.1').pathname.replace(/^\/portal\//,'');
    const file=path.join(root,pathname||'index.html');
    try{const content=await readFile(file);res.setHeader('content-type',path.extname(file)==='.js'?'text/javascript':'text/html');res.end(content);}
    catch{res.setHeader('content-type','text/html');res.end(await readFile(path.join(root,'index.html')));}
  });
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const page=await browser.newPage({viewport:{width:900,height:600}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  try{
    await page.goto('http://127.0.0.1:'+server.address().port+'/portal/',{waitUntil:'networkidle'});
    await verify(page);assert.deepEqual(errors,[]);
  }finally{await page.close();await new Promise(r=>server.close(r));}
}
try{
  for(const n of names){
    if(!copyCandidateArchive('@nds/'+n,work))run(repo,['--filter','@nds/'+n,'pack','--pack-destination',work]);
    const archive=(await readdir(work)).find(f=>f.startsWith('nds-'+n+'-')&&f.endsWith('.tgz'));
    assert.ok(archive,n);archiveFiles[n]=archive;
    const files=parseArchiveListing(checked(work,'tar',['-tzf',archive]));
    assert.ok(files.every(f=>/^package\/(?:dist\/|package\.json$|README\.md$|LICENSE$|bin\.mjs$)/.test(f)),n+' package whitelist');
    assert.ok(files.some(f=>f.endsWith('.d.ts'))&&files.some(f=>f.endsWith('.js')));
    assert.ok(files.includes('package/LICENSE'),n);
    console.log('Actual archive',n,files.length);
  }
  browser=await launchBrowser();
  const ts={typescript:'6.0.3'},vite={...ts,vite:'8.3.4'};
  const utils=await consumer('utils','native',{},vite);
  const utilNode=`import assert from 'node:assert/strict';import {Crypto,nanoid,jsonClone,createStorage,createLocalforage} from '@nds/utils';
    assert.equal(typeof window,'undefined');const crypt=new Crypto('synthetic-only');assert.deepEqual(crypt.decrypt(crypt.encrypt({a:1})),{a:1});
    const source={a:{b:2}},clone=jsonClone(source);clone.a.b=3;assert.equal(source.a.b,2);assert.equal(nanoid().length,21);
    assert.equal(typeof createStorage,'function');assert.equal(typeof createLocalforage,'function');console.log('Native utilities passed');`;
  console.log(native(utils,['--input-type=module','-e',utilNode]).trim());
  if(process.env.NDS_NODE24){const raw=checked(utils,process.env.NDS_NODE24,['--input-type=module','-e',utilNode]);console.log('Node24',raw.trim());}
  await typecheck(utils,`import {Crypto,createStorage,createLocalforage,nanoid,jsonClone} from '@nds/utils';
    const crypto=new Crypto<{x:number}>('demo');const x=crypto.decrypt(crypto.encrypt({x:1}));const n:number=x!.x;
    const storage=createStorage<{ok:boolean}>('local','fixture:');storage.set('ok',false);const ok:boolean|null=storage.get('ok');
    // @ts-expect-error invalid key
    storage.get('wrong');const lf=createLocalforage<{id:number}>('local');lf.setItem('id',1);const id:string=nanoid();const clone=jsonClone({n,id,ok});void clone;`);
  await web(utils,`import {createStorage,createLocalforage} from '@nds/utils';
    const s=createStorage<{n:number;ok:boolean}>('local','fixture:');s.set('n',0);s.set('ok',false);
    const ss=createStorage<{n:number}>('session','fixture:');ss.set('n',3);
    const lf=createLocalforage<{id:number}>('local');await lf.setItem('id',42);
    const el=document.querySelector('#app')!;el.textContent=JSON.stringify({n:s.get('n'),ok:s.get('ok'),session:ss.get('n'),id:await lf.getItem('id')});
    s.remove('n');s.remove('ok');ss.remove('n');await lf.removeItem('id');`,async page=>{
    await expect(page.locator('#app')).toHaveText('{"n":0,"ok":false,"session":3,"id":42}');
  });
  results.push({name:'utils',native:true,browserStorage:true,types:true,node24:!!process.env.NDS_NODE24});

  const hooks=await consumer('hooks','vue',{vue:'3.5.34','@vueuse/core':'14.3.0'},vite);
  assert.equal(existsSync(path.join(hooks,'node_modules/@nds/utils')),false,'hooks has no hidden utils dependency');
  await typecheck(hooks,`import {useBoolean,useTable,useSvgIconRender,type IconConfig} from '@nds/hooks';import {defineComponent} from 'vue';
    const b=useBoolean();b.setBool(true);const c:IconConfig={icon:'test',fontSize:16};useSvgIconRender(defineComponent({})).SvgIconVNode(c);
    const t=useTable<number[],number,string,false>({api:async()=>[1],transform:x=>x,columns:()=>[],getColumnChecks:()=>[],getColumns:x=>x,immediate:false});
    const v:number[]=t.data.value;void v;
    // @ts-expect-error
    b.setBool('true');`);
  await web(hooks,`import {createApp,h,isRef,onMounted,defineComponent} from 'vue';import {useBoolean,useLoading,useCountDown,useTable,useSvgIconRender} from '@nds/hooks';
    const app=createApp({setup(){const b=useBoolean(),l=useLoading(),timer=useCountDown(1);
      const table=useTable<number[],number,string,false>({api:async()=>[7],transform:x=>x,columns:()=>[],getColumnChecks:()=>[],getColumns:x=>x,immediate:false});
      const icon=useSvgIconRender(defineComponent({render:()=>h('span','icon')})).SvgIconVNode({icon:'demo',fontSize:16});
      if(!isRef(b.bool))throw Error('foreign Vue reactivity');onMounted(()=>void table.getData());
      return()=>h('div',[h('button',{id:'toggle',onClick:b.toggle},String(b.bool.value)),h('button',{id:'load',onClick:()=>l.startLoading()},String(l.loading.value)),h('button',{id:'timer',onClick:()=>timer.start()},String(timer.count.value)),h('span',{id:'data'},table.data.value.join(',')),h('span',{id:'icon'},icon?.()),h('button',{id:'unmount',onClick:()=>app.unmount()},'Unmount')]);
    }});app.mount('#app');`,async page=>{
    await expect(page.locator('#data')).toHaveText('7');await expect(page.locator('#icon')).toHaveText('icon');
    await page.locator('#toggle').click();await expect(page.locator('#toggle')).toHaveText('true');
    await page.locator('#load').click();await expect(page.locator('#load')).toHaveText('true');
    await page.locator('#timer').click();await expect(page.locator('#timer')).toHaveText('1');
    await expect(page.locator('#timer')).toHaveText('0');await page.locator('#timer').click();await page.locator('#unmount').click();
    await expect(page.locator('#timer')).toHaveCount(0);
  });
  results.push({name:'hooks',vue:true,reactivity:true,timer:true,table:true,types:true,noUtilsDependency:true});

  const uno=await consumer('uno-preset','css',{'@unocss/core':'66.7.0','@unocss/preset-mini':'66.7.0','magic-string':'0.30.21','unconfig':'7.5.0'},ts);
  const unoTypes=`import preset,{presetSoybeanAdmin} from '@nds/uno-preset';import type {Preset} from '@unocss/core';import type {Theme} from '@unocss/preset-mini';
    const p:Preset<Theme>=preset();console.log(p.name,presetSoybeanAdmin().name);
    // @ts-expect-error preset takes no arguments
    preset('invalid');`;
  // Upstream unconfig 7.5.0 emits an undefined Args declaration. Keep the exact
  // strict negative visible; only the known upstream diagnostic is tolerated.
  let upstreamStrict=false;
  try{await typecheck(uno,unoTypes);}catch(e){
    const messages=String(e).split('\n').filter(s=>/error TS\d+:/.test(s));
    assert.deepEqual(messages.length,1,messages.join('\n'));
    assert.match(messages[0],/unconfig@7\.5\.0.*TS2304: Cannot find name 'Args'/);
    console.log('Known upstream strict declaration error',messages[0]);upstreamStrict=true;
  }
  assert.equal(upstreamStrict,true,'Review and remove the pinned upstream exception when fixed');
  await typecheck(uno,unoTypes,true);
  console.log(native(uno,['--input-type=module','-e',`import assert from 'node:assert/strict';import {createGenerator} from '@unocss/core';import presetMini from '@unocss/preset-mini';import preset from '@nds/uno-preset';
    const u=await createGenerator({presets:[presetMini(),preset()]});const {css}=await u.generate('flex-center absolute-lt nowrap-hidden');assert.match(css,/display:flex/);assert.match(css,/justify-content:center/);assert.match(css,/position:absolute/);assert.match(css,/white-space:nowrap/);console.log(css);`]).trim());
  results.push({name:'uno-preset',actualCSS:true,consumerTypes:true,upstreamStrictException:'unconfig 7.5.0 TS2304 Args'});

  const scripts=await consumer('scripts','cli',{},ts);
  const help=run(scripts,['exec','sa','--help']);assert.match(help,/legacy whole-repository release/);
  const version=run(scripts,['exec','sa','--version']);assert.match(version,/2\.2\.0/);
  const module= native(scripts,['--input-type=module','-e',"import {setupCli} from '@nds/scripts';if(typeof setupCli!=='function')throw Error('missing setupCli');console.log('import without execution')"]);
  assert.equal(module.trim(),'import without execution');
  await typecheck(scripts,"import {setupCli} from '@nds/scripts';const run:()=>Promise<void>=setupCli;void run;");
  await mkdir(path.join(scripts,'nested'));await writeFile(path.join(scripts,'nested/package.json'),'{"name":"fixture","version":"0.0.1"}');
  checked(scripts,'git',['init','-q']);checked(scripts,'git',['config','user.name','Fixture']);checked(scripts,'git',['config','user.email','fixture@example.test']);
  checked(scripts,'git',['add','package.json','nested/package.json']);checked(scripts,'git',['commit','-qm','fixture']);
  const head=checked(scripts,'git',['rev-parse','HEAD']).trim(),before=await readFile(path.join(scripts,'package.json'),'utf8'),nested=await readFile(path.join(scripts,'nested/package.json'),'utf8');
  const blocked=command(scripts,process.execPath,[pnpm,'exec','sa','release','--push']);
  assert.notEqual(blocked.status,0);assert.match(blocked.stderr,/Legacy monorepo-wide release is disabled/);
  assert.equal(await readFile(path.join(scripts,'package.json'),'utf8'),before);assert.equal(await readFile(path.join(scripts,'nested/package.json'),'utf8'),nested);
  assert.equal(checked(scripts,'git',['rev-parse','HEAD']).trim(),head);assert.equal(checked(scripts,'git',['tag']).trim(),'');assert.equal(checked(scripts,'git',['remote','-v']).trim(),'');
  results.push({name:'scripts',nativeBin:true,help:true,version:true,types:true,noImportSideEffect:true,legacyReleaseBlocked:true,noGitOrVersionChange:true});

  for(const zod of ['3.24.4','4.6.7']){
    const sdk=await consumer('plugin-sdk','zod-'+zod,{vue:'3.5.34',pinia:'3.0.4','vue-router':'5.0.7',zod},ts);
    const guards=await readFile(path.join(repo,'packages/plugin-sdk/test/guard-examples.ts'),'utf8');
    await typecheck(sdk,guards);
    const sdkNode=`import assert from 'node:assert/strict';import {z} from 'zod';import {defineNdsPlugin,SDK_RUNTIME_IDENTITY,normalizeRemoteContainerName,VoidOutputSchema} from '@nds/plugin-sdk';import {createMockPluginContext} from '@nds/plugin-sdk/testing';
      const same=await import('@nds/plugin-sdk');assert.equal(same.SDK_RUNTIME_IDENTITY,SDK_RUNTIME_IDENTITY);assert.equal(SDK_RUNTIME_IDENTITY.sdkVersion,'3.0.0');assert.equal(normalizeRemoteContainerName('demo-map','1.0.0'),'demo_map__v1_0_0');
      const plugin={id:'fixture',version:'1.0.0',install(){}};assert.equal(defineNdsPlugin(plugin),plugin);assert.equal(VoidOutputSchema.parse(undefined),undefined);
      const mock=createMockPluginContext({shell:'screen',themeMode:'dark',onDispatch:()=>({count:2})});assert.equal(mock.ctx.shell.current.value,'screen');
      assert.deepEqual(await mock.ctx.actions.dispatchDynamic('custom',{},z.object({count:z.number()})),{count:2});let n=0;mock.ctx.onDispose(()=>n++);mock.disposeAll();assert.equal(n,1);console.log('SDK native passed');`;
    console.log(native(sdk,['--input-type=module','-e',sdkNode]).trim());
    if(process.env.NDS_NODE24)console.log('Node24',checked(sdk,process.env.NDS_NODE24,['--input-type=module','-e',sdkNode]).trim());
    results.push({name:'plugin-sdk',zod,native:true,types:true,positiveNegativeGuards:true,singleton:true,mock:true,node24:!!process.env.NDS_NODE24});
  }
  success=true;console.log(JSON.stringify({node:process.version,browser:browser.version(),archives:names.length,results},null,2));
}finally{if(browser)await browser.close();if(success||!process.env.NDS_KEEP_FAILED_CONSUMER)await rm(work,{recursive:true,force:true});else console.log('Failed fixture retained',work);}
