import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

export async function verifyAdminConfiguration(page, screenshotDir) {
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
  await page.getByTestId('side-mode-dark').click();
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
