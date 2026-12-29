import { copyCandidateArchive } from './e2e/candidate-archive.mjs';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, mkdir, readFile, readdir, writeFile, realpath, rm } from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import os from 'node:os';
import { launchBrowser } from './browser-launch.mjs';
import { expect } from '@playwright/test';

const repo=process.cwd(),pnpm=process.env.npm_execpath;
assert.ok(pnpm,'Run pnpm test:platform:pack');
const work=await mkdtemp(path.join(os.tmpdir(),'nds-platform-consumer-'));
const host=path.join(work,'independent host'),remote=path.join(work,'generated remote');
const id='plain-remote',version='1.0.0';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml'};
let browser,hostServer,remoteServer,success=false;
function run(cwd,args,env={}){
  const r=spawnSync(process.execPath,[pnpm,...args],{cwd,encoding:'utf8',env:{...process.env,...env}});
  if(r.status!==0)throw Error([args.join(' '),r.stdout,r.stderr].join('\n'));
  return r.stdout;
}
const store=process.env.NDS_TEST_PNPM_STORE;
const install=(dir,firstFrozen=false)=>{
  run(dir,['install',...(firstFrozen?['--frozen-lockfile']:[]),'--prefer-offline',...(store?['--store-dir',store]:[])]);
  run(dir,['install','--frozen-lockfile','--offline',...(store?['--store-dir',store]:[])]);
};
async function serve(dir,portal=false,cors=false){
  const server=http.createServer(async(req,res)=>{
    if(cors)res.setHeader('Access-Control-Allow-Origin','*');
    const url=new URL(req.url,'http://127.0.0.1');
    const p=portal?url.pathname.replace(/^\/portal\//,''):url.pathname.replace(/^\//,'');
    const file=path.join(dir,p||'index.html');
    try{const bytes=await readFile(file);res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');res.end(bytes);}
    catch{if(portal){res.setHeader('Content-Type','text/html');res.end(await readFile(path.join(dir,'index.html')));}else res.writeHead(404).end('Not found');}
  });
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  return{server,origin:'http://127.0.0.1:'+server.address().port};
}
try {
  if(!copyCandidateArchive('@nds/plugin-sdk',work))run(repo,['--filter','@nds/plugin-sdk','pack','--pack-destination',work]);
  if(!copyCandidateArchive('@nds/platform-runtime',work))run(repo,['--filter','@nds/platform-runtime','pack','--pack-destination',work]);
  const archives=await readdir(work);
  const sdk=archives.find(f=>f.startsWith('nds-plugin-sdk-')&&f.endsWith('.tgz'));
  const platform=archives.find(f=>f.startsWith('nds-platform-runtime-')&&f.endsWith('.tgz'));
  assert.ok(sdk&&platform);
  await mkdir(host);
  const remoteService=await serve(path.join(remote,'dist'),false,true);
  remoteServer=remoteService.server;
  run(repo,['scaffold:plugin','--dir',remote,'--id',id,'--version',version,'--title','Independent Remote']);
  // Test-only instrumentation of the actual generated app, never changes template/host production.
  const remoteEntry=path.join(remote,'src/index.ts');
  const original=await readFile(remoteEntry,'utf8');
  const instrumented=original.replace('defineComponent, h','defineComponent, h, ref').replace('import { defineNdsPlugin }','import { defineNdsPlugin, SDK_RUNTIME_IDENTITY }')
    .replace("import { pingAction } from './actions';","import { pingAction } from './actions';\nimport { createPinia } from 'pinia';\nimport { createRouter } from 'vue-router';\nimport TDesign from 'tdesign-vue-next';")
    .replace("  actions: [pingAction]","  install(ctx) {\n    const w=window as unknown as Record<string, unknown>;\n    w.__PLATFORM_REMOTE_PROOF__={sdk:SDK_RUNTIME_IDENTITY,vue:ref,pinia:createPinia,router:createRouter,tdesign:TDesign,actualPinia:ctx.pinia};\n    ctx.onDispose(()=>delete w.__PLATFORM_REMOTE_PROOF__);\n  },\n  actions: [pingAction]");
  assert.notEqual(instrumented,original);
  await writeFile(remoteEntry,instrumented);
  const expectedLock=await readFile(path.join(process.env.NDS_PACKAGE_CANDIDATE,'plugin.pnpm-lock.yaml'));
  assert.deepEqual(await readFile(path.join(remote,'pnpm-lock.yaml')),expectedLock);
  install(remote,true);assert.deepEqual(await readFile(path.join(remote,'pnpm-lock.yaml')),expectedLock);
  console.log(run(repo,['exec','node','tests/scaffold-installed-lock.mjs','plugin',remote]));
  run(remote,['typecheck']);run(remote,['build'],{NDS_PLUGIN_BASE:remoteService.origin+'/'});

  await writeFile(path.join(host,'package.json'),JSON.stringify({
    name:'plain-platform-host',version:'1.0.0',private:true,type:'module',
    dependencies:{'@nds/plugin-sdk':'file:../'+sdk,'@nds/platform-runtime':'file:../'+platform,'@module-federation/runtime':'2.9.7',vue:'3.5.34',pinia:'3.0.4','vue-router':'5.0.7','tdesign-vue-next':'1.21.1',zod:'3.24.4'},
    devDependencies:{vite:'8.3.4',typescript:'6.0.3','@module-federation/vite':'1.26.1'},
    pnpm:{onlyBuiltDependencies:['esbuild','lightningcss','rolldown']}
  }));
  await writeFile(path.join(host,'.npmrc'),'node-linker=isolated\nhoist=false\nshamefully-hoist=false\nauto-install-peers=false\n');
  await writeFile(path.join(host,'index.html'),'<html><body><div id="app"></div><script type="module" src="/main.ts"></script></body></html>');
  await writeFile(path.join(host,'tsconfig.json'),JSON.stringify({compilerOptions:{target:'ES2022',module:'ESNext',moduleResolution:'Bundler',lib:['DOM','ES2022'],types:[],strict:true,skipLibCheck:false,noEmit:true},include:['main.ts']}));
  await writeFile(path.join(host,'vite.config.ts'),`import {defineConfig} from 'vite';import {federation} from '@module-federation/vite';
    export default defineConfig({base:'/portal/',plugins:[federation({name:'plain_nds_host',dts:false,manifest:false,remotes:{},shared:{
      vue:{singleton:true,requiredVersion:'^3.5.0'},pinia:{singleton:true,requiredVersion:'^3.0.0'},
      'vue-router':{singleton:true,requiredVersion:'^5.0.0'},'tdesign-vue-next':{singleton:true,requiredVersion:'^1.21.0'},
      '@nds/plugin-sdk':{singleton:true,requiredVersion:'^3.0.0'}
    }})],build:{target:'es2022'}});`);
  const hostSource=`import {createApp,h,ref} from 'vue';import {createPinia} from 'pinia';import {createRouter,createWebHistory,RouterView} from 'vue-router';
    import TDesign from 'tdesign-vue-next';import {z} from 'zod';
    import {defineNdsPlugin,SDK_RUNTIME_IDENTITY} from '@nds/plugin-sdk';import {createPluginHost} from '@nds/platform-runtime';
    const page=(id:string)=>({render:()=>h('div',{'data-testid':id},id)});
    const router=createRouter({history:createWebHistory('/portal/'),routes:[{path:'/',redirect:'/home'},{path:'/home',name:'external-home',component:page('external-home')}]});
    const app=createApp({render:()=>h('main',[h('button',{'data-testid':'go-static',onClick:()=>router.push('/local/view')},'Local'),h('button',{'data-testid':'go-remote',onClick:()=>router.push('/plain-remote/view')},'Remote'),h(RouterView)])});
    const pinia=createPinia();app.use(pinia).use(router).use(TDesign);
    const permissions=ref(['plain:write']),assistant=ref(''),cleanup=ref(0),executed=ref(0);
    const w=window as unknown as Record<string,unknown>;
    const host=createPluginHost({app,router,pinia,getShell:()=> 'screen',getThemeMode:()=> 'dark',getPermissions:()=>permissions.value,
      getCurrentUserId:()=> 'fixture-user',getFallbackRoute:()=>({name:'external-home'}),
      getServiceClient:service=>({service}),openAssistant:prompt=>{assistant.value=prompt||''},
      allowedOrigins:[__REMOTE_ORIGIN__],hostCapabilities:[]});
    const local=defineNdsPlugin({id:'plain-local',version:'1.0.0',mountPrefix:'/local',routes:[{path:'view',name:'local-view',component:page('local-view')}],
      install(ctx){ctx.ai.openAssistant('fixture-assistant');ctx.onDispose(()=>{cleanup.value++})},
      actions:[
        {name:'local.read',description:'Read test',risk:'read',inputSchema:z.object({}),outputSchema:z.object({mode:z.string(),theme:z.string(),service:z.unknown()}),
          handler(_input,ctx){return{mode:ctx.shell.current.value,theme:ctx.shell.themeMode.value,service:ctx.getRequestClient('synthetic')}}},
        {name:'local.write',description:'Synthetic gated write',risk:'dangerous',allowedCallers:['ai','user'],permissions:['plain:write'],inputSchema:z.object({x:z.number()}),outputSchema:z.number(),
          handler(){executed.value++;return executed.value}}
      ]});
    await host.installBatch([local]);
    await router.isReady();app.mount('#app');
    w.__PLATFORM_HOST__=host;w.__PLATFORM_ROUTER__=router;
    w.__PLATFORM_HOST_PROOF__={sdk:SDK_RUNTIME_IDENTITY,vue:ref,pinia:createPinia,router:createRouter,tdesign:TDesign,actualPinia:pinia};
    w.__PLATFORM_STATE__={permissions,assistant,cleanup,executed};
  `;
  await writeFile(path.join(host,'main.ts'),hostSource.replace('__REMOTE_ORIGIN__',JSON.stringify(remoteService.origin)));
  install(host);
  const installed=await realpath(path.join(host,'node_modules/@nds/platform-runtime'));
  assert.ok((await readdir(installed)).includes('dist')&&!(await readdir(installed)).includes('src'));
  let uiStrictDiagnostics=[];
  try{run(host,['exec','tsc','-p','tsconfig.json']);}catch(e){
    const messages=String(e).split('\n').filter(line=>/error TS\d+:/.test(line));
    assert.ok(messages.length>0&&messages.every(line=>/tdesign-vue-next@1\.21\.1|tdesign-icons-vue-next@0\.4\.12/.test(line)),messages.join('\n'));
    uiStrictDiagnostics=messages;console.log('Pinned UI library strict declaration diagnostics',messages.length);
  }
  assert.ok(uiStrictDiagnostics.length>0,'Review and remove the pinned UI upstream declaration exception when fixed');
  const tsconfig=JSON.parse(await readFile(path.join(host,'tsconfig.json'),'utf8'));tsconfig.compilerOptions.skipLibCheck=true;
  await writeFile(path.join(host,'tsconfig.json'),JSON.stringify(tsconfig));
  run(host,['exec','tsc','-p','tsconfig.json']);run(host,['exec','vite','build']);
  const hostService=await serve(path.join(host,'dist'),true);hostServer=hostService.server;
  browser=await launchBrowser();const page=await browser.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(hostService.origin+'/portal/',{waitUntil:'networkidle'});
  await page.getByTestId('external-home').waitFor();
  await page.getByTestId('go-static').click();await page.getByTestId('local-view').waitFor();
  const local=await page.evaluate(async()=>{
    const h=window.__PLATFORM_HOST__,s=window.__PLATFORM_STATE__;
    const action=await h.actions.requestAiAction('local.read',{});
    const ticket=await h.actions.requestAiAction('local.write',{x:1});
    const before=s.executed.value;
    s.permissions.value=[];
    let denied='';try{await h.actions.confirmAndExecute(ticket.ticket.ticketId,{action:'local.write',input:{x:1}})}catch(e){denied=e.message;}
    s.permissions.value=['plain:write'];
    const valid=await h.actions.requestAiAction('local.write',{x:1});
    const out=await h.actions.confirmAndExecute(valid.ticket.ticketId,{action:'local.write',input:{x:1}});
    let replay='';try{await h.actions.confirmAndExecute(valid.ticket.ticketId,{action:'local.write',input:{x:1}})}catch(e){replay=e.message;}
    return{action:action.output,assistant:s.assistant.value,before,denied,out,replay,after:s.executed.value};
  });
  assert.deepEqual(local.action,{mode:'screen',theme:'dark',service:{service:'synthetic'}});
  assert.equal(local.assistant,'fixture-assistant');assert.equal(local.before,0);assert.match(local.denied,/Missing permissions/);assert.equal(local.out,1);assert.match(local.replay,/already consumed/);assert.equal(local.after,1);
  const rollback=await page.evaluate(async()=>{
    const h=window.__PLATFORM_HOST__,router=window.__PLATFORM_ROUTER__;
    let error='';try{await h.installPlugin({id:'plain-local',version:'1.1.0',routes:[{path:'/new',name:'new-view',component:{render:()=>null}},{path:'/:broken(',name:'broken-view',component:{render:()=>null}}]});}catch(e){error=e.message;}
    return{error,version:h.activeMap.get('plain-local').version,oldRoute:router.hasRoute('local-view'),newRoute:router.hasRoute('new-view'),oldAction:h.actions.hasAction('local.read')};
  });
  assert.ok(rollback.error);assert.deepEqual([rollback.version,rollback.oldRoute,rollback.newRoute,rollback.oldAction],['1.0.0',true,false,true]);

  const remoteResult=await page.evaluate(async manifest=>{
    const h=window.__PLATFORM_HOST__;const result=await h.loadRemoteManifest(manifest),a=window.__PLATFORM_HOST_PROOF__,b=window.__PLATFORM_REMOTE_PROOF__;
    return{id:result.instance.pluginId,shared:Object.fromEntries(Object.keys(a).map(key=>[key,a[key]===b[key]]))};
  },remoteService.origin+'/manifest.json');
  assert.equal(remoteResult.id,id);
  assert.deepEqual(remoteResult.shared,{sdk:true,vue:true,pinia:true,router:true,tdesign:true,actualPinia:true});
  await page.getByTestId('go-remote').click();await page.getByTestId(id+'-view').waitFor();
  await expect(page).toHaveURL(hostService.origin+'/portal/'+id+'/view');
  const ping=await page.evaluate(name=>window.__PLATFORM_HOST__.actions.requestAiAction(name,{echo:'independent'}),id+'.ping');
  assert.deepEqual(ping.output,{pong:'independent'});
  const unloaded=await page.evaluate(id=>window.__PLATFORM_HOST__.unloadPlugin(id),id);
  assert.equal(unloaded.unloaded,true);await page.getByTestId('external-home').waitFor();
  assert.equal(await page.evaluate(()=>window.__PLATFORM_REMOTE_PROOF__===undefined),true);
  await page.evaluate(()=>window.__PLATFORM_HOST__.disposeAll());
  assert.deepEqual(await page.evaluate(()=>({active:window.__PLATFORM_HOST__.activeMap.size,actions:window.__PLATFORM_HOST__.actions.listActions(),cleanup:window.__PLATFORM_STATE__.cleanup.value})),{active:0,actions:[],cleanup:1});
  assert.deepEqual(errors,[]);
  for(const zodVersion of ['3.24.4','4.6.7']){
  const zod4=path.join(work,'platform zod '+zodVersion);await mkdir(zod4);
  await writeFile(path.join(zod4,'package.json'),JSON.stringify({name:'platform-zod-'+zodVersion,private:true,type:'module',
    dependencies:{'@nds/plugin-sdk':'file:../'+sdk,'@nds/platform-runtime':'file:../'+platform,'@module-federation/runtime':'2.9.7',vue:'3.5.34',pinia:'3.0.4','vue-router':'5.0.7',zod:zodVersion},devDependencies:{typescript:'6.0.3'}}));
  await writeFile(path.join(zod4,'.npmrc'),'node-linker=isolated\nhoist=false\nshamefully-hoist=false\nauto-install-peers=false\n');
  await writeFile(path.join(zod4,'tsconfig.json'),JSON.stringify({compilerOptions:{target:'ES2022',module:'NodeNext',moduleResolution:'NodeNext',lib:['DOM','ES2022'],types:[],strict:true,skipLibCheck:false,noEmit:true},include:['check.ts']}));
  await writeFile(path.join(zod4,'check.ts'),`import {createActionDispatcher} from '@nds/platform-runtime';import {createMockPluginContext} from '@nds/plugin-sdk/testing';import {z} from 'zod';
    const dispatcher=createActionDispatcher();const mock=createMockPluginContext();
    dispatcher.registerAction({name:'test.read',description:'test',risk:'read',inputSchema:z.object({}),outputSchema:z.number(),handler:()=>3},'test','test1',mock.ctx);
    const result:Promise<number>=dispatcher.dispatchDynamic('test.read',{},z.number());void result;
    // @ts-expect-error mismatched output schema
    dispatcher.dispatchDynamic<string>('test.read',{},z.number());`);
  install(zod4);run(zod4,['exec','tsc','-p','tsconfig.json']);
  for(const runtime of [process.execPath,...(process.env.NDS_NODE24?[process.env.NDS_NODE24]:[])]){
    const node=spawnSync(runtime,['--input-type=module','-e',`import assert from 'node:assert/strict';import {z} from 'zod';import {createActionDispatcher} from '@nds/platform-runtime';import {createMockPluginContext} from '@nds/plugin-sdk/testing';
      const d=createActionDispatcher(),m=createMockPluginContext();d.registerAction({name:'test.read',description:'test',risk:'read',inputSchema:z.object({}),outputSchema:z.number(),handler:()=>3},'test','test1',m.ctx);assert.equal(await d.dispatchDynamic('test.read',{},z.number()),3);console.log(process.version);`],{cwd:zod4,encoding:'utf8'});
    assert.equal(node.status,0,node.stderr);console.log('Actual native Platform',zodVersion,node.stdout.trim());
  }
  }
  success=true;console.log(JSON.stringify({browser:browser.version(),actualArchives:2,ordinaryVueHost:true,noQuasarShellOrAE:true,platformStrictTypesZod3And4:true,uiConsumerTypes:true,upstreamUiStrictDiagnosticCount:uiStrictDiagnostics.length,portal:true,staticRoute:true,hostAdapters:true,confirmation:true,revocation:true,replayDenied:true,rollbackPreserved:true,actualGeneratedRemote:true,shared:remoteResult.shared,remotePing:true,activeUnload:true,disposeAll:true,zod3And4NativeAndTypes:true,node24:!!process.env.NDS_NODE24,pageErrors:errors},null,2));
}finally{
  if(browser)await browser.close();if(hostServer)await new Promise(r=>hostServer.close(r));if(remoteServer)await new Promise(r=>remoteServer.close(r));
  if(success||!process.env.NDS_KEEP_FAILED_CONSUMER)await rm(work,{recursive:true,force:true});else console.log('Failed platform fixture retained',work);
}
