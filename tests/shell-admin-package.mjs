import { copyCandidateArchive } from './e2e/candidate-archive.mjs';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, readFile, readdir, writeFile, rm } from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import os from 'node:os';
import { launchBrowser } from './browser-launch.mjs';
import { expect } from '@playwright/test';

const repo=process.cwd(), pnpm=process.env.npm_execpath;
assert.ok(pnpm,'Run through pnpm test:shell:admin:pack');
function run(cwd,args){
  const r=spawnSync(process.execPath,[pnpm,...args],{cwd,encoding:'utf8'});
  if(r.status!==0)throw Error([args.join(' '),r.stdout,r.stderr].join('\n'));
  return r.stdout;
}
const work=await mkdtemp(path.join(os.tmpdir(),'nds-admin-shell-consumer-'));
let browser,server;
try {
  if(!copyCandidateArchive('@nds/shell',work))run(repo,['--filter','@nds/shell','pack','--pack-destination',work]);
  const archive=(await readdir(work)).find(f=>f.endsWith('.tgz'));assert.ok(archive);
  await writeFile(path.join(work,'package.json'),JSON.stringify({
    name:'plain-admin-shell',private:true,type:'module',
    dependencies:{'@nds/shell':'file:./'+archive,vue:'3.5.34','vue-router':'5.0.7',
      'tdesign-vue-next':'1.21.1','tdesign-icons-vue-next':'0.4.12','@vueuse/core':'14.3.0'},
    devDependencies:{vite:'8.3.4','@vitejs/plugin-vue':'6.0.6','vue-tsc':'3.2.8',typescript:'6.0.3'},
    scripts:{build:'vite build',typecheck:'vue-tsc --noEmit'}
  }));
  await writeFile(path.join(work,'index.html'),'<html><head><meta charset="utf-8"></head><body style="margin:0"><div id="app"></div><script type="module" src="/main.ts"></script></body></html>');
  await writeFile(path.join(work,'vite.config.ts'),"import {defineConfig} from 'vite';import vue from '@vitejs/plugin-vue';export default defineConfig({plugins:[vue()],base:'/portal/'});");
  await writeFile(path.join(work,'tsconfig.json'),JSON.stringify({compilerOptions:{target:'ES2022',lib:['ES2022','DOM'],module:'ESNext',moduleResolution:'Bundler',strict:true,skipLibCheck:true,types:['vite/client','tdesign-vue-next/global']},include:['*.ts','*.vue']}));
  await writeFile(path.join(work,'main.ts'),`
    import {createApp,h} from 'vue';
    import {createRouter,createWebHistory,useRoute,RouterLink} from 'vue-router';
    import TDesign from 'tdesign-vue-next';
    import 'tdesign-vue-next/es/style/index.css';
    import '@nds/shell/admin.css';
    import App from './App.vue';
    const page=(id:string)=>({render:()=>h('div',{'data-testid':id},id)});
    const detail={setup(){const route=useRoute();return()=>h('div',{'data-testid':'plain-detail'},[h('span',{'data-testid':'plain-detail-id'},String(route.params.id)),h(RouterLink,{to:'/detail/73','data-testid':'plain-next-detail'},()=> 'Detail 73')]);}};
    const router=createRouter({history:createWebHistory(import.meta.env.BASE_URL),routes:[
      {path:'/',redirect:'/home'},{path:'/home',name:'home',component:page('plain-home')},
      {path:'/detail/:id',name:'detail',component:detail}
    ]});
    createApp(App).use(TDesign).use(router).mount('#app');
  `);
  await writeFile(path.join(work,'App.vue'),`
    <template><AdminShell :state="state" :navigation="navigation" :chrome="chrome" :actions="actions"><router-view/></AdminShell></template>
    <script setup lang="ts">
    import {computed,reactive,ref,toRef,watch} from 'vue';
    import {useRouter,useRoute} from 'vue-router';
    import {AdminShell,type AdminShellState,type AdminNavigationView,type AdminChrome,type AdminShellActions,type AdminSettings} from '@nds/shell/admin';
    import {DEFAULT_LAYOUT_SETTINGS} from '@nds/shell/layout';
    import {createLayoutController} from '@nds/shell/layout-controller';
    import {type NavTree,type NavTarget,routeTargetPath} from '@nds/shell/navigation';
    const router=useRouter(),route=useRoute();
    const settings=reactive<AdminSettings>({...DEFAULT_LAYOUT_SETTINGS,mode:'light',sideMode:'light',brandTheme:'#0052D9'});
    const apply=async(patch:Partial<AdminSettings>)=>{Object.assign(settings,patch);return true;};
    const ctrl=createLayoutController({isSidebarCompact:toRef(settings,'isSidebarCompact'),showRailTitle:toRef(settings,'showRailTitle'),apply},
      {narrowViewport:ref(false),home:{path:'/home',name:'home',title:'Home'}});
    const items:NavTree=[{key:'dashboard',label:'Home group',icon:'dashboard',children:[{key:'home',label:'Home',target:{type:'route',path:'/home'}}]},
      {key:'workspace',label:'Work group',icon:'app',children:[{key:'detail',label:'Detail',target:{type:'route',path:'/detail/42'}}]}];
    const navigate=async(target:NavTarget)=>{const p=routeTargetPath(target);if(!p)return false;await router.push(p);return true;};
    const navigation=computed<AdminNavigationView>(()=>({items,homePath:'/home',current:{path:route.path,routeName:String(route.name)},breadcrumbs:['Plain'],navigate}));
    watch(()=>route.fullPath,full=>{if(route.name)ctrl.ensureTab(route.path,String(route.name),String(route.name),full);},{immediate:true});
    const state=computed<AdminShellState>(()=>({...settings,presetId:'tdesign-default',resolvedMode:'light',resolvedSideMode:'light',
      resolvedSidebarCompact:ctrl.resolvedSidebarCompact.value,layoutExt:ctrl.layoutExt,settingDrawerVisible:ctrl.settingDrawerVisible.value,tabs:ctrl.openTabs.value}));
    const brand='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="164" height="24"><rect width="164" height="24" fill="#0052d9"/></svg>');
    const chrome:AdminChrome={brand:{label:'Plain Shell',light:brand,dark:brand,compact:brand},versionText:'Independent',footerText:'Plain consumer',user:{name:'Guest',options:[],select:()=>{}},commands:{},brandColors:['#0052D9'],recommendedThemes:[]};
    const actions:AdminShellActions={setLayout:ctrl.setLayout,applyStyleConfig:apply,setThemeMode:mode=>apply({mode}),setBrandTheme:brandTheme=>apply({brandTheme}),
      setSettingDrawerVisible:ctrl.setSettingDrawerVisible,toggleSidebarCompact:ctrl.toggleSidebarCompact,closeTab:ctrl.closeTab,reorderTabs:tabs=>{ctrl.openTabs.value=tabs},
      exportStyleConfigJson:()=>JSON.stringify(settings),resetStyleConfig:()=>apply({...DEFAULT_LAYOUT_SETTINGS,mode:'light',sideMode:'light',brandTheme:'#0052D9'})};
    </script>
  `);
  const install=['install','--prefer-offline'];
  if(process.env.NDS_TEST_PNPM_STORE)install.push('--store-dir',process.env.NDS_TEST_PNPM_STORE);
  run(work,install);run(work,['typecheck']);
  browser=await launchBrowser();
  const results=[];
  for(const base of ['/','/portal/']){
    run(work,['build','--base',base]);
    const root=path.join(work,'dist');
    const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml'};
    server=http.createServer(async(req,res)=>{
      const u=new URL(req.url,'http://127.0.0.1');
      const file=path.join(root,(base==='/portal/'?u.pathname.replace(/^\/portal\//,''):u.pathname.slice(1))||'index.html');
      try{const body=await readFile(file);res.setHeader('content-type',mime[path.extname(file)]||'application/octet-stream');res.end(body);}
      catch{res.setHeader('content-type','text/html');res.end(await readFile(path.join(root,'index.html')));}
    });
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    const origin='http://127.0.0.1:'+server.address().port;
    const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[],requests=[];
    page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push(r.url()));
    await page.goto(origin+base,{waitUntil:'networkidle'});
    await expect(page).toHaveURL(origin+base+'home');
    await page.getByTestId('plain-home').waitFor();
    const header=page.getByTestId('admin-header-content');
    assert.equal(await header.evaluate(el=>getComputedStyle(el).display),'flex');
    assert.equal(await header.evaluate(el=>el.getBoundingClientRect().height),56);
    assert.equal(await page.getByTestId('open-copilot-btn').count(),0);
    const modes=['side','top','mix','dual-column','mix-vertical','mix-horizontal'];
    for(const mode of modes){
      await page.getByTestId('open-settings-btn').click();
      await page.getByTestId('layout-option-'+mode).click();
      await page.keyboard.press('Escape');
      await expect(page.getByTestId('admin-shell')).toHaveAttribute('data-layout-mode',mode);
    }
    await page.getByTestId('open-settings-btn').click();
    await page.getByTestId('layout-option-dual-column').click();
    await page.getByTestId('switch-use-tabs').click();
    await page.keyboard.press('Escape');
    await page.getByTestId('rail-item-workspace').click();
    await page.getByTestId('plain-detail').waitFor();
    await expect(page).toHaveURL(origin+base+'detail/42');
    await expect(page.getByTestId('plain-detail-id')).toHaveText('42');
    await expect(page.getByTestId('admin-tab-bar')).toBeVisible();
    await page.getByTestId('rail-item-dashboard').click();
    await page.getByTestId('plain-home').waitFor();
    await page.getByTestId('admin-tab-detail').click();
    await page.getByTestId('plain-detail').waitFor();
    await page.getByTestId('plain-next-detail').click();await expect(page.getByTestId('plain-detail-id')).toHaveText('73');
    await expect(page).toHaveURL(origin+base+'detail/73');
    await page.goBack();await expect(page.getByTestId('plain-detail-id')).toHaveText('42');
    await page.goForward();await expect(page.getByTestId('plain-detail-id')).toHaveText('73');
    await page.reload({waitUntil:'networkidle'});await expect(page.getByTestId('plain-detail-id')).toHaveText('73');
    assert.deepEqual(errors,[]);
    assert.deepEqual(requests.filter(u=>/^https?:/.test(u)&&!u.startsWith(origin+'/')),[]);
    results.push({base,layoutModes:modes,headerHeight:56,tabs:true,menuNavigation:true,rootRedirect:true,historyBackForward:true,deepReload:true,pageErrors:errors});
    await page.close();await new Promise(resolve=>server.close(resolve));server=undefined;
  }
  console.log(JSON.stringify({browser:browser.version(),actualShellArchive:true,ordinaryVue:true,noQuasarOrUno:true,portal:true,results}));
}finally{
  if(browser)await browser.close();
  if(server)await new Promise(resolve=>server.close(resolve));
  await rm(work,{recursive:true,force:true});
}
