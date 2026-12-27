import assert from 'node:assert/strict';
import test from 'node:test';
import { ADMIN_LAYOUT_LIST, LAYOUT_REGISTRY } from '@nds/shell/layout';
import { sliceMenuTree, routeTargetPath, menuEntries, isNavTarget, type NavItem, type NavTarget } from '@nds/shell/navigation';

const sampleTree: NavItem[] = [
  {
    key: 'workspace',
    label: '工作台',
    children: [
      { key: 'home', label: '首页', target: { type: 'route', path: '/' } },
      { key: 'detail', label: '详情', target: { type: 'route', path: '/workspace/detail/42' } }
    ]
  },
  {
    key: 'solo',
    label: '单页入口',
    target: { type: 'route', path: '/solo' }
  }
];

test('LAYOUT_REGISTRY: exposes all 6 enterprise navigation layouts declaratively', () => {
  assert.equal(ADMIN_LAYOUT_LIST.length, 6);
  assert.deepEqual(Object.keys(LAYOUT_REGISTRY), [
    'side',
    'top',
    'mix',
    'dual-column',
    'mix-vertical',
    'mix-horizontal'
  ]);
});

test('sliceMenuTree: slices top/rail/side menus accurately across all 6 modes and hideSubWhenEmpty', () => {
  const side = sliceMenuTree(sampleTree, 'side', '/workspace/detail/42');
  assert.equal(side.topItems.length, 0);
  assert.equal(side.railItems.length, 0);
  assert.equal(side.sideItems.length, 2);
  assert.equal(side.showSubSider, true);

  const top = sliceMenuTree(sampleTree, 'top', '/workspace/detail/42');
  assert.equal(top.topItems.length, 2);
  assert.equal(top.sideItems.length, 0);
  assert.equal(top.showSubSider, false);

  const mix = sliceMenuTree(sampleTree, 'mix', '/workspace/detail/42');
  assert.equal(mix.topItems.length, 2);
  assert.equal(mix.sideItems.length, 2);
  assert.equal(mix.activeRootKey, 'workspace');
  assert.equal(mix.activeLeafKey, 'detail');

  const dual = sliceMenuTree(sampleTree, 'dual-column', '/workspace/detail/42');
  assert.equal(dual.railItems.length, 2);
  assert.equal(dual.sideItems.length, 2);

  // hideSubWhenEmpty hides sub-sider when active root has no children
  const dualSolo = sliceMenuTree(sampleTree, 'dual-column', '/solo', true);
  assert.equal(dualSolo.sideItems.length, 0);
  assert.equal(dualSolo.showSubSider, false);

  const mixH = sliceMenuTree(sampleTree, 'mix-horizontal', '/workspace/detail/42');
  assert.equal(mixH.topItems.length, 2);
  assert.equal(mixH.railItems.length, 2);
  assert.equal(mixH.sideItems.length, 2);

  // splitMenu=false on mix-vertical keeps full menu tree in sider and clears top split nav
  const mixVNoSplit = sliceMenuTree(sampleTree, 'mix-vertical', '/workspace/detail/42', true, false);
  assert.equal(mixVNoSplit.topItems.length, 0);
  assert.equal(mixVNoSplit.sideItems.length, 2);
  assert.equal(mixVNoSplit.sideItems[0].key, 'workspace');
});

test('named routes win over path prefixes without rewriting the default click target', () => {
  const items: NavItem[] = [{ key: 'parent', label: '父级', target: { type: 'route', path: '/workspace' } }, ...sampleTree];
  for (const { mode } of ADMIN_LAYOUT_LIST) {
    const state = sliceMenuTree(items, mode, '/workspace/detail/73', true, true, 'detail');
    assert.equal(state.activeRootKey, 'workspace');
    assert.equal(state.activeLeafKey, 'detail');
  }
  assert.equal(routeTargetPath(sampleTree[0]?.children?.[1]?.target), '/workspace/detail/42');
});

test('deep routes preserve their root, default entry and selected leaf in all layouts', () => {
  const tree: NavItem[] = [
    {
      key: 'root',
      label: '工作台',
      children: [
        {
          key: 'multi',
          label: '多级菜单',
          children: [
            { key: 'third', label: '三级页面', target: { type: 'route', path: '/third' } },
            { key: 'group', label: '三级菜单', children: [{ key: 'fourth', label: '四级页面', target: { type: 'route', path: '/fourth' } }] }
          ]
        }
      ]
    }
  ];
  for (const { mode } of ADMIN_LAYOUT_LIST) {
    for (const name of [undefined, 'fourth']) {
      const result = sliceMenuTree(tree, mode, name ? '/other' : '/fourth', true, true, name);
      assert.equal(result.activeRootKey, 'root');
      assert.equal(result.activeLeafKey, 'fourth');
      for (const item of [...result.topItems, ...result.railItems]) {
        if (!item.children) assert.equal(routeTargetPath(item.target), '/third');
      }
    }
  }
});

test('rail navigation preserves complete labels and explicit local icon metadata', () => {
  const tree: NavItem[] = [
    {
      key: 'root',
      label: 'Infrastructure management',
      icon: 'layers',
      children: [{ key: 'leaf', label: 'GIS', icon: 'map', target: { type: 'route', path: '/gis' } }]
    },
    { key: 'single', label: 'A long module name', target: { type: 'route', path: '/single' } }
  ];
  for (const mode of ['dual-column', 'mix-horizontal'] as const) {
    const sliced = sliceMenuTree(tree, mode, '/gis');
    assert.equal(sliced.activeRootLabel, 'Infrastructure management');
    assert.equal(sliced.railItems[0]?.icon, 'layers');
    assert.equal(sliced.railItems[0]?.shortLabel, undefined);
    assert.equal(sliced.sideItems[0]?.icon, 'map');
    assert.equal(sliced.railItems[1]?.label, 'A long module name');
  }
  assert.equal(sliceMenuTree(tree, 'mix', '/gis').topItems[0]?.icon, 'layers');
});

test('route, iframe and external menu targets are distinct; lookup never treats IDs as router paths', () => {
  const iframe: NavTarget = { type: 'iframe', resourceId: 'gis.viewer' };
  const external: NavTarget = { type: 'external', linkId: 'help.portal', open: 'new-tab' };
  const tree: NavItem[] = [
    { key: 'root', label: '服务', children: [
      { key: 'gis', label: 'GIS', target: iframe },
      { key: 'help', label: '帮助', target: external },
      { key: 'page', label: '页面', target: { type: 'route', path: '/page' } }
    ] }
  ];
  assert.deepEqual(menuEntries(tree).map(entry => entry.target), [iframe,external,{type:'route',path:'/page'}]);
  assert.equal(routeTargetPath(iframe),undefined);
  assert.equal(routeTargetPath(external),undefined);
  for (const {mode} of ADMIN_LAYOUT_LIST) {
    const state=sliceMenuTree(tree,mode,'/iframe/gis',true,true,'gis');
    assert.equal(state.activeRootKey,'root'); assert.equal(state.activeLeafKey,'gis');
    const page=sliceMenuTree(tree,mode,'/page');
    assert.equal(page.activeLeafKey,'page');
  }
  assert.deepEqual(sliceMenuTree(tree,'dual-column','/page').railItems[0]?.target,iframe);
  assert.deepEqual(sliceMenuTree(tree,'mix','/page').topItems[0]?.target,iframe);
});

test('invalid targets cannot become navigable leaves; valid external IDs still require host lookup', () => {
  const invalid: unknown[]=[
    undefined, null, {}, {type:'route',path:'https://example.com'}, {type:'route',path:'//example.com'},
    {type:'route',path:'/\\external'}, {type:'route',path:'/a\n/b'}, {type:'iframe',resourceId:'https://example.com'},
    {type:'iframe',resourceId:'gis',url:'https://example.com'}, {type:'external',linkId:'../evil',open:'new-tab'},
    {type:'external',linkId:'help',open:'popup'}, {type:'external',linkId:'help',open:'new-tab',path:'/foo'}
  ];
  for (const target of invalid) assert.equal(isNavTarget(target),false,JSON.stringify(target));
  assert.equal(isNavTarget({type:'external',linkId:'help.portal',open:'same-tab'}),true);
  assert.equal(isNavTarget({type:'iframe',resourceId:'gis.viewer'}),true);
  assert.equal(isNavTarget({type:'route',path:'/assets/42?inspect=1#map'}),true);
  const bad = {key:'bad',label:'Broken',target:{type:'route',path:'//example.com'}} as NavItem;
  assert.deepEqual(menuEntries([bad]),[]);
  assert.equal(sliceMenuTree([bad],'dual-column','/other').activeLeafKey,'');
});

test('empty and missing menu states preserve the existing fallback and hideSubWhenEmpty semantics', () => {
  for (const {mode} of ADMIN_LAYOUT_LIST) {
    const state=sliceMenuTree([],mode,'/unknown');
    assert.equal(state.activeRootKey,''); assert.equal(state.activeLeafKey,'');
    assert.equal(state.topItems.length+state.sideItems.length+state.railItems.length,0);
  }
  const empty: NavItem[]=[{key:'group',label:'空分组',children:[]}];
  const hidden=sliceMenuTree(empty,'dual-column','/unknown',true);
  assert.equal(hidden.showSubSider,false);assert.equal(hidden.railItems[0]?.target,undefined);
  assert.equal(sliceMenuTree(empty,'dual-column','/unknown',false).showSubSider,true);
  assert.equal(sliceMenuTree(sampleTree,'mix','/unknown').activeLeafKey,'home');
});
