import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { effectScope, nextTick, reactive, ref, toRef } from 'vue';
import { createLayoutController } from '@nds/shell/layout-controller';
import { DEFAULT_LAYOUT_SETTINGS, sanitizeLayoutSettings, type LayoutSettings } from '@nds/shell/layout';
import { DEFAULT_STYLE_CONFIG } from '../../src/config/style.ts';
import { sanitizeStyleConfig } from '../../src/theme/storage.ts';

test('old combined StyleConfig defaults and 14 actual normalization baselines remain field-identical', () => {
  const data = JSON.parse(readFileSync('tests/fixtures/style-settings-baseline.json','utf8'));
  assert.equal(data.source,'437d979139e93be18ec849b66638bea1371fd943');
  assert.equal(data.cases.length,14);
  assert.deepEqual(DEFAULT_STYLE_CONFIG,data.defaults);
  for (const {raw,expected} of data.cases) {
    assert.deepEqual(sanitizeStyleConfig(raw),expected);
    const layout = sanitizeLayoutSettings(raw);
    assert.equal(Object.hasOwn(layout,'brandTheme'),false);
    assert.equal(Object.hasOwn(layout,'mode'),false);
    for(const [key,value] of Object.entries(layout)) assert.equal(value,expected[key],key);
  }
});

function setup() {
  const scope=effectScope(), narrow=ref(false);
  const settings=reactive({...DEFAULT_LAYOUT_SETTINGS,brandTheme:'#0894FA'});
  const writes:Partial<LayoutSettings>[]=[];
  const controller=scope.run(()=>createLayoutController({
    isSidebarCompact:toRef(settings,'isSidebarCompact'),
    showRailTitle:toRef(settings,'showRailTitle'),
    apply:async patch=>{writes.push({...patch});Object.assign(settings,patch);return true;}
  },{narrowViewport:narrow,home:{path:'/portal/home',name:'home',title:'Home'}}))!;
  return {scope,narrow,settings,writes,controller};
}

test('controller updates only the explicitly assigned layout patch through the shared host adapter',async()=>{
  const {scope,settings,writes,controller:c}=setup();
  try {
    assert.equal(await c.setLayout('dual-column'),true);
    assert.equal(settings.layout,'dual-column');
    assert.deepEqual(writes,[{layout:'dual-column'}]);
    assert.equal(settings.brandTheme,'#0894FA');
    assert.equal(await c.setLayout('bad' as LayoutSettings['layout']),undefined);
    c.layoutExt.showRailTitle=true;
    assert.deepEqual(writes,[{layout:'dual-column'},{showRailTitle:true}]);
    assert.equal(settings.showRailTitle,true);
    settings.showRailTitle=false;
    assert.equal(c.layoutExt.showRailTitle,false,'read must reflect host, not a copied preference');
    c.toggleSidebarCompact();
    assert.equal(settings.isSidebarCompact,true);
    assert.equal(c.resolvedSidebarCompact.value,true);
    assert.deepEqual(writes.at(-1),{isSidebarCompact:true});
  } finally {scope.stop();}
});

test('narrow compact overrides stay transient, reset on width change, and preserve explicit host reconciliation',async()=>{
  const {scope,narrow,settings,writes,controller:c}=setup();
  try {
    narrow.value=true;await nextTick();
    assert.equal(c.resolvedSidebarCompact.value,true);
    c.toggleSidebarCompact();
    assert.equal(c.resolvedSidebarCompact.value,false);
    assert.equal(settings.isSidebarCompact,false);
    assert.deepEqual(writes,[]);
    c.onCompactAssigned(true,true);
    assert.equal(c.resolvedSidebarCompact.value,false);
    c.onCompactAssigned(true);
    assert.equal(c.resolvedSidebarCompact.value,true);
    c.toggleSidebarCompact();assert.equal(c.resolvedSidebarCompact.value,false);
    narrow.value=false;await nextTick();
    assert.equal(c.resolvedSidebarCompact.value,false);
    narrow.value=true;await nextTick();
    assert.equal(c.resolvedSidebarCompact.value,true);
    c.toggleSidebarCompact();c.resetNarrowOverride();
    assert.equal(c.resolvedSidebarCompact.value,true);
    assert.deepEqual(writes,[]);
  }finally{scope.stop();}
});

test('runtime tabs dedupe by path, replace fullPath on query/hash, protect injected home; UI state never persists',()=>{
  const {scope,writes,controller:c}=setup();
  try {
    c.ensureTab('/portal/detail/42','Detail','detail','/portal/detail/42?x=1#map');
    c.ensureTab('/portal/detail/42','Detail revised','detail','/portal/detail/42?x=2');
    assert.equal(c.openTabs.value.length,2);
    assert.deepEqual(c.openTabs.value[1],{name:'detail',path:'/portal/detail/42',title:'Detail revised',fullPath:'/portal/detail/42?x=2'});
    c.ensureTab('/portal/detail/73','Detail 73','detail');
    assert.equal(c.openTabs.value.length,3);
    c.closeTab('/portal/home');assert.equal(c.openTabs.value.length,3);
    c.closeTab('/portal/detail/42');assert.equal(c.openTabs.value.length,2);
    c.setSettingDrawerVisible(true);assert.equal(c.settingDrawerVisible.value,true);
    c.layoutExt.railWidth=72;c.layoutExt.hideSubWhenEmpty=false;
    assert.deepEqual(writes,[]);
  }finally{scope.stop();}
});

test('explicit dispose and Vue scope exit prevent stale layout actions, without rewriting host storage',async()=>{
  for(const method of ['explicit','scope']){
    const {scope,narrow,writes,controller:c}=setup();
    narrow.value=true;await nextTick();c.toggleSidebarCompact();c.setSettingDrawerVisible(true);
    if(method==='explicit')c.dispose();else scope.stop();
    c.dispose();c.toggleSidebarCompact();c.layoutExt.showRailTitle=true;
    assert.equal(await c.setLayout('top'),undefined);
    c.ensureTab('/late','Late');c.setSettingDrawerVisible(true);
    assert.equal(c.openTabs.value.length,1);assert.equal(c.settingDrawerVisible.value,false);assert.deepEqual(writes,[]);
    scope.stop();
  }
});
