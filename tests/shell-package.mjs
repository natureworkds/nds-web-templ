import { copyCandidateArchive } from './e2e/candidate-archive.mjs';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, mkdir, readFile, readdir, writeFile, rm, access } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';

const root=process.cwd(), pnpm=process.env.npm_execpath;
assert.ok(pnpm,'Run pnpm test:shell:pack');
function run(cwd,args) {
  const r=spawnSync(process.execPath,[pnpm,...args],{cwd,encoding:'utf8'});
  if (r.status!==0) throw Error([args.join(' '),r.stdout,r.stderr].join('\n'));
  return r.stdout;
}
const consumer=await mkdtemp(path.join(os.tmpdir(),'nds-shell-consumer-'));
try {
  if(!copyCandidateArchive('@nds/shell',consumer))run(root,['--filter','@nds/shell','pack','--pack-destination',consumer]);
  const file=(await readdir(consumer)).find(f=>f.endsWith('.tgz'));
  assert.ok(file);
  const args=['install','--ignore-scripts','--prefer-offline'];
  if(process.env.NDS_TEST_PNPM_STORE)args.push('--store-dir',process.env.NDS_TEST_PNPM_STORE);
  const pure=path.join(consumer,'pure-no-vue');
  await mkdir(pure);
  await writeFile(path.join(pure,'package.json'),JSON.stringify({
    name:'shell-pure-consumer',type:'module',private:true,dependencies:{'@nds/shell':'file:../'+file}
  }));
  run(pure,args);
  await assert.rejects(access(path.join(pure,'node_modules/vue')),'pure consumer must not install Vue');
  await writeFile(path.join(pure,'pure.mjs'),`
    import assert from 'node:assert/strict';
    import {DEFAULT_LAYOUT_SETTINGS,ADMIN_LAYOUT_LIST} from '@nds/shell/layout';
    import {sliceMenuTree} from '@nds/shell/navigation';
    assert.equal(DEFAULT_LAYOUT_SETTINGS.layout,'side');assert.equal(ADMIN_LAYOUT_LIST.length,6);
    assert.equal(sliceMenuTree([],'mix','/').activeRootKey,'');
  `);
  const pureRun=spawnSync(process.execPath,['pure.mjs'],{cwd:pure,encoding:'utf8'});
  assert.equal(pureRun.status,0,pureRun.stderr);
  await writeFile(path.join(consumer,'package.json'),JSON.stringify({
    name:'shell-clean-consumer',type:'module',private:true,
    dependencies:{'@nds/shell':'file:./'+file,vue:'3.5.34'},
    devDependencies:{typescript:'6.0.3'}
  }));
  run(consumer,args);
  const pkg=JSON.parse(await readFile(path.join(consumer,'node_modules/@nds/shell/package.json'),'utf8'));
  assert.deepEqual(Object.keys(pkg.exports),['./layout','./navigation','./layout-controller','./admin','./admin.css','./screen','./screen.css','./blank','./blank.css']);
  assert.deepEqual(pkg.dependencies??{},{});
  assert.deepEqual(pkg.peerDependencies,{vue:'^3.5.34','tdesign-vue-next':'1.21.1','tdesign-icons-vue-next':'^0.4.12','@vueuse/core':'^14.3.0'});
  for(const dep of Object.keys(pkg.peerDependencies))assert.equal(pkg.peerDependenciesMeta[dep].optional,true);
  await writeFile(path.join(consumer,'consumer.mjs'),`
    import assert from 'node:assert/strict';
    import {ADMIN_LAYOUT_LIST,LAYOUT_REGISTRY} from '@nds/shell/layout';
    import {menuEntries,sliceMenuTree,routeTargetPath,isNavTarget} from '@nds/shell/navigation';
    assert.equal(typeof document,'undefined');
    const tree=[{key:'group',label:'Module',children:[{key:'gis',label:'GIS',target:{type:'iframe',resourceId:'gis.viewer'}},{key:'route',label:'Route',target:{type:'route',path:'/portal/item'}}]}];
    assert.equal(ADMIN_LAYOUT_LIST.length,6);
    for(const {mode} of ADMIN_LAYOUT_LIST){
      assert.equal(LAYOUT_REGISTRY[mode].mode,mode);
      const state=sliceMenuTree(tree,mode,'/portal/item');
      assert.equal(state.activeLeafKey,'route');assert.equal(state.activeRootKey,'group');
    }
    assert.equal(routeTargetPath(menuEntries(tree)[0].target),undefined);
    assert.equal(isNavTarget({type:'iframe',resourceId:'https://example.com'}),false);
    const {ref,effectScope}=await import('vue');
    const {createLayoutController}=await import('@nds/shell/layout-controller');
    const scope=effectScope(),narrow=ref(false),compact=ref(false),title=ref(false),applied=[];
    const controller=scope.run(()=>createLayoutController({
      isSidebarCompact:compact,showRailTitle:title,apply:async p=>{applied.push(p);return true;}
    },{narrowViewport:narrow,home:{path:'/home',title:'Home'}}));
    assert.equal(await controller.setLayout('mix'),true);
    controller.ensureTab('/detail','Detail');
    assert.deepEqual(applied,[{layout:'mix'}]);
    assert.equal(controller.openTabs.value.length,2);
    scope.stop();controller.toggleSidebarCompact();
    assert.equal(applied.length,1);
    console.log(JSON.stringify({node:process.version,layouts:6,nativeESM:true,noDOM:true,strictTargets:true,controller:true,pureNoVue:true}));
  `);
  await writeFile(path.join(consumer,'consumer.ts'),`
    import {type AdminLayoutMode,LAYOUT_REGISTRY} from '@nds/shell/layout';
    import {type NavItem,type NavTarget,type NavigationView,sliceMenuTree} from '@nds/shell/navigation';
    const group:NavItem={key:'g',label:'G',children:[{key:'f',label:'Frame',target:{type:'iframe',resourceId:'gis'}},{key:'l',label:'Link',target:{type:'external',linkId:'help',open:'new-tab'}}]};
    const mode:AdminLayoutMode='mix-horizontal';
    const view:NavigationView={items:[group],current:{path:'/'},navigate:async(_target:NavTarget)=>true};
    const state=sliceMenuTree(view.items,mode,view.current.path);
    // @ts-expect-error group and target cannot coexist
    const bad:NavItem={key:'bad',label:'Bad',children:[],target:{type:'route',path:'/x'}};
    // @ts-expect-error no arbitrary URL field on external target
    const url:NavTarget={type:'external',url:'https://example.com',open:'new-tab'};
    // @ts-expect-error iframe uses a trusted resource ID, not path
    const path:NavTarget={type:'iframe',path:'/x'};
    export {state,view,bad,url,path,LAYOUT_REGISTRY};
  `);
  const r=spawnSync(process.execPath,['consumer.mjs'],{cwd:consumer,encoding:'utf8'});
  assert.equal(r.status,0,r.stderr);console.log(r.stdout.trim());
  run(consumer,['exec','tsc','--noEmit','--module','NodeNext','--target','ES2022','--lib','ES2022','--strict','consumer.ts']);
  await writeFile(path.join(consumer,'controller.ts'),`
    import {ref} from 'vue';
    import {createLayoutController,type LayoutSettingsAdapter} from '@nds/shell/layout-controller';
    import {type LayoutSettings,DEFAULT_LAYOUT_SETTINGS} from '@nds/shell/layout';
    const adapter:LayoutSettingsAdapter={isSidebarCompact:ref(false),showRailTitle:ref(false),apply:async(_patch:Partial<LayoutSettings>)=>true};
    const controller=createLayoutController(adapter,{home:{path:'/home',title:'Home'},narrowViewport:ref(false)});
    controller.ensureTab('/detail','Detail'); controller.dispose(); export {adapter,controller,DEFAULT_LAYOUT_SETTINGS};
  `);
  run(consumer,['exec','tsc','--noEmit','--module','NodeNext','--target','ES2022','--lib','ES2022,DOM','--strict','controller.ts']);
  console.log('Actual @nds/shell tarball: pure ES2022 without DOM, optional Vue controller + NodeNext types; three negative target contracts passed');
} finally { await rm(consumer,{recursive:true,force:true}); }
