import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

async function verifyDarkModeAndCollapse(page, screenshotDir) {
  const layouts = ['side', 'top', 'mix', 'dual-column', 'mix-vertical', 'mix-horizontal'];
  const readMode = () =>
    page.evaluate(() => ({
      global: document.documentElement.getAttribute('theme-mode'),
      side: document.documentElement.getAttribute('side-mode'),
      saved: window.__NDS_LAYOUT_STORE__.sideMode,
      backgrounds: [...document.querySelectorAll('[data-testid=admin-sider], [data-testid=admin-dual-rail]')].map(
        el => getComputedStyle(el).backgroundColor
      )
    }));
  await page.getByTestId('open-settings-btn').click();
  for (const layout of layouts) {
    await page.getByTestId(`layout-option-${layout}`).click();
    await page.getByTestId('theme-mode-dark').click();
    const dark = await readMode();
    assert.deepEqual(
      { global: dark.global, side: dark.side, saved: dark.saved },
      { global: 'dark', side: 'dark', saved: 'light' }
    );
    assert.equal(dark.backgrounds.length > 0, layout !== 'top', layout);
    assert.ok(
      dark.backgrounds.every(x => x === 'rgb(36, 36, 36)'),
      JSON.stringify({ layout, dark })
    );
    assert.equal(
      await page.locator('[data-testid=admin-sider] .t-menu--dark').count(),
      layout === 'top' ? 0 : 1,
      layout
    );
    assert.equal(await page.getByTestId('toggle-sidebar-btn').count(), 0, layout);
    assert.equal(await page.getByTestId('sider-collapse-btn').count(), layout === 'top' ? 0 : 1, layout);
    await page.getByTestId('theme-mode-light').click();
    const light = await readMode();
    assert.equal(light.side, 'light', layout);
    assert.equal(
      await page.locator('[data-testid=admin-sider] .t-menu--light').count(),
      layout === 'top' ? 0 : 1,
      layout
    );
    assert.ok(
      light.backgrounds.every(x => x === 'rgb(255, 255, 255)'),
      JSON.stringify({ layout, light })
    );
  }
  await page.getByTestId('layout-option-side').click();
  await page.getByTestId('theme-mode-dark').click();
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.querySelector('[data-testid=setting-drawer].t-drawer--open'));
  await page.screenshot({ path: path.join(screenshotDir, 'dashboard-dark-sidebar.png') });
  await page.reload({ waitUntil: 'networkidle' });
  assert.equal((await readMode()).side, 'dark');
  // A single sidebar footer control must still fold and expand in desktop and narrow layouts.
  await page.getByTestId('sider-collapse-btn').click();
  assert.equal(await page.evaluate(() => window.__NDS_LAYOUT_STORE__.resolvedSidebarCompact), true);
  await page.getByTestId('sider-collapse-btn').click();
  assert.equal(await page.evaluate(() => window.__NDS_LAYOUT_STORE__.resolvedSidebarCompact), false);
  await page.getByTestId('open-settings-btn').click();
  await page.getByTestId('theme-mode-auto').click();
  await page.emulateMedia({ colorScheme: 'light' });
  await page.waitForFunction(() => document.documentElement.getAttribute('side-mode') === 'light');
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.waitForFunction(() => document.documentElement.getAttribute('side-mode') === 'dark');
  await page.getByTestId('theme-mode-light').click();
  await page.emulateMedia({ colorScheme: 'light' });
  await page.getByTestId('side-mode-dark').click();
  await page.getByTestId('theme-mode-dark').click();
  await page.getByTestId('theme-mode-light').click();
  assert.equal((await readMode()).side, 'dark');
  assert.equal((await readMode()).saved, 'dark');
  await page.getByTestId('reset-theme-btn').click();
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.querySelector('[data-testid=setting-drawer].t-drawer--open'));
  console.log('Global dark sidebar, system theme, six layouts and single collapse control passed');
}

export async function verifyAdminConfiguration(page, screenshotDir) {
  await verifyDarkModeAndCollapse(page, screenshotDir);
  // Official defaults and individual global controls must change the actual UI, not just JSON.
  assert.equal(await page.getByTestId('admin-tab-bar').count(), 0);
  assert.equal(await page.getByTestId('admin-breadcrumb').count(), 0);
  await page.getByTestId('open-settings-btn').click();
  await page.getByTestId('side-mode-dark').click();
  assert.equal(await page.getByTestId('admin-sider').getAttribute('data-side-mode'), 'dark');
  assert.equal(await page.locator('[data-testid=admin-sider] .t-menu--dark').count(), 1);
  assert.equal(await page.evaluate(() => document.documentElement.getAttribute('theme-mode')), 'light');
  await page.getByTestId('switch-use-tabs').click();
  await page.getByTestId('switch-show-breadcrumb').click();
  assert.equal(await page.getByTestId('admin-tab-bar').isVisible(), true);
  assert.equal(await page.getByTestId('admin-breadcrumb').isVisible(), true);
  await page.getByTestId('switch-menu-mutex').click();
  assert.equal(await page.evaluate(() => window.__NDS_LAYOUT_STORE__.menuAutoCollapsed), true);
  await page.getByTestId('switch-sidebar-fixed').click();
  await page.getByTestId('switch-header-fixed').click();
  assert.equal(await page.getByTestId('admin-header-content').evaluate(el => getComputedStyle(el).position), 'static');
  await page.getByTestId('switch-footer-aside').click();
  assert.equal(
    await page.getByTestId('admin-footer').evaluate(el => el.parentElement?.getAttribute('data-shell')),
    'admin'
  );
  await page.getByTestId('open-custom-color').click();
  await page.locator('.t-color-picker__panel').waitFor();
  const before = await page.evaluate(() => window.__NDS_LAYOUT_STORE__.brandTheme);
  const saturation = page.locator('.t-color-picker__saturation');
  await saturation.click({ position: { x: 50, y: 40 } });
  await page.waitForFunction(previous => window.__NDS_LAYOUT_STORE__.brandTheme !== previous, before);
  await page.getByTestId('open-custom-color').click();
  await page.keyboard.press('Escape');
  await page.reload({ waitUntil: 'networkidle' });
  await page.getByTestId('dashboard-base-page').waitFor();
  assert.equal(await page.getByTestId('admin-sider').getAttribute('data-side-mode'), 'dark');
  const restored = await page.evaluate(() => window.__NDS_LAYOUT_STORE__.snapshotStyleConfig());
  assert.equal(restored.menuAutoCollapsed, true);
  assert.equal(restored.isFooterAside, true);
  assert.equal(restored.isHeaderFixed, false);
  assert.equal(restored.isSidebarFixed, false);
  await page.getByTestId('open-settings-btn').click();
  await page.getByTestId('reset-theme-btn').click();
  await page.keyboard.press('Escape');
  await page.getByTestId('open-settings-btn').waitFor();
  assert.equal(await page.getByTestId('admin-tab-bar').count(), 0);
  assert.equal(await page.getByTestId('admin-breadcrumb').count(), 0);
  assert.equal(await page.getByTestId('admin-sider').getAttribute('data-side-mode'), 'light');

  // Starter navigation remains compact below 992px without overwriting the desktop preference.
  await page.setViewportSize({ width: 900, height: 900 });
  await page.waitForFunction(() => window.__NDS_LAYOUT_STORE__.resolvedSidebarCompact);
  assert.equal(await page.evaluate(() => window.__NDS_LAYOUT_STORE__.isSidebarCompact), false);
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.waitForFunction(() => !window.__NDS_LAYOUT_STORE__.resolvedSidebarCompact);

  const previous = await page.evaluate(() => {
    const { __NDS_LAYOUT_STORE__: store } = window;
    const saved = { layout: store.layout, splitMenu: store.splitMenu };
    store.applyStyleConfig({ layout: 'mix', splitMenu: false });
    return saved;
  });
  await page.setViewportSize({ width: 1358, height: 908 });
  await page.getByTestId('admin-header-full').waitFor();
  const search = await page.locator('.admin-search .t-input').boundingBox();
  const panel = await page.getByTestId('dashboard-top-panel').boundingBox();
  assert.ok(search && panel && Math.abs(search.x - panel.x) <= 1, 'Mixed header search should align with KPI cards');
  await page.evaluate(saved => {
    const { __NDS_LAYOUT_STORE__: store } = window;
    store.applyStyleConfig(saved);
  }, previous);
  await page.setViewportSize({ width: 1920, height: 1080 });

  await page.getByTestId('open-settings-btn').click();
  await page.getByTestId('switch-use-tabs').click();
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.querySelector('[data-testid=setting-drawer].t-drawer--open'));
  // Route search selects existing routes, without creating a second permission source.
  await page.getByTestId('header-search-input').click();
  await page.getByText('工作台 / 插件工作台', { exact: true }).click();
  await page.getByTestId('home-page').waitFor();
  await page.getByTestId('admin-tab-workspace-workbench').waitFor();
  await page.getByTestId('nav-item-workspace-detail').click();
  await page.getByTestId('workspace-detail-page').waitFor();
  await page.getByTestId('admin-tab-workspace-detail').click({ button: 'right' });
  await page.getByText('关闭其他', { exact: true }).click();
  assert.equal(await page.getByTestId('admin-tab-workspace-workbench').count(), 0);
  await page.getByTestId('admin-tab-dashboard-base').click();
  await page.getByTestId('dashboard-base-page').waitFor();
  await page.getByTestId('open-settings-btn').click();
  await page.getByTestId('switch-use-tabs').click();
  await page.keyboard.press('Escape');
  await page.getByTestId('nav-item-dashboard-base').click();
  await page.getByTestId('dashboard-base-page').waitFor();
  // Verify the actual date-range selector and exported sample data.
  await page.getByTestId('dashboard-stock-range').locator('input').first().click();
  await page.getByText('12 月（示例）', { exact: true }).click();
  await page.getByTestId('output-overview-period').getByText('2026-12-01 至 2026-12-31（示例）').waitFor();
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByTestId('export-overview-btn').click()
  ]);
  assert.match(download.suggestedFilename(), /^nds-output-overview-.*\.csv$/);
  const csv = await readFile(await download.path(), 'utf8');
  assert.equal(csv.trim().split('\n').length, 32);
  assert.match(csv, /12-01,/);
  assert.match(csv, /12-31,/);
  await page.getByTestId('open-settings-btn').click();
  await page.getByTestId('theme-mode-dark').click();
  assert.equal(await page.getByTestId('admin-sider').getAttribute('data-side-mode'), 'dark');
  await page.getByTestId('brand-preset-2').click();
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.querySelector('[data-testid=setting-drawer].t-drawer--open'));
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(screenshotDir, 'dashboard-dark-green.png'), fullPage: false });
  await page.evaluate(() => window.__NDS_LAYOUT_STORE__.resetStyleConfig());
  console.log(
    'Official defaults, color panel, independent side theme, global switches, reload, route search and date CSV passed'
  );
}
