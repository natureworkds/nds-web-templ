import assert from 'node:assert/strict';
import test from 'node:test';
import { ADMIN_LAYOUT_LIST, LAYOUT_REGISTRY } from '../../src/layouts/admin/layout-registry.ts';
import { sliceMenuTree, type NavMenuItem } from '../../src/layouts/admin/use-menu-slicer.ts';

const sampleTree: NavMenuItem[] = [
  {
    key: 'workspace',
    label: '工作台',
    children: [
      { key: 'home', label: '首页', path: '/' },
      { key: 'detail', label: '详情', path: '/workspace/detail/42' }
    ]
  },
  {
    key: 'solo',
    label: '单页入口',
    path: '/solo'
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
  const items = [{ key: 'parent', label: '父级', path: '/workspace' }, ...sampleTree];
  for (const { mode } of ADMIN_LAYOUT_LIST) {
    const state = sliceMenuTree(items, mode, '/workspace/detail/73', true, true, 'detail');
    assert.equal(state.activeRootKey, 'workspace');
    assert.equal(state.activeLeafKey, 'detail');
  }
  assert.equal(sampleTree[0]?.children?.[1]?.path, '/workspace/detail/42');
});

test('deep routes preserve their root, default entry and selected leaf in all layouts', () => {
  const tree = [
    {
      key: 'root',
      label: '工作台',
      children: [
        {
          key: 'multi',
          label: '多级菜单',
          children: [
            { key: 'third', label: '三级页面', path: '/third' },
            { key: 'group', label: '三级菜单', children: [{ key: 'fourth', label: '四级页面', path: '/fourth' }] }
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
        if (!item.children) assert.equal(item.path, '/third');
      }
    }
  }
});

test('rail navigation preserves complete labels and explicit local icon metadata', () => {
  const tree = [
    {
      key: 'root',
      label: 'Infrastructure management',
      icon: 'layers',
      children: [{ key: 'leaf', label: 'GIS', icon: 'map', path: '/gis' }]
    },
    { key: 'single', label: 'A long module name', path: '/single' }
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
