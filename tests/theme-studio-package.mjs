import { copyCandidateArchive } from './e2e/candidate-archive.mjs';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, readFile, readdir, writeFile, rm } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import http from 'node:http';
import { launchBrowser } from './browser-launch.mjs';

const repo=process.cwd(), pnpm=process.env.npm_execpath;
assert.ok(pnpm,'Run through pnpm test:theme:studio:pack');
function run(cwd,args){
  const r=spawnSync(process.execPath,[pnpm,...args],{cwd,encoding:'utf8',stdio:'pipe'});
  if(r.status!==0)throw new Error([args.join(' '),r.stdout,r.stderr,r.error].join('\n'));
  return r.stdout;
}
const app=await mkdtemp(path.join(os.tmpdir(),'nds-theme-studio-consumer-'));
let server, browser;
try{
  for(const name of ['core','runtime','studio'])if(!copyCandidateArchive('@nds/theme-'+name,app))run(repo,['--filter','@nds/theme-'+name,'pack','--pack-destination',app]);
  const files=await readdir(app), packs={};
  for(const name of ['core','runtime','studio']){
    const file=files.find(f=>f.startsWith('nds-theme-'+name+'-')&&f.endsWith('.tgz'));
    assert.ok(file);packs['@nds/theme-'+name]='file:./'+file;
  }
  await writeFile(path.join(app,'package.json'),JSON.stringify({
    name:'nds-studio-clean-consumer',private:true,type:'module',
    dependencies:{...packs,vue:'3.5.34','tdesign-vue-next':'1.21.1','tdesign-icons-vue-next':'0.4.12'},
    devDependencies:{vite:'8.3.4',typescript:'6.0.3','@types/node':'25.7.0'},
    pnpm:{overrides:{'@nds/theme-core':packs['@nds/theme-core'],'@nds/theme-runtime':packs['@nds/theme-runtime']}}
  }));
  const install=['install','--ignore-scripts','--prefer-offline'];
  if(process.env.NDS_TEST_PNPM_STORE)install.push('--store-dir',process.env.NDS_TEST_PNPM_STORE);
  run(app,install);
  const studio=path.join(app,'node_modules/@nds/theme-studio');
  const meta=JSON.parse(await readFile(path.join(studio,'package.json'),'utf8'));
  assert.deepEqual(meta.dependencies,{'@nds/theme-core':'1.0.0-rc.1','@nds/theme-runtime':'1.0.0-rc.1'});
  assert.ok(!(await readdir(studio)).includes('src'),'consumer must receive built dist, not SFC source');
  for(const file of ['dock.js','editor.js','dock.css','editor.css','dock.d.ts','editor.d.ts']){
    const contents=await readFile(path.join(studio,'dist',file),'utf8');assert.ok(contents.length>0,file);
    if(file.endsWith('.js'))assert.doesNotMatch(contents,/useLayoutStore|stores\/layout|from ["'](?:quasar|pinia|vue-router)["']/);
  }
  await writeFile(path.join(app,'index.html'),'<html lang="zh"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><div id="app"></div><script type="module" src="/main.ts"></script></body></html>');
  await writeFile(path.join(app,'main.ts'),`
    import {createApp, defineComponent, h, ref, reactive, watchEffect, onBeforeUnmount} from 'vue';
    import TDesign from 'tdesign-vue-next';
    import 'tdesign-vue-next/es/style/index.css';
    import {presetAdminTheme,type AdminThemeProfile} from '@nds/theme-core';
    import {createThemeStyleController} from '@nds/theme-runtime/admin';
    import {createAdminThemeState,provideThemeEditorSession,type ThemeEditorSession} from '@nds/theme-runtime/vue';
    import {ThemeDock} from '@nds/theme-studio/dock';
    import {ThemeStudio} from '@nds/theme-studio/editor';
    import '@nds/theme-studio/dock.css';
    import '@nds/theme-studio/editor.css';
    const App=defineComponent({
      setup(){
        const brand=ref('#0052D9');
        const theme=reactive(createAdminThemeState(brand));
        const open=ref(false), settings=ref(0), saved=ref('#0052D9');
        const editor=reactive<ThemeEditorSession>({
          activeUserId:'independent-consumer',activeShell:'admin',resolvedMode:'light',
          savingTheme:false,persistenceError:'',persistenceCoordination:'single-tab',
          adminTheme:theme,
          async saveAdminTheme(){if(!theme.draft)return;const p=theme.draft;theme.commit(p);brand.value=p.brandInput;saved.value=p.brandInput;}
        });
        provideThemeEditorSession(editor);
        const runtime=createThemeStyleController();
        watchEffect(()=>runtime.apply({shell:'admin',mode:'light',sideMode:'light',brand:theme.effective.brandInput,profile:theme.effective},true));
        onBeforeUnmount(runtime.dispose);
        const pick=(id:AdminThemeProfile['presetId'])=>{theme.change(presetAdminTheme(id));open.value=true;};
        return ()=>h('main',{'data-shell':'admin',style:{minHeight:'100vh',background:'var(--td-bg-color-page)'}},[
          h('p',{'data-testid':'consumer-saved'},saved.value),
          h('p',{'data-testid':'consumer-settings'},String(settings.value)),
          h(ThemeDock,{editorOpen:open.value,onOpen:()=>open.value=!open.value,onPreview:()=>open.value=true,onPreset:pick,onSettings:()=>settings.value++}),
          open.value?h(ThemeStudio,{onClose:()=>open.value=false}):null
        ]);
      }
    });
    createApp(App).use(TDesign).mount('#app');
  `);
  await writeFile(path.join(app,'tsconfig.json'),JSON.stringify({compilerOptions:{target:'ES2022',module:'ESNext',moduleResolution:'Bundler',lib:['ES2022','DOM'],types:['vite/client'],strict:true,skipLibCheck:true,noEmit:true},include:['main.ts']}));
  run(app,['exec','tsc','-p','tsconfig.json']);
  run(app,['exec','vite','build','--base','/portal/']);
  const dist=path.join(app,'dist');
  const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml'};
  server=http.createServer(async(req,res)=>{
    const u=new URL(req.url,'http://127.0.0.1');
    const file=path.join(dist,u.pathname.replace(/^\/portal\//,'')||'index.html');
    try{const bytes=await readFile(file);res.setHeader('content-type',mime[path.extname(file)]||'application/octet-stream');res.end(bytes);}
    catch{res.setHeader('content-type','text/html');res.end(await readFile(path.join(dist,'index.html')));}
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  browser=await launchBrowser();
  const page=await browser.newPage({viewport:{width:1440,height:900},acceptDownloads:true});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:'+server.address().port+'/portal/',{waitUntil:'networkidle'});
  await page.getByTestId('studio-preset-open').click();
  await page.getByTestId('studio-preset-tencent-cloud').click();
  await page.getByTestId('theme-studio').waitFor();
  assert.equal(await page.getByTestId('studio-dirty-status').getAttribute('data-dirty'),'true');
  await page.getByTestId('studio-save').click();
  await page.getByTestId('theme-studio').waitFor({state:'detached'});
  assert.equal(await page.getByTestId('consumer-saved').innerText(),'#006EFF');
  await page.getByTestId('studio-preset-open').click();
  await page.getByTestId('studio-preset-tdesign-default').click();
  await page.getByTestId('theme-studio').waitFor();
  await page.getByTestId('studio-cancel').click();
  await page.getByTestId('theme-studio').waitFor({state:'detached'});
  assert.equal(await page.getByTestId('consumer-saved').innerText(),'#006EFF');
  await page.getByRole('button',{name:'页面配置'}).click();
  assert.equal(await page.getByTestId('consumer-settings').innerText(),'1');
  await page.getByTestId('theme-file-open').click();
  await page.getByTestId('theme-file-panel').waitFor();
  const pending=page.waitForEvent('download');
  await page.getByTestId('studio-export-json').click();
  const download=await pending;
  const exported=JSON.parse(await readFile(await download.path(),'utf8'));
  assert.equal(exported.presetId,'tencent-cloud');
  assert.equal(exported.brandInput,'#006EFF');
  const css=await page.locator('.theme-dock').evaluate(el=>getComputedStyle(el).position);
  assert.equal(css,'fixed');
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({browser:browser.version(),packs:3,typescript:true,viteBuild:true,portal:true,save:true,cancel:true,settingsEvent:true,exportJSON:true,css:true,pageErrors:errors}));
}finally{
  if(browser)await browser.close();
  if(server)await new Promise(resolve=>server.close(resolve));
  await rm(app,{recursive:true,force:true});
}
