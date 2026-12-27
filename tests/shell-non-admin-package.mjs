import { copyCandidateArchive } from './e2e/candidate-archive.mjs';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtemp,readFile,readdir,writeFile,rm} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import {expect} from '@playwright/test';
import {launchBrowser} from './browser-launch.mjs';

const repo=process.cwd(),pnpm=process.env.npm_execpath;
assert.ok(pnpm,'Run pnpm test:shell:non-admin:pack');
function run(cwd,args){
  const r=spawnSync(process.execPath,[pnpm,...args],{cwd,encoding:'utf8'});
  if(r.status!==0)throw Error([args.join(' '),r.stdout,r.stderr].join('\n'));
  return r.stdout;
}
const work=await mkdtemp(path.join(os.tmpdir(),'nds-non-admin-consumers-'));
let browser;
try {
  const names=['shell','theme-runtime','theme-core'];
  for(const name of names)if(!copyCandidateArchive('@nds/'+name,work))run(repo,['--filter','@nds/'+name,'pack','--pack-destination',work]);
  const files=await readdir(work),deps={vue:'3.5.34','vue-router':'5.0.7','tdesign-vue-next':'1.21.1'},overrides={};
  for(const n of names){const f=files.find(f=>f.startsWith('nds-'+n+'-')&&f.endsWith('.tgz'));assert.ok(f);deps['@nds/'+n]=overrides['@nds/'+n]='file:./'+f;}
  await writeFile(path.join(work,'package.json'),JSON.stringify({
    name:'non-admin-consumers',private:true,type:'module',dependencies:deps,pnpm:{overrides},
    devDependencies:{vite:'8.3.4','@vitejs/plugin-vue':'6.0.6','vue-tsc':'3.2.8',typescript:'6.0.3'},
    scripts:{typecheck:'vue-tsc --noEmit'}
  }));
  await writeFile(path.join(work,'tsconfig.json'),JSON.stringify({compilerOptions:{target:'ES2022',lib:['ES2022','DOM'],module:'ESNext',moduleResolution:'Bundler',strict:true,skipLibCheck:true,types:['vite/client','tdesign-vue-next/global']},include:['*.ts','*.vue']}));
  await writeFile(path.join(work,'vite.config.ts'),`
    import {defineConfig} from 'vite';import vue from '@vitejs/plugin-vue';
    export default defineConfig(({mode})=>({
      base:'/portal/',plugins:[vue(),{name:'actual-graph',generateBundle(_opts,bundle){
        const modules=Object.values(bundle).flatMap(c=>c.type==='chunk'?Object.entries(c.modules).filter(([,m])=>m.renderedLength>0).map(([id])=>id):[]);
        this.emitFile({type:'asset',fileName:'graph.json',source:JSON.stringify({modules})});
      }}],build:{outDir:'dist-'+mode,rollupOptions:{input:mode+'.html'}}
    }));
  `);
  for(const mode of ['screen','blank','custom'])await writeFile(path.join(work,mode+'.html'),`<html><meta charset="utf-8"><body style="margin:0"><div id="app"></div><script type="module" src="/main-${mode}.ts"></script></body></html>`);
  const prelude=`import {createApp,h,ref} from 'vue';import {createRouter,createWebHistory,useRoute,RouterLink} from 'vue-router';
    import TDesign from 'tdesign-vue-next';import 'tdesign-vue-next/es/style/index.css';`;
  await writeFile(path.join(work,'main-screen.ts'),prelude+`
    import '@nds/shell/screen.css';import '@nds/theme-runtime/screen.css';
    import {createScreenThemeStyleController} from '@nds/theme-runtime/screen';import App from './Screen.vue';import Page from './ScreenPage.vue';
    const router=createRouter({history:createWebHistory(import.meta.env.BASE_URL),routes:[{path:'/',redirect:'/screen/42'},{path:'/screen/:id',component:Page}]});
    const app=createApp(App).use(TDesign).use(router);const theme=createScreenThemeStyleController();theme.apply();app.onUnmount(theme.dispose);app.mount('#app');
  `);
  await writeFile(path.join(work,'Screen.vue'),`
    <template><ScreenShell :mode="mode" :on-command="()=>commands++" @update:mode="mode=$event"><router-view/><span data-testid="command-count">{{commands}}</span></ScreenShell></template>
    <script setup lang="ts">import {ref} from 'vue';import {ScreenShell,type ScreenScaleMode} from '@nds/shell/screen';const mode=ref<ScreenScaleMode>('scale'),commands=ref(0);</script>
  `);
  await writeFile(path.join(work,'ScreenPage.vue'),`
    <template><div><span data-testid="screen-id">{{route.params.id}}</span><router-link data-testid="next-detail" to="/screen/73">Detail 73</router-link><t-button data-testid="plain-dialog-open" @click="visible=true">Dialog</t-button>
      <t-dialog v-model:visible="visible" :attach="attach" header="Dialog" :footer="false"><span data-testid="plain-dialog">Dialog</span></t-dialog></div></template>
    <script setup lang="ts">import {ref} from 'vue';import {useRoute} from 'vue-router';import {getScreenPopupRoot} from '@nds/shell/screen';const route=useRoute(),visible=ref(false),attach=()=>getScreenPopupRoot();</script>
  `);
  await writeFile(path.join(work,'main-blank.ts'),prelude+`
    import '@nds/shell/blank.css';import {createBlankThemeStyleController} from '@nds/theme-runtime/blank';import App from './Blank.vue';
    const theme=createBlankThemeStyleController(),mode=ref<'light'|'dark'>('light');
    const Page={setup(){const route=useRoute();return()=>h('div',{},[
      h('span',{'data-testid':'blank-id'},String(route.params.id)),
      h(RouterLink,{to:'/blank/73','data-testid':'next-detail'},()=> 'Detail 73'),
      h('button',{'data-testid':'blank-theme-toggle',onClick:()=>{mode.value=mode.value==='light'?'dark':'light';theme.apply(mode.value);}},'Theme')
    ]);}};
    const router=createRouter({history:createWebHistory(import.meta.env.BASE_URL),routes:[{path:'/',redirect:'/blank/42'},{path:'/blank/:id',component:Page}]});
    const app=createApp(App).use(TDesign).use(router);theme.apply();app.onUnmount(theme.dispose);app.mount('#app');
  `);
  await writeFile(path.join(work,'Blank.vue'),`<template><BlankShell><router-view/></BlankShell></template><script setup lang="ts">import {BlankShell} from '@nds/shell/blank';</script>`);
  await writeFile(path.join(work,'main-custom.ts'),prelude+`
    import {createBlankThemeStyleController} from '@nds/theme-runtime/blank';import App from './Custom.vue';
    const Page={setup(){const route=useRoute();return()=>h('div',{'data-testid':'custom-id'},String(route.params.id));}};
    const Denied={render:()=>h('div',{'data-testid':'custom-denied'},'Denied')};
    const router=createRouter({history:createWebHistory(import.meta.env.BASE_URL),routes:[{path:'/',redirect:'/custom/42'},
      {path:'/custom/:id',name:'custom',meta:{shellId:'portal'},component:Page},{path:'/invalid',meta:{shellId:'unregistered'},component:Page},
      {path:'/denied',name:'denied',component:Denied}]});
    const trusted=new Set(['portal']);
    router.beforeEach(to=>to.name==='denied'||trusted.has(String(to.meta.shellId))?true:{name:'denied'});
    const app=createApp(App).use(TDesign).use(router);const theme=createBlankThemeStyleController();theme.apply();app.onUnmount(theme.dispose);app.mount('#app');
  `);
  await writeFile(path.join(work,'Custom.vue'),`
    <template><div v-if="route.meta.shellId==='portal'" data-shell="blank" data-testid="local-custom" class="local-portal"><router-view/><router-link data-testid="next-detail" to="/custom/73">Detail 73</router-link><router-link data-testid="invalid-link" to="/invalid">Unregistered shell</router-link></div>
    <div v-else data-shell="blank"><router-view/></div></template>
    <script setup lang="ts">import {useRoute} from 'vue-router';const route=useRoute();</script>
    <style scoped>.local-portal{--local-accent:#0f766e;color:var(--local-accent);min-height:100vh;padding:24px}</style>
  `);
  const args=['install','--prefer-offline'];if(process.env.NDS_TEST_PNPM_STORE)args.push('--store-dir',process.env.NDS_TEST_PNPM_STORE);
  run(work,args);run(work,['typecheck']);
  browser=await launchBrowser();
  const results=[];
  for(const mode of ['screen','blank','custom'])for(const base of ['/','/portal/']){
    run(work,['exec','vite','build','--mode',mode,'--base',base]);
    const root=path.join(work,'dist-'+mode),graph=JSON.parse(await readFile(path.join(root,'graph.json'),'utf8'));
    const modules=graph.modules.map(id=>id.replaceAll('\\','/'));
    const forbidden=modules.filter(id=>/(?:theme-core\/dist\/|theme-runtime\/dist\/(?:admin|vue|editor-context|assets-vue)\.|theme-studio|shell\/dist\/(?:admin|layout|navigation|layout-controller)\.)/.test(id));
    assert.deepEqual(forbidden,[],mode);
    assert.ok(modules.some(id=>id.includes('theme-runtime/dist/'+(mode==='screen'?'screen':'blank')+'.js')),mode);
    for(const name of await readdir(path.join(root,'assets'))){
      const text=await readFile(path.join(root,'assets',name),'utf8');
      assert.doesNotMatch(text,/theme-workbench|nds-admin-header|admin-tab-bar|--nds-header-height\s*:/,mode+' '+name);
    }
    const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml'};
    const server=http.createServer(async(req,res)=>{
      const u=new URL(req.url,'http://127.0.0.1'),file=path.join(root,(base==='/portal/'?u.pathname.replace(/^\/portal\//,''):u.pathname.slice(1))||mode+'.html');
      try{const data=await readFile(file);res.setHeader('content-type',mime[path.extname(file)]||'application/octet-stream');res.end(data);}
      catch{res.setHeader('content-type','text/html');res.end(await readFile(path.join(root,mode+'.html')));}
    });
    await new Promise(r=>server.listen(0,'127.0.0.1',r));
    const origin='http://127.0.0.1:'+server.address().port, page=await browser.newPage({viewport:{width:1440,height:810}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    try{
      const deep=origin+base+mode+'/42';
      await page.goto(origin+base,{waitUntil:'networkidle'});
      await expect(page).toHaveURL(deep);
      await page.goto(deep,{waitUntil:'networkidle'});
      await expect(page.getByTestId(mode+'-id')).toHaveText('42');
      const snapshot=()=>page.evaluate(()=>({mode:document.documentElement.getAttribute('theme-mode'),brand:document.documentElement.getAttribute('theme-color'),css:document.querySelector('#nds-theme-stylesheet')?.textContent,owner:document.querySelectorAll('#nds-theme-stylesheet').length}));
      assert.deepEqual(await snapshot(),{mode:mode==='screen'?'dark':'light',brand:mode==='screen'?'#38BDF8':'#0052D9',css:'',owner:1});
      if(mode==='screen'){
        await expect.poll(()=>page.getByTestId('screen-stage').evaluate(el=>el.getBoundingClientRect().width)).toBe(1440);
        await page.getByTestId('screen-mode-toggle').click();await expect(page.getByTestId('screen-shell')).toHaveAttribute('data-screen-mode','fluid-hud');
        await page.getByTestId('screen-mode-toggle').click();
        await page.setViewportSize({width:1920,height:1080});await expect.poll(()=>page.getByTestId('screen-stage').evaluate(el=>el.getBoundingClientRect().width)).toBe(1920);
        await page.getByTestId('plain-dialog-open').click();await page.getByTestId('plain-dialog').waitFor();
        assert.equal(await page.getByTestId('plain-dialog').evaluate(el=>!!el.closest('[data-screen-popup-root="true"]')),true);
        await page.keyboard.press('Escape');
        await page.getByTestId('screen-mode-toggle').click();
        assert.equal(await page.getByTestId('screen-back-admin').count(),0);
      }else{
        assert.equal(await page.getByTestId('screen-shell').count(),0);
        if(mode==='blank'){
          await page.getByTestId('blank-theme-toggle').click();
          assert.deepEqual(await snapshot(),{mode:'dark',brand:'#0052D9',css:'',owner:1});
          await page.getByTestId('blank-theme-toggle').click();
          assert.deepEqual(await snapshot(),{mode:'light',brand:'#0052D9',css:'',owner:1});
        }
      }
      await page.reload({waitUntil:'networkidle'});await expect(page.getByTestId(mode+'-id')).toHaveText('42');
      await page.getByTestId('next-detail').click();await expect(page.getByTestId(mode+'-id')).toHaveText('73');
      await expect(page).toHaveURL(origin+base+mode+'/73');
      await page.goBack();await expect(page.getByTestId(mode+'-id')).toHaveText('42');
      await page.goForward();await expect(page.getByTestId(mode+'-id')).toHaveText('73');
      await page.reload({waitUntil:'networkidle'});await expect(page.getByTestId(mode+'-id')).toHaveText('73');
      if(mode==='custom'){
        assert.equal(await page.getByTestId('local-custom').evaluate(el=>getComputedStyle(el).getPropertyValue('--local-accent').trim()),'#0f766e');
        await page.getByTestId('invalid-link').click();await page.getByTestId('custom-denied').waitFor();
        assert.equal(await page.getByTestId('local-custom').count(),0);
        await page.goBack();await expect(page.getByTestId(mode+'-id')).toHaveText('73');
        await page.goForward();await page.getByTestId('custom-denied').waitFor();
      }
      assert.equal(await page.getByTestId('admin-shell').count(),0);assert.deepEqual(errors,[]);
      results.push({mode,base,renderedModules:modules.length,forbidden:0,rootRedirect:true,deepReload:true,historyBackForward:true,screenResizePopup:mode==='screen',blankIndependentMode:mode==='blank',customUnknownDenied:mode==='custom',pageErrors:errors});
    }finally{await page.close();await new Promise(r=>server.close(r));}
  }
  console.log(JSON.stringify({browser:browser.version(),actualArchives:3,independentEntries:results},null,2));
}finally{if(browser)await browser.close();await rm(work,{recursive:true,force:true});}
