import assert from 'node:assert/strict';
import { expect } from '@playwright/test';
import { expandSideGroup } from '../admin-navigation.mjs';

// Scroll the real long dashboard rather than a CSS-only fixture.
export async function verifyAdminTabsScroll(browser, url) {
  const page = await browser.newPage({ viewport: { width: 1358, height: 780 } });
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  const tab = page.getByTestId('admin-tab-bar');
  const configure = options =>
    page.evaluate(settings => {
      window.__NDS_LAYOUT_STORE__.applyStyleConfig(settings, { persist: false, immediate: true });
    }, options);
  const geometry = () =>
    page.evaluate(() => {
      const bar = document.querySelector('[data-testid="admin-tab-bar"]');
      const main = document.querySelector('[data-testid="admin-shell"] main');
      const header = document.querySelector('[data-testid="admin-header-full"], [data-testid="admin-header-content"]');
      const rect = bar.getBoundingClientRect();
      const content = main.getBoundingClientRect();
      const headerRect = header?.getBoundingClientRect();
      // The header can be fixed, allowed to scroll away, or hidden.
      const expectedTop = Math.max(0, headerRect?.bottom ?? 0);
      const hit = document.elementFromPoint(rect.left + 12, rect.top + rect.height / 2);
      return {
        top: Math.round(rect.top),
        expectedTop: Math.round(expectedTop),
        aligned: Math.abs(rect.left - content.left) < 1 && Math.abs(rect.right - content.right) < 1,
        exposed: bar.contains(hit),
        scrollY: window.scrollY,
        contentTop: content.top
      };
    });
  let cases = 0;
  try {
    await page.goto(url);
    await page.getByTestId('dashboard-base-page').waitFor();
    // Turn on tabs through the real settings UI, then open a second route.
    await page.getByTestId('open-settings-btn').click();
    await page.getByTestId('switch-use-tabs').click();
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector('[data-testid=setting-drawer].t-drawer--open'));
    await expandSideGroup(page, 'workspace');
    await page.getByTestId('nav-item-workspace-workbench').click();
    await page.getByTestId('home-page').waitFor();
    await page.getByTestId('admin-tab-dashboard-base').click();
    await page.getByTestId('dashboard-base-page').waitFor();
    await expect(page.getByTestId('admin-tab-workspace-workbench')).toBeVisible();
    for (const presetId of ['tdesign-default', 'tencent-cloud']) {
      await page.evaluate(id => {
        window.__NDS_LAYOUT_STORE__.adminTheme.change({
          presetId: id,
          brandInput: id === 'tdesign-default' ? '#0052D9' : '#006EFF',
          brandRegenerated: false,
          overrides: id === 'tdesign-default' ? {} : { '--td-size-13': '52px' }
        });
      }, presetId);
      for (const mode of ['light', 'dark']) {
        for (const layout of ['side', 'top', 'mix', 'dual-column', 'mix-vertical', 'mix-horizontal']) {
          for (const header of ['fixed', 'scrolling', 'hidden']) {
            await configure({
              layout,
              mode,
              splitMenu: true,
              isUseTabsRouter: true,
              showHeader: header !== 'hidden',
              isHeaderFixed: header === 'fixed',
              isSidebarCompact: mode === 'dark',
              isSidebarFixed: mode === 'light',
              showFooter: true,
              isFooterAside: mode === 'dark'
            });
            await tab.waitFor();
            await page.evaluate(() => window.scrollTo(0, 0));
            await expect.poll(async () => (await geometry()).scrollY).toBe(0);
            const before = await geometry();
            const label = [presetId, mode, layout, header].join('/');
            assert.equal(before.top, before.expectedTop, label + ' initial position');
            // Real wheel event over the content column.
            const main = await page.locator('[data-testid="admin-shell"] main').boundingBox();
            await page.mouse.move(main.x + main.width / 2, 550);
            await page.mouse.wheel(0, 320);
            await expect.poll(async () => (await geometry()).scrollY, { message: label }).toBeGreaterThan(100);
            const after = await geometry();
            assert.ok(after.contentTop < before.contentTop - 100, label + ' content did not scroll');
            assert.equal(after.top, after.expectedTop, label + ' tab position during scroll');
            assert.ok(after.aligned && after.exposed, label + ' tab clipped or obscured');
            await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
            await expect
              .poll(() =>
                page.evaluate(() =>
                  Math.abs(window.scrollY + window.innerHeight - document.documentElement.scrollHeight)
                )
              )
              .toBeLessThanOrEqual(1);
            await expect
              .poll(
                async () => {
                  const g = await geometry();
                  return g.top === g.expectedTop && g.aligned && g.exposed;
                },
                { message: label + ' at page bottom' }
              )
              .toBe(true);
            cases++;
          }
        }
      }
    }
    // Narrow viewport: the compact sidebar shifts the content column but not the top offset.
    await page.setViewportSize({ width: 900, height: 700 });
    await configure({ layout: 'side', showHeader: true, isHeaderFixed: true, isSidebarCompact: false });
    await page.evaluate(() => window.scrollTo(0, 240));
    await expect
      .poll(async () => {
        const g = await geometry();
        return g.scrollY >= 100 && g.top === g.expectedTop && g.aligned && g.exposed;
      })
      .toBe(true);
    cases++;
    // Editing the official header size while already scrolled must re-position the bar.
    await page.evaluate(() =>
      window.__NDS_LAYOUT_STORE__.adminTheme.change({
        overrides: { '--td-size-13': '68px' }
      })
    );
    await expect
      .poll(async () => {
        const g = await geometry();
        return g.top === 68 && g.top === g.expectedTop && g.exposed;
      })
      .toBe(true);
    cases++;
    // The second tab remains clickable after scrolling, without scrolling it into view.
    await page.getByTestId('admin-tab-workspace-workbench').click();
    await expect(page).toHaveURL(/\/workspace\/workbench$/);
    await page.getByTestId('home-page').waitFor();
    // Disabling multi-tabs removes the bar and its occupied space.
    await configure({ isUseTabsRouter: false });
    await expect(tab).toHaveCount(0);
    assert.deepEqual(errors, []);
    console.log('Admin fixed tab bar scroll matrix passed', { cases, pageErrors: errors });
  } finally {
    await page.close();
  }
}
