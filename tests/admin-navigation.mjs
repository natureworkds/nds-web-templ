import assert from 'node:assert/strict';
import { expect } from '@playwright/test';

const layouts = [
  ['top', 'full', false],
  ['mix', 'split', false],
  ['dual-column', 'rail', true],
  ['mix-vertical', 'split', false],
  ['mix-horizontal', 'full', true],
  ['side', 'side', false]
];

const dashboard = ['dashboard', 'dashboard-base', '/dashboard/base', 'dashboard-base-page'];
const workbench = ['workspace', 'workspace-workbench', '/workspace/workbench', 'home-page'];
const dispatch = ['plugins', 'demo-dispatch.view', '/demo-dispatch/view', 'demo-dispatch-view'];
const map = ['plugins', 'demo-map.view', '/demo-map/view', 'demo-map-view'];
const detail = id => ['workspace', 'workspace-detail', '/workspace/detail/' + id, 'workspace-detail-page'];

export async function verifyAdminNavigation(page) {
  const byId = id => page.getByTestId(id);
  const origin = new URL(page.url()).origin;
  for (const [mode, kind, rail] of layouts) {
    const leaf = (key, nav) => byId((nav === 'full' ? 'top-' : '') + 'nav-item-' + key);
    async function openGroup(group, nav) {
      if (nav === 'full') await byId('top-submenu-' + group).hover();
      if (nav === 'split') await byId('top-nav-item-' + group).click();
      if (nav === 'rail') await byId('rail-item-' + group).click();
    }
    async function verify([group, key, path, marker], nav = kind) {
      await expect(byId(marker)).toBeVisible();
      assert.equal(new URL(page.url()).pathname, path, mode);
      if (nav === 'full') await byId('top-submenu-' + group).hover();
      await expect(leaf(key, nav)).toHaveClass(/t-is-active/);
      if (nav === 'split') await expect(byId('top-nav-item-' + group)).toHaveClass(/t-is-active/);
      if (rail) await expect(byId('rail-item-' + group)).toHaveClass(/font-semibold/);
      if (key === 'workspace-detail') await expect(byId('detail-param-id')).toContainText(path.split('/').pop());
    }
    async function navigate(target, nav = kind) {
      await openGroup(target[0], nav);
      await leaf(target[1], nav).click();
      await verify(target, nav);
    }

    await byId('open-settings-btn').click();
    await byId('layout-option-' + mode).click();
    await page.keyboard.press('Escape');
    await page.reload();
    await expect(byId('admin-shell')).toHaveAttribute('data-layout-mode', mode);
    assert.equal(await byId('admin-dual-rail').isVisible(), rail);
    assert.equal(await byId('admin-sider').isVisible(), mode !== 'top');
    assert.equal(await byId('admin-top-nav').isVisible(), kind === 'full' || kind === 'split');
    await navigate(workbench);
    await navigate(detail(42));
    await page.goto(origin + detail(73)[2]);
    await verify(detail(73));
    await page.reload();
    await verify(detail(73));
    await page.goBack();
    await verify(detail(42));
    await page.goForward();
    await verify(detail(73));
    await navigate(map);
    await navigate(dispatch);
    await page.reload();
    await verify(dispatch);

    const plugin = await page.evaluateHandle(() => window.__NDS_PLUGIN_HOST__.activeMap.get('demo-dispatch').plugin);
    await page.evaluate(() => window.__NDS_PLUGIN_HOST__.unloadPlugin('demo-dispatch'));
    await verify(dashboard);
    await openGroup('plugins', kind);
    await expect(leaf(map[1], kind)).toBeVisible();
    await expect(leaf(dispatch[1], kind)).toHaveCount(0);
    await page.evaluate(async p => { await window.__NDS_PLUGIN_HOST__.installPlugin(p); }, plugin);
    await plugin.dispose();
    await navigate(dispatch);
    await navigate(dashboard);

    await byId('open-settings-btn').click();
    await byId('switch-show-header').click();
    await page.keyboard.press('Escape');
    await page.reload();
    await expect(byId('floating-settings-btn')).toBeVisible();
    await expect(byId('admin-top-nav')).toHaveCount(0);
    const hiddenNav = rail ? 'rail' : 'side';
    for (const target of [workbench, dispatch, dashboard]) await navigate(target, hiddenNav);
    if (mode === 'side') {
      // Change layout while the header is already hidden, without changing saved preferences.
      for (const next of ['top', 'mix-vertical', 'side']) {
        await byId('floating-settings-btn').click();
        await byId('layout-option-' + next).click();
        await page.keyboard.press('Escape');
        await expect(byId('admin-shell')).toHaveAttribute('data-layout-mode', next);
        await navigate(workbench, 'side');
        await navigate(dashboard, 'side');
      }
    }
    await byId('floating-settings-btn').click();
    await byId('switch-show-header').click();
    await page.keyboard.press('Escape');
    await expect(byId('open-settings-btn')).toBeVisible();
    await expect(byId('admin-shell')).toHaveAttribute('data-layout-mode', mode);
    assert.equal(await page.evaluate(() => window.__NDS_LAYOUT_STORE__.splitMenu), true);
    await verify(dashboard);
    console.log('Navigation passed', mode);
  }
}
