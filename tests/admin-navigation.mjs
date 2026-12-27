import assert from 'node:assert/strict';
import { expect } from '@playwright/test';
import { waitForDurableStyle } from './e2e/durable-style.mjs';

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

export async function expandSideGroup(page, key) {
  const group = page.getByTestId('submenu-' + key);
  if (!(await group.evaluate(el => el.classList.contains('t-is-opened')))) {
    await group.locator(':scope > .t-menu__item').click();
  }
  await expect(group).toHaveClass(/t-is-opened/);
  // The open class is set before the submenu's slide finishes. During the
  // original click race the pointer pressed Dispatch but released Map as the
  // expanding list moved; the click landed on the submenu container instead.
  // Wait for real TDesign motion, including a sibling closing under mutex,
  // without disabling animations, forcing clicks or relaxing route assertions.
  const sider = page.getByTestId('admin-sider');
  await sider.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  await expect(sider.locator('.t-slide-down-enter-active, .t-slide-down-leave-active')).toHaveCount(0);
}

// The live window location is the authoritative browser address; Playwright's
// page.url() is a cached frame-event observation. Keep the exact target-path
// requirement, and record both values plus router/history on any discrepancy.
async function verifyBrowserPath(page, expected, label) {
  const read = () =>
    page.evaluate(() => ({
      location: window.location.pathname,
      history: window.history.state?.current ?? null,
      route: document.querySelector('#q-app')?.__vue_app__?.config.globalProperties.$route?.fullPath ?? null
    }));
  const first = await read();
  try {
    await expect.poll(async () => (await read()).location, { message: label + ' actual browser path' }).toBe(expected);
  } catch (error) {
    console.error(
      'Navigation actual path evidence',
      JSON.stringify({ label, expected, first, final: await read(), playwrightPath: new URL(page.url()).pathname })
    );
    throw error;
  }
  const final = await read();
  assert.equal(final.location, expected, label);
  const cached = new URL(page.url()).pathname;
  if (first.location !== expected || cached !== expected)
    console.log(
      'Navigation address evidence',
      JSON.stringify({ label, expected, first, final, playwrightPath: cached })
    );
}

export async function verifyAdminNavigation(page) {
  const byId = id => page.getByTestId(id);
  const origin = new URL(page.url()).origin;
  page.on('console', message => {
    if (/throttl|navigation rate|pushstate|replacestate/i.test(message.text()))
      console.log('Navigation console evidence', message.type(), message.text());
  });
  for (const [mode, kind, rail] of layouts) {
    const leaf = (key, nav) => byId((nav === 'full' ? 'top-' : '') + 'nav-item-' + key);
    async function openGroup(group, nav) {
      if (nav === 'full') await byId('top-submenu-' + group).hover();
      if (nav === 'split') await byId('top-nav-item-' + group).click();
      if (nav === 'side') await expandSideGroup(page, group);
      if (nav === 'rail') await byId('rail-item-' + group).click();
    }
    async function verify([group, key, path, marker], nav = kind) {
      await expect(byId(marker)).toBeVisible();
      await verifyBrowserPath(page, path, mode + ' router path');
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
    await waitForDurableStyle(page,{layout:mode},'layout '+mode);
    await page.reload();
    await expect(byId('admin-shell')).toHaveAttribute('data-layout-mode', mode);
    assert.equal(await byId('admin-dual-rail').isVisible(), rail);
    assert.equal(await byId('admin-sider').isVisible(), mode !== 'top');
    assert.equal(await byId('admin-top-nav').isVisible(), kind === 'full' || kind === 'split');
    await navigate(workbench);
    await verifyNestedMenu(page, kind);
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
    await page.evaluate(async p => {
      await window.__NDS_PLUGIN_HOST__.installPlugin(p);
    }, plugin);
    await plugin.dispose();
    await navigate(dispatch);
    await navigate(dashboard);

    await byId('open-settings-btn').click();
    await byId('switch-show-header').click();
    await page.keyboard.press('Escape');
    await waitForDurableStyle(page,{showHeader:false},'hide header '+mode);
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
    await waitForDurableStyle(page,{showHeader:true},'show header '+mode);
    await expect(byId('open-settings-btn')).toBeVisible();
    await expect(byId('admin-shell')).toHaveAttribute('data-layout-mode', mode);
    assert.equal(await page.evaluate(() => window.__NDS_LAYOUT_STORE__.splitMenu), true);
    await verify(dashboard);
    console.log('Navigation passed', mode);
  }
}

// Start from the workspace group, as a user would after opening the workbench.
export async function verifyNestedMenu(page, kind) {
  const popup = kind === 'full';
  const get = key => page.getByTestId((popup ? 'top-' : '') + key);
  async function expand(level) {
    const groups = ['workspace-multi'];
    if (popup) groups.unshift('workspace');
    if (level === 4) groups.push('workspace-third');
    for (const key of groups) {
      const group = get('submenu-' + key);
      if (popup) await group.hover();
      else await expandSideGroup(page, key);
    }
  }
  for (const level of [3, 4]) {
    const key = 'workspace-level-' + level;
    await expand(level);
    await get('nav-item-' + key).click();
    await expect(page.getByTestId(key + '-page')).toBeVisible();
    await verifyBrowserPath(page, '/workspace/menu/level-' + level, kind + ' nested navigation');
    await page.reload();
    await expect(page.getByTestId(key + '-page')).toBeVisible();
    if (popup) await expand(level);
    const selected = get('nav-item-' + key);
    await expect(selected).toBeVisible();
    await expect(selected).toHaveClass(/t-is-active/);
    if (kind === 'split') await expect(page.getByTestId('top-nav-item-workspace')).toHaveClass(/t-is-active/);
    if (kind === 'rail') await expect(page.getByTestId('rail-item-workspace')).toHaveClass(/font-semibold/);
  }
}
