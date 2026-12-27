import assert from 'node:assert/strict';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { createAppScaffold } from '../../tools/create/app-scaffold.mjs';
import { createPluginScaffold } from '../../tools/create/plugin-scaffold.mjs';

test('M5 Scaffold: creates standard 3.0 plugin repo with peerDependencies, ADR-0003 container name, and plugin-skill.md', async () => {
  const tmp = await mkdtemp(path.join(os.tmpdir(), 'nds-m5-plugin-'));
  try {
    const out = await createPluginScaffold({
      targetDir: tmp,
      id: 'map-gis',
      version: '1.2.0',
      title: 'GIS 地图插件'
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
    assert.ok(pkg.devDependencies['@module-federation/vite']);
    assert.equal(pkg.devDependencies['@nds/plugin-sdk'], 'file:./vendor/plugin-sdk');

    const vendoredSdkPkg = JSON.parse(await readFile(path.join(tmp, 'vendor/plugin-sdk/package.json'), 'utf8'));
    assert.equal(vendoredSdkPkg.name, '@nds/plugin-sdk');

    const viteCfg = await readFile(path.join(tmp, 'vite.config.ts'), 'utf8');
    assert.match(viteCfg, /name:\s*'map_gis__v1_2_0'/);
    assert.match(viteCfg, /singleton:\s*true/);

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
    const rootApp = await createAppScaffold({ targetDir: tmpRoot, name: 'portal-root', basePath: '/' });
    assert.equal(rootApp.basePath, '/');
    assert.equal(rootApp.productKind, 'hybrid');
    const envRoot = await readFile(path.join(tmpRoot, '.env'), 'utf8');
    assert.match(envRoot, /VITE_BASE_URL=\/\n/);
    assert.match(envRoot, /VITE_NDS_PRODUCT_KIND=hybrid/);

    const subApp = await createAppScaffold({
      targetDir: tmpSub,
      name: 'portal-sub',
      basePath: '/admin-v3',
      productKind: 'admin'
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
    assert.equal(pkgSub.dependencies['@nds/plugin-sdk'], 'workspace:*');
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
    const result = await createAppScaffold({ targetDir: tmp, name: 'screen-app', productKind: 'screen' });
    assert.equal(result.productKind, 'screen');
    assert.match(await readFile(path.join(tmp, '.env'), 'utf8'), /VITE_NDS_PRODUCT_KIND=screen/);
    assert.match(await readFile(path.join(tmp, '.env'), 'utf8'), /VITE_APP_ID=screen-app/);
    assert.ok(await readFile(path.join(tmp, 'packages/theme-core/src/admin-preset-tokens.json'), 'utf8'));
    assert.ok(await readFile(path.join(tmp, 'packages/theme-runtime/src/screen.ts'), 'utf8'));
    assert.ok(await readFile(path.join(tmp, 'packages/theme-studio/src/ThemeStudio.vue'), 'utf8'));
    const studioTsConfig = JSON.parse(await readFile(path.join(tmp, 'packages/theme-studio/tsconfig.json'), 'utf8'));
    assert.equal(studioTsConfig.extends, undefined);
    const studioBuildTsConfig = JSON.parse(await readFile(path.join(tmp, 'packages/theme-studio/tsconfig.build.json'), 'utf8'));
    assert.equal(studioBuildTsConfig.extends, './tsconfig.json');
  } finally {
    await rm(tmp, { recursive: true, force: true });
  }
});
