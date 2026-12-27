import { copyCandidateArchive } from './e2e/candidate-archive.mjs';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, readFile, readdir, writeFile, rm } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';

const repo = process.cwd();
const pnpm = process.env.npm_execpath;
assert.ok(pnpm, 'Run through pnpm test:theme:runtime:pack');
function run(cwd, args) {
  const r = spawnSync(process.execPath, [pnpm, ...args], { cwd, encoding: 'utf8', stdio: 'pipe' });
  if (r.status !== 0) throw new Error([args.join(' '), r.stdout, r.stderr, r.error].join('\n'));
  return r.stdout;
}
const consumer = await mkdtemp(path.join(os.tmpdir(), 'nds-theme-runtime-consumer-'));
try {
  for (const name of ['core', 'runtime'])
    if(!copyCandidateArchive('@nds/theme-'+name,consumer))run(repo, ['--filter', '@nds/theme-' + name, 'pack', '--pack-destination', consumer]);
  const files = await readdir(consumer);
  const core = files.find(f => f.startsWith('nds-theme-core-') && f.endsWith('.tgz'));
  const runtime = files.find(f => f.startsWith('nds-theme-runtime-') && f.endsWith('.tgz'));
  assert.ok(core && runtime);
  await writeFile(path.join(consumer,'package.json'), JSON.stringify({
    name:'theme-runtime-clean-consumer', type:'module', private:true,
    dependencies:{'@nds/theme-core':'file:./'+core,'@nds/theme-runtime':'file:./'+runtime,vue:'3.5.34'},
    devDependencies:{typescript:'6.0.3'},
    // Private candidates are consumed from real local tarballs, no registry publication.
    pnpm:{overrides:{'@nds/theme-core':'file:./'+core}}
  }));
  const args=['install','--ignore-scripts','--prefer-offline'];
  if (process.env.NDS_TEST_PNPM_STORE) args.push('--store-dir',process.env.NDS_TEST_PNPM_STORE);
  run(consumer,args);
  const dir=path.join(consumer,'node_modules/@nds/theme-runtime');
  const pkg=JSON.parse(await readFile(path.join(dir,'package.json'),'utf8'));
  assert.equal(pkg.dependencies['@nds/theme-core'],'1.0.0-rc.1');
  assert.equal(pkg.peerDependencies.vue,'^3.5.34');
  for(const file of ['screen.js','blank.js','style-owner.js']){
    const source=await readFile(path.join(dir,'dist',file),'utf8');
    assert.doesNotMatch(source,/@nds\/theme-core|['"]vue['"]|admin\.js/);
  }
  assert.deepEqual(await readFile(path.join(dir,'screen.css')),await readFile(path.join(repo,'packages/theme-runtime/screen.css')));
  await writeFile(path.join(consumer,'consumer.mjs'),`
    import assert from 'node:assert/strict';
    import {ref} from 'vue';
    import {createScreenThemeStyleController,createScreenProductThemeController} from '@nds/theme-runtime/screen';
    import {createThemeStyleController} from '@nds/theme-runtime/admin';
    import {createBlankThemeStyleController} from '@nds/theme-runtime/blank';
    import {createAdminThemeState} from '@nds/theme-runtime/vue';
    import {createStorageCoordinator} from '@nds/theme-runtime/persistence';
    import {parseAssetPolicy,createAssetResolver} from '@nds/theme-runtime/assets';
    assert.equal(typeof document,'undefined');
    const assets=createAssetResolver(parseAssetPolicy({mode:'local'},'https://app.example.test/portal/'),{fetch:()=>{throw Error('Unexpected remote');}});
    assert.equal(await assets.image('studio.font'),null);assert.equal(await assets.loadBrandFont(),false);assets.dispose();
    const blank=createBlankThemeStyleController();blank.apply();blank.dispose();
    const s=createScreenThemeStyleController(); s.apply(); s.dispose();
    const product=createScreenProductThemeController();product.apply('screen');product.apply('blank');product.dispose();
    const a=createThemeStyleController();a.apply({shell:'admin',mode:'light',sideMode:'light',brand:'#0052D9'},true);a.dispose();
    const state=createAdminThemeState(ref('#0052D9'));state.begin();assert.equal(state.change({brandInput:'#0894FA'}),true);assert.equal(state.draft.value.brandInput,'#0894FA');state.cancel();
    const c=createStorageCoordinator();assert.equal(await c.run('theme',()=>true,()=>42),42);
    assert.ok(import.meta.resolve('@nds/theme-runtime/screen.css').endsWith('/screen.css'));
    console.log(JSON.stringify({node:process.version,screenEntry:true,blankEntry:true,adminSSR:true,vueState:true,persistence:true,assetsLocalSSR:true,css:true}));
  `);
  await writeFile(path.join(consumer,'consumer.ts'),`
    import {ref} from 'vue';
    import {createScreenThemeStyleController,createScreenProductThemeController} from '@nds/theme-runtime/screen';
    import {createThemeStyleController,type ThemeStyleSnapshot} from '@nds/theme-runtime/admin';
    import {createBlankThemeStyleController} from '@nds/theme-runtime/blank';
    import {createAdminThemeState} from '@nds/theme-runtime/vue';
    import {createStorageCoordinator} from '@nds/theme-runtime/persistence';
    import {parseAssetPolicy,createAssetResolver,type AssetPolicy,type AssetResolver} from '@nds/theme-runtime/assets';
    const policy:AssetPolicy=parseAssetPolicy({mode:'local'},'https://app.example.test/portal/');
    const assets:AssetResolver=createAssetResolver(policy);assets.dispose();
    const snapshot:ThemeStyleSnapshot={shell:'admin',mode:'light',sideMode:'light',brand:'#0052D9'};
    createThemeStyleController().apply(snapshot,true);createScreenThemeStyleController().apply();createScreenProductThemeController().apply('blank');createBlankThemeStyleController().apply();
    const theme=createAdminThemeState(ref('#0052D9'));theme.begin();
    const result:Promise<number>=createStorageCoordinator().run('x',()=>true,()=>42);
    export {theme,result};
  `);
  const r=spawnSync(process.execPath,['consumer.mjs'],{cwd:consumer,encoding:'utf8'});
  assert.equal(r.status,0,r.stderr);
  console.log(r.stdout.trim());
  run(consumer,['exec','tsc','--noEmit','--module','NodeNext','--target','ES2022','--lib','ES2022,DOM','--strict','consumer.ts']);
  console.log('Packed Runtime/Core actual tarballs, native ESM/SSR, NodeNext type declarations and explicit Screen CSS passed');
} finally { await rm(consumer,{recursive:true,force:true}); }
