import assert from 'node:assert/strict';
import { mkdtemp, readFile, readdir, rm, cp, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test, { before, after } from 'node:test';
import { scaffoldUnitCandidate } from '../scaffold-unit-candidate.mjs';
import { createHash } from 'node:crypto';
import { createAppScaffold } from '../../tools/create/app-scaffold.mjs';
import { createPluginScaffold } from '../../tools/create/plugin-scaffold.mjs';
let fixture: Awaited<ReturnType<typeof scaffoldUnitCandidate>>;
before(async()=>{fixture=await scaffoldUnitCandidate();});
after(async()=>{await fixture?.dispose();});
const candidateDir=()=>fixture.directory;

test('M5 Scaffold: creates standard 3.0 plugin repo with peerDependencies, ADR-0003 container name, and plugin-skill.md', async () => {
  const tmp = await mkdtemp(path.join(os.tmpdir(), 'nds-m5-plugin-'));
  try {
    const out = await createPluginScaffold({
      targetDir: tmp,
      id: 'map-gis',
      version: '1.2.0',
      title: 'GIS 地图插件', candidateDir: candidateDir(), legacyCandidate:true
    });
    assert.equal(out.remoteName, 'map_gis__v1_2_0');

    const pkg = JSON.parse(await readFile(path.join(tmp, 'package.json'), 'utf8'));
    assert.equal(pkg.name, '@nds-plugin/map-gis');
    assert.equal(pkg.packageManager, 'pnpm@10.29.2');
    assert.ok(pkg.peerDependencies.vue);
    assert.ok(pkg.peerDependencies.pinia);
    assert.ok(pkg.peerDependencies['vue-router']);
    assert.ok(pkg.peerDependencies['tdesign-vue-next']);
    assert.ok(pkg.peerDependencies['@nds/plugin-sdk']);
    assert.ok(pkg.devDependencies.vite);
    assert.equal(pkg.scripts.typecheck, 'vue-tsc --noEmit');
    assert.equal(pkg.devDependencies['vue-tsc'], '3.2.8');
    const tsconfig = JSON.parse(await readFile(path.join(tmp, 'tsconfig.json'), 'utf8'));
    assert.ok(tsconfig.include.includes('src/**/*.vue'));
    assert.match(await readFile(path.join(tmp, 'src/vite-env.d.ts'), 'utf8'), /vite\/client/);
    assert.match(await readFile(path.join(tmp, 'src/components/PluginView.vue'), 'utf8'), /defineProps/);
    assert.deepEqual(await readFile(path.join(tmp, 'scripts/plugin-manifest.mjs')), await readFile('build/scripts/plugin-manifest.mjs'));
    assert.ok(pkg.devDependencies['@module-federation/vite']);
    assert.match(pkg.devDependencies['@nds/plugin-sdk'], /^file:vendor\/nds-packages\/nds-plugin-sdk-3\.0\.0\.tgz$/);
    const lock=JSON.parse(await readFile(path.join(tmp,'vendor/nds-packages/candidate.lock.json'),'utf8'));
    assert.deepEqual(lock.packages.map((p:{name:string})=>p.name),['@nds/plugin-sdk']);
    const bytes=await readFile(path.join(tmp,'vendor/nds-packages',lock.packages[0].archive));
    assert.equal(createHash('sha256').update(bytes).digest('hex'),lock.packages[0].sha256);
    assert.ok(!(await readdir(path.join(tmp,'vendor'))).includes('plugin-sdk'));

    const viteCfg = await readFile(path.join(tmp, 'vite.config.ts'), 'utf8');
    assert.match(viteCfg, /name:\s*'map_gis__v1_2_0'/);
    assert.match(viteCfg, /singleton:\s*true/);
    assert.doesNotMatch(viteCfg,/candidate\.mjs|target\.mjs|v3-options\.mjs/);

    const skillMd = await readFile(path.join(tmp, 'plugin-skill.md'), 'utf8');
    assert.match(skillMd, /map-gis\.ping/);
  } finally {
    await rm(tmp, { recursive: true, force: true });
  }
});

test('M5 Scaffold: creates 3.0 app scaffold for both root path and subpath without leaking template verification links', async () => {
  const tmpRoot = await mkdtemp(path.join(os.tmpdir(), 'nds-m5-app-root-'));
  const tmpSub = await mkdtemp(path.join(os.tmpdir(), 'nds-m5-app-sub-'));
  try {
    const rootApp = await createAppScaffold({ targetDir: tmpRoot, name: 'portal-root', basePath: '/', candidateDir: candidateDir(), legacyCandidate:true });
    assert.equal(rootApp.basePath, '/');
    assert.equal(rootApp.productKind, 'hybrid');
    const envRoot = await readFile(path.join(tmpRoot, '.env'), 'utf8');
    assert.match(envRoot, /VITE_BASE_URL=\/\n/);
    assert.match(envRoot, /VITE_NDS_PRODUCT_KIND=hybrid/);

    const subApp = await createAppScaffold({
      targetDir: tmpSub,
      name: 'portal-sub',
      basePath: '/admin-v3',
      productKind: 'admin', candidateDir: candidateDir(), legacyCandidate:true, appId: 'stable-sub', pluginVersion: '1.2.3'
    });
    assert.equal(subApp.basePath, '/admin-v3/');
    assert.equal(subApp.productKind, 'admin');
    assert.ok(subApp.copiedFiles >= 14, 'Expected full runnable app entry & plugin build scripts to be generated');
    const envSub = await readFile(path.join(tmpSub, '.env'), 'utf8');
    assert.match(envSub, /VITE_BASE_URL=\/admin-v3\/\n/);
    assert.match(envSub, /VITE_NDS_PRODUCT_KIND=admin/);

    // Verify real app entry, host runtime, features, patch, workspace & plugin build scripts exist in generated app
    const pkgSub = JSON.parse(await readFile(path.join(tmpSub, 'package.json'), 'utf8'));
    assert.equal(pkgSub.packageManager, 'pnpm@10.29.2');
    assert.match(pkgSub.dependencies['@nds/plugin-sdk'], /^file:vendor\/nds-packages\//);
    assert.equal(pkgSub.version,'1.2.3');
    const descriptor=JSON.parse(await readFile(path.join(tmpSub,'config/nds-app.json'),'utf8'));
    assert.equal(descriptor.appId,'stable-sub');assert.equal(descriptor.pluginId,'stable-sub-business');
    assert.equal(descriptor.version,'1.2.3');assert.equal(descriptor.routeShell,'admin');
    assert.ok(!(await readdir(tmpSub)).includes('packages'));
    assert.match(await readFile(path.join(tmpSub,'src/plugin-export.ts'),'utf8'),/generatedBusinessPlugin/);
    assert.match(await readFile(path.join(tmpSub,'src/plugins/registry.ts'),'utf8'),/generatedBusinessPlugin/);
    assert.equal(
      pkgSub.dependencies['quasar-app-extension-nds-request-api'],
      'file:vendor/nds-request-api-3.0.0-rc.1.tgz'
    );

    const quasarCfg = await readFile(path.join(tmpSub, 'quasar.config.ts'), 'utf8');
    const proxyCfg = await readFile(path.join(tmpSub, 'build/config/proxy.ts'), 'utf8');
    const pluginsBoot = await readFile(path.join(tmpSub, 'src/boot/plugins.ts'), 'utf8');
    const routerIdx = await readFile(path.join(tmpSub, 'src/router/index.ts'), 'utf8');
    const mapFeature = await readFile(path.join(tmpSub, 'src/features/demo-map/index.ts'), 'utf8');
    const workspaceYaml = await readFile(path.join(tmpSub, 'pnpm-workspace.yaml'), 'utf8');
    const pluginBuildCfg = await readFile(path.join(tmpSub, 'build/vite.plugin.config.ts'), 'utf8');
    const manifestEmitter = await readFile(path.join(tmpSub, 'build/scripts/emit-plugin-manifest.mjs'), 'utf8');
    assert.match(quasarCfg, /defineConfig/);
    assert.match(proxyCfg, /createViteProxy/);
    assert.match(pluginsBoot, /createPluginHost/);
    assert.match(routerIdx, /createRouter/);
    assert.match(mapFeature, /demoMapPlugin/);
    assert.match(workspaceYaml, /@quasar\/app-vite@3\.10\.2/);
    assert.match(pluginBuildCfg, /plugin-export\.ts/);
    assert.match(manifestEmitter, /manifest\.json/);
    assert.deepEqual(await readFile(path.join(tmpSub, 'build/scripts/plugin-manifest.mjs')),await readFile('build/scripts/plugin-manifest.mjs'));

    const readme = await readFile(path.join(tmpSub, 'README.md'), 'utf8');
    assert.ok(!readme.includes('docs/verification/'), 'Generated app README must not leak template verification links');
    assert.match(readme, /pnpm build:plugin/);
  } finally {
    await rm(tmpRoot, { recursive: true, force: true });
    await rm(tmpSub, { recursive: true, force: true });
  }
});

test('M5 Scaffold: explicit screen product and invalid product rejected before writes', async () => {
  const tmp = await mkdtemp(path.join(os.tmpdir(), 'nds-m5-product-'));
  try {
    await assert.rejects(
      createAppScaffold({ targetDir: tmp, name: 'screen-app', productKind: 'invalid' }),
      /Product kind/
    );
    assert.deepEqual(await readdir(tmp), []);
    const result = await createAppScaffold({ targetDir: tmp, name: 'screen-app', productKind: 'screen', candidateDir: candidateDir(), legacyCandidate:true });
    assert.equal(result.productKind, 'screen');
    assert.match(await readFile(path.join(tmp, '.env'), 'utf8'), /VITE_NDS_PRODUCT_KIND=screen/);
    assert.match(await readFile(path.join(tmp, '.env'), 'utf8'), /VITE_APP_ID=screen-app/);
    assert.ok(!(await readdir(tmp)).includes('packages'));
    const lock=JSON.parse(await readFile(path.join(tmp,'vendor/nds-packages/candidate.lock.json'),'utf8'));
    assert.equal(lock.packages.length,10);
    assert.ok(lock.packages.some((p:{name:string})=>p.name==='@nds/access'));
    const descriptor=JSON.parse(await readFile(path.join(tmp,'config/nds-app.json'),'utf8'));
    assert.deepEqual(descriptor.shells,['screen']);
    assert.equal(descriptor.routeShell,'screen');
  } finally {
    await rm(tmp, { recursive: true, force: true });
  }
});

test('M3 Scaffold: reject occupied targets, reserved identity and altered archive before writes',async()=>{
  const root=await mkdtemp(path.join(os.tmpdir(),'nds-scaffold-negative-'));
  try{
    const occupied=path.join(root,'occupied');await writeFile(path.join(root,'keep.txt'),'original');
    await assert.rejects(createAppScaffold({targetDir:root,name:'occupied',candidateDir:candidateDir(), legacyCandidate:true}),/not empty/);
    assert.equal(await readFile(path.join(root,'keep.txt'),'utf8'),'original');
    await assert.rejects(createAppScaffold({targetDir:occupied,name:'reserved',pluginId:'demo-map',candidateDir:candidateDir(), legacyCandidate:true}),/reserved/);
    const bad=path.join(root,'bad-candidate');await cp(candidateDir(),bad,{recursive:true});
    const manifest=JSON.parse(await readFile(path.join(bad,'compatibility.json'),'utf8'));
    const sdk=manifest.packages.find((p:{name:string})=>p.name==='@nds/plugin-sdk');
    await writeFile(path.join(bad,sdk.archive),'tampered');
    await assert.rejects(createPluginScaffold({targetDir:occupied,id:'corrupt',candidateDir:bad,legacyCandidate:true}),/digest mismatch/);
    assert.deepEqual((await readdir(root)).sort(),['bad-candidate','keep.txt']);
  }finally{await rm(root,{recursive:true,force:true});}
});

test('Scaffold preflight rejects unsafe base, identity and title without creating output', async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'nds-scaffold-preflight-'));
  try {
    const targetDir = path.join(root, '新建 workspace');
    for (const basePath of ['//unsafe', '/foo/%2e%2e/bar', '/foo/%2f/bar', '/foo//bar']) {
      await assert.rejects(createAppScaffold({ targetDir, name: 'portal', basePath, candidateDir: candidateDir(), legacyCandidate:true }), /deployment base/);
    }
    for (const id of ['con', 'screen', 'demo-map', 'workspace']) {
      await assert.rejects(createPluginScaffold({ targetDir, id, candidateDir: candidateDir(), legacyCandidate:true }), /reserved/);
    }
    await assert.rejects(createPluginScaffold({ targetDir, id: 'portal-plugin', title: 'unsafe\ntext', candidateDir: candidateDir(), legacyCandidate:true }), /title/);
    assert.deepEqual(await readdir(root), []);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
