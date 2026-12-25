import { expandSideGroup } from './admin-navigation.mjs';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { launchBrowser } from './browser-launch.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');
const spaDir = path.join(repoRoot, 'dist/spa');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', 'http://127.0.0.1');
  const rel = url.pathname === '/' ? 'index.html' : url.pathname.replace(/^\/+/, '');
  const file = path.join(spaDir, rel);
  try {
    const data = await readFile(file);
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
    res.end(data);
  } catch {
    const fallback = await readFile(path.join(spaDir, 'index.html'));
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(fallback);
  }
});

await new Promise(resolve => server.listen(19542, '127.0.0.1', resolve));

const browser = await launchBrowser();

try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const pageErrors = [];
  page.on('pageerror', err => pageErrors.push(err.message));

  await page.addInitScript(() => {
    sessionStorage.setItem('nds-access-token', 'm3-cross-shell-sso-token');
  });

  await page.goto('http://127.0.0.1:19542/', { waitUntil: 'networkidle' });
  await page.getByTestId('admin-shell').waitFor();

  await page.evaluate(() => window.__NDS_LAYOUT_STORE__.applyStyleConfig({ splitMenu: true }));
  // 1. Verify all 6 AdminShell layouts switch cleanly via SettingDrawer
  const layouts = [
    { label: '顶部菜单', mode: 'top', expectRail: false, expectSider: false, expectTop: true },
    { label: '经典混合', mode: 'mix', expectRail: false, expectSider: true, expectTop: true },
    { label: '双列菜单', mode: 'dual-column', expectRail: true, expectSider: true, expectTop: false },
    { label: '混合垂直', mode: 'mix-vertical', expectRail: false, expectSider: true, expectTop: true },
    { label: '混合水平', mode: 'mix-horizontal', expectRail: true, expectSider: true, expectTop: true },
    { label: '左侧菜单', mode: 'side', expectRail: false, expectSider: true, expectTop: false }
  ];

  await page.getByTestId('open-settings-btn').click();
  await page.getByTestId('setting-drawer').waitFor();
  for (const item of layouts) {
    await page.getByTestId(`layout-option-${item.mode}`).click();
    await page.waitForFunction(
      m => document.querySelector('[data-testid="admin-shell"]')?.getAttribute('data-layout-mode') === m,
      item.mode
    );
    assert.equal(
      await page.getByTestId('admin-dual-rail').isVisible(),
      item.expectRail,
      `Rail mismatch in ${item.mode}`
    );
    assert.equal(await page.getByTestId('admin-sider').isVisible(), item.expectSider, `Sider mismatch in ${item.mode}`);
    assert.equal(
      await page.getByTestId('admin-top-nav').isVisible(),
      item.expectTop,
      `TopNav mismatch in ${item.mode}`
    );
  }
  await page.keyboard.press('Escape');
  await page.waitForTimeout(150);

  // 2. Cross-Shell jump (AdminShell -> ScreenShell -> AdminShell) preserves Pinia & auth token
  await page.getByTestId('goto-screen-btn').click();
  await page.getByTestId('screen-shell').waitFor();
  await page.getByTestId('screen-inc-session').click();
  assert.match(await page.getByTestId('screen-session-counter').innerText(), /Session Counter:\s*2/);

  // 3. R13 Popup Matrix: 1080p & 4K viewports across scale & fluid-hud modes
  const matrixResults = [];
  for (const vp of [
    { name: '1080p', width: 1920, height: 1080 },
    { name: '4K', width: 3840, height: 2160 }
  ]) {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    for (const mode of ['scale', 'fluid-hud']) {
      const currentMode = await page.getByTestId('screen-shell').getAttribute('data-screen-mode');
      if (currentMode !== mode) {
        await page.getByTestId('screen-mode-toggle').click();
        await page.waitForFunction(
          m => document.querySelector('[data-testid="screen-shell"]')?.getAttribute('data-screen-mode') === m,
          mode
        );
      }

      // Open t-select popup and verify it stays inside [data-shell='screen'] dark domain & within viewport
      await page.getByTestId('screen-layer-select').click();
      await page.locator("[data-shell='screen'] .t-select__list").waitFor({ timeout: 5000 });
      const selectCheck = await page.evaluate(() => {
        const popup = document.querySelector("[data-shell='screen'] .t-select__list");
        if (!popup) return { insideScreen: false };
        const rect = popup.getBoundingClientRect();
        return {
          insideScreen: true,
          width: rect.width,
          height: rect.height,
          inViewport:
            rect.left >= 0 &&
            rect.top >= 0 &&
            rect.right <= window.innerWidth + 1 &&
            rect.bottom <= window.innerHeight + 1
        };
      });
      assert.equal(selectCheck.insideScreen, true, `Select popup escaped screen shell in ${vp.name}/${mode}`);
      assert.equal(selectCheck.inViewport, true, `Select popup out of viewport in ${vp.name}/${mode}`);
      await page.keyboard.press('Escape');

      // Open t-dialog and verify it stays inside [data-shell='screen'] dark domain & visible
      await page.getByTestId('screen-open-dialog').click();
      await page.getByTestId('screen-dialog-content').waitFor();
      const dialogCheck = await page.evaluate(() => {
        const dlg = document.querySelector("[data-shell='screen'] .t-dialog");
        if (!dlg) return { insideScreen: false };
        const rect = dlg.getBoundingClientRect();
        return {
          insideScreen: true,
          inViewport:
            rect.left >= 0 &&
            rect.top >= 0 &&
            rect.right <= window.innerWidth + 1 &&
            rect.bottom <= window.innerHeight + 1
        };
      });
      assert.equal(dialogCheck.insideScreen, true, `Dialog escaped screen shell in ${vp.name}/${mode}`);
      assert.equal(dialogCheck.inViewport, true, `Dialog out of viewport in ${vp.name}/${mode}`);
      await page.keyboard.press('Escape');
      await page.waitForTimeout(150);
      matrixResults.push({ viewport: vp.name, mode, selectOk: true, dialogOk: true });
    }
  }

  // Return to AdminShell -> verify Pinia counter === 2 & SSO token intact
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.getByTestId('screen-back-admin').click();
  await page.getByTestId('dashboard-base-page').waitFor();
  assert.equal(new URL(page.url()).pathname, '/dashboard/base');
  await expandSideGroup(page, 'workspace');
  await page.getByTestId('nav-item-workspace-workbench').click();
  await page.getByTestId('home-page').waitFor();
  assert.match(await page.getByTestId('home-session-counter').innerText(), /Session Counter:\s*2/);
  const token = await page.evaluate(() => sessionStorage.getItem('nds-access-token'));
  assert.equal(token, 'm3-cross-shell-sso-token');

  // 4. R18 Active-route safe unload: visit /demo-map/view -> click unload -> safely redirects to '/dashboard/base'
  await page.getByTestId('goto-demo-map').click();
  await page.getByTestId('demo-map-view').waitFor();
  await page.getByTestId('unload-demo-map-btn').click();
  await page.getByTestId('dashboard-base-page').waitFor({ timeout: 5000 });
  assert.equal(new URL(page.url()).pathname, '/dashboard/base');

  assert.equal(pageErrors.length, 0, `Unexpected page errors: ${pageErrors.join(' | ')}`);
  console.log('ALL M3 E2E CHECKS PASSED!', {
    layoutsTested: layouts.map(l => l.mode),
    matrixResults,
    crossShellStatePreserved: true,
    activeUnloadRedirectedToHome: true,
    pageErrors
  });
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}
