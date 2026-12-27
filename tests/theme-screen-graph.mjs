import assert from 'node:assert/strict';
import path from 'node:path';
import { readFile, readdir } from 'node:fs/promises';

const [graphFile, dist] = process.argv.slice(2);
assert.ok(graphFile && dist, 'Usage: node tests/theme-screen-graph.mjs <graph.json> <screen dist>');
const { chunks } = JSON.parse(await readFile(graphFile, 'utf8'));
assert.ok(Array.isArray(chunks) && chunks.length);
const modules = chunks.flatMap(c => c.modules.filter(m => m.renderedLength > 0).map(m => ({
  chunk:c.file, originalId:m.id,
  id:m.id.replace(/^.*(?:^|\/)node_modules\/@nds\/([^/]+)\//,'packages/$1/')
})));
const forbidden = modules.filter(m => /(?:^|\/)(?:src\/(?:layouts\/admin\/|stores\/layout\.ts|boot\/app\.ts|pages\/(?:dashboard\/|home\/|workspace\/|embedded\/|custom-portal\/)|layouts\/custom\/|router\/host-navigation\.ts)|packages\/theme-studio\/|packages\/theme-runtime\/dist\/(?:admin|vue|editor-context|persistence|system-mode|assets-vue)\.js|packages\/theme-core\/dist\/|packages\/shell\/dist\/(?:layout|navigation|layout-controller|admin)\.js)/.test(m.id));
const positives = ['src/ScreenApp.vue', 'src/boot/app-screen.ts', 'src/router/screen-index.ts', 'packages/theme-runtime/dist/screen.js', 'packages/shell/dist/screen.js', 'packages/shell/dist/blank.js', 'packages/platform-runtime/dist/plugins/plugin-host.js'];
const missing = positives.filter(p => !modules.some(m => (m.id === p || m.id.startsWith(p + '?')) &&
  (!process.env.NDS_EXPECT_INSTALLED_PACKAGES || !p.startsWith('packages/') || /node_modules\/@nds\//.test(m.originalId))));
const files = await readdir(path.join(dist,'assets'));
const studioAssets = files.filter(f => /ThemeStudio|ThemeDock|ThemeFilePanel/i.test(f));
const adminCss=[];
const adminCode=[];
for(const name of files.filter(f=>f.endsWith('.js'))){
  const js=await readFile(path.join(dist,'assets',name),'utf8');
  if(/theme-workbench|nds-admin-header|admin-tab-bar/.test(js))adminCode.push(name);
}
for(const name of files.filter(f=>f.endsWith('.css'))){
  const css=await readFile(path.join(dist,'assets',name),'utf8');
  if(/\.theme-studio\b|\.theme-dock\b|--nds-header-height\s*:|--nds-rail-row-height\s*:/.test(css))adminCss.push(name);
}
console.log(JSON.stringify({chunks:chunks.length,renderedModules:modules.length,missing,forbidden,studioAssets,adminCss,adminCode},null,2));
assert.deepEqual(forbidden, [], 'Screen dist must not emit Admin shell/store/route pages or Admin theme compiler/Studio');
assert.deepEqual(missing, [], 'The actual Screen product entry/boot/router/runtime must be present');
assert.deepEqual(studioAssets, []);
assert.deepEqual(adminCode, [], 'Actual JS assets must not contain Admin UI code');
assert.deepEqual(adminCss, [], 'Admin structural CSS and theme editor selectors must not leak into Screen');
