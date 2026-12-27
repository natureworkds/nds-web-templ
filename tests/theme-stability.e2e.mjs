import { verifyAdminRailGeometry } from './e2e/admin-rail-geometry.mjs';
import { verifyAdminTabsScroll } from './e2e/admin-tabs-scroll.mjs';
import { verifyShellParity } from './e2e/admin-shell-parity.mjs';
import { verifyAdminBrandGeometry } from './e2e/admin-brand-geometry.mjs';
import { verifyAdminConfiguration } from './admin-configuration.mjs';
import { expandSideGroup, verifyAdminNavigation } from './admin-navigation.mjs';
import http from 'node:http';
import { mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { launchBrowser } from './browser-launch.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');
const spaDir = path.join(repoRoot, 'dist/spa');
const screenshotDir = path.join(repoRoot, 'test-results');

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

await mkdir(screenshotDir, { recursive: true });
await new Promise(resolve => server.listen(19547, '127.0.0.1', resolve));

const browser = await launchBrowser();

try {
  await verifyAdminRailGeometry(browser, 'http://127.0.0.1:19547/');
  await verifyAdminTabsScroll(browser, 'http://127.0.0.1:19547/');
  await verifyShellParity(browser, 'http://127.0.0.1:19547/');
  const page = await browser.newPage({ viewport: { width: 1440, height: 1080 } });
  const pageErrors = [];
  page.on('pageerror', err => pageErrors.push(err.message));

  await page.goto('http://127.0.0.1:19547/', { waitUntil: 'networkidle' });
  await page.getByTestId('dashboard-base-page').waitFor();
  await page.waitForTimeout(300);

  // 1. Two-tier viewport geometry, strict 32x32 icon-only buttons, and full-page screenshots
  for (const vp of [
    { name: '1440x1080', width: 1440, height: 1080 },
    { name: '1920x1080', width: 1920, height: 1080 }
  ]) {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.waitForTimeout(200);
    const geom = await page.evaluate(() => {
      const screenBtn = document.querySelector('[data-testid="goto-screen-btn"]');
      const aiBtn = document.querySelector('[data-testid="open-copilot-btn"]');
      const sRect = screenBtn?.getBoundingClientRect();
      const aRect = aiBtn?.getBoundingClientRect();
      const kpiRect = document.querySelector('[data-testid="kpi-card-revenue"]')?.getBoundingClientRect();
      const midRect = document.querySelector('[data-testid="dashboard-middle-chart"]')?.getBoundingClientRect();
      return {
        overflowX: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
        hasAll4Sections:
          Boolean(document.querySelector('[data-testid="dashboard-top-panel"]')) &&
          Boolean(document.querySelector('[data-testid="dashboard-middle-chart"]')) &&
          Boolean(document.querySelector('[data-testid="dashboard-rank-list"]')) &&
          Boolean(document.querySelector('[data-testid="dashboard-output-overview"]')),
        salesTitle: document.querySelector('[data-testid="rank-card-sales"]')?.textContent?.includes('销售订单排名'),
        purchaseTitle: document
          .querySelector('[data-testid="rank-card-purchase"]')
          ?.textContent?.includes('采购订单排名'),
        screenBtnStrict32: Boolean(
          sRect && Math.round(sRect.width) === 32 && Math.round(sRect.height) === 32 && !screenBtn?.textContent?.trim()
        ),
        aiBtnStrict32: Boolean(
          aRect && Math.round(aRect.width) === 32 && Math.round(aRect.height) === 32 && !aiBtn?.textContent?.trim()
        ),
        kpiHeight: kpiRect ? Math.round(kpiRect.height) : 0,
        midHeight: midRect ? Math.round(midRect.height) : 0,
        tabCount: window.__NDS_LAYOUT_STORE__?.openTabs?.length ?? 0,
        chartsActive: window.__NDS_THEME_METRICS__?.activeDashboardCharts ?? 0
      };
    });
    assert.equal(geom.overflowX, false, `Horizontal overflow at ${vp.name}`);
    assert.equal(geom.hasAll4Sections, true);
    assert.equal(geom.salesTitle && geom.purchaseTitle, true);
    assert.equal(
      geom.screenBtnStrict32 && geom.aiBtnStrict32,
      true,
      'Screen/AI buttons must be strictly 32x32 icon-only'
    );
    assert.ok(geom.kpiHeight >= 155 && geom.kpiHeight <= 170, `Unexpected KPI height ${geom.kpiHeight}`);
    assert.ok(
      geom.midHeight >= (vp.width === 1440 ? 340 : 430) && geom.midHeight <= (vp.width === 1440 ? 390 : 490),
      `Unexpected middle chart height ${geom.midHeight}`
    );
    assert.equal(geom.tabCount, 1);
    assert.ok(geom.chartsActive >= 5);
    await page.screenshot({ path: path.join(screenshotDir, `dashboard-${vp.name}.png`), fullPage: true });
  }

  const brandGeometry = await verifyAdminBrandGeometry(page);
  console.log('Admin brand and navigation icon geometry passed', JSON.stringify(brandGeometry));
  await verifyAdminConfiguration(page, screenshotDir);

  // 2. Hidden header -> floating settings recovery + SettingDrawer screenshot
  await page.getByTestId('open-settings-btn').click();
  await page.getByTestId('setting-drawer').waitFor();
  await page.screenshot({ path: path.join(screenshotDir, 'setting-drawer.png'), fullPage: false });
  await page.getByTestId('switch-show-header').click();
  await page.keyboard.press('Escape');
  await page.getByTestId('floating-settings-btn').waitFor({ timeout: 3000 });
  await page.getByTestId('floating-settings-btn').click();
  await page.getByTestId('setting-drawer').waitFor();
  await page.getByTestId('switch-show-header').click();
  await page.keyboard.press('Escape');
  await page.getByTestId('open-settings-btn').waitFor();

  // 3. P0-1 Deterministic rAF race regression: scheduled color + immediate reset / user switch / mode switch
  const raceReset = await page.evaluate(async () => {
    const s = window.__NDS_LAYOUT_STORE__;
    s.setBrandTheme('#FF0000', false);
    s.resetStyleConfig();
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    return {
      storeBrand: s.brandTheme,
      cssBrand: getComputedStyle(document.querySelector('[data-shell="admin"]'))
        .getPropertyValue('--td-brand-color')
        .trim()
        .toUpperCase()
    };
  });
  assert.deepEqual(raceReset, { storeBrand: '#0052D9', cssBrand: '#0052D9' }, 'P0-1 rAF race on reset!');

  const raceSwitch = await page.evaluate(async () => {
    const s = window.__NDS_LAYOUT_STORE__;
    s.setBrandTheme('#FF0000', false);
    window.__NDS_AUTH_STORE__.setSession('operator-bob', ['map:read']);
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    return {
      storeBrand: s.brandTheme,
      cssBrand: getComputedStyle(document.querySelector('[data-shell="admin"]'))
        .getPropertyValue('--td-brand-color')
        .trim()
        .toUpperCase()
    };
  });
  assert.deepEqual(raceSwitch, { storeBrand: '#0052D9', cssBrand: '#0052D9' }, 'P0-1 rAF race on user switch!');
  await page.evaluate(() => window.__NDS_AUTH_STORE__.setSession('operator-alice', ['map:read', 'map:admin']));

  // 4. Cross-shell & plugin theme + P1-1 ScreenShell AI Drawer dark domain check
  await page.evaluate(() => {
    window.__NDS_LAYOUT_STORE__.setThemeMode('light');
    window.__NDS_LAYOUT_STORE__.setBrandTheme('#E34D59', true);
  });
  const adminBrandBefore = await page.evaluate(() => {
    const pluginShell = window.__NDS_PLUGIN_HOST__?.activeMap?.get('demo-map')?.readShell?.();
    return {
      shellAttr: document.documentElement.getAttribute('data-active-shell'),
      brandCss: getComputedStyle(document.documentElement).getPropertyValue('--td-brand-color').trim().toUpperCase(),
      pluginShell: pluginShell?.current,
      pluginThemeMode: pluginShell?.themeMode
    };
  });
  assert.deepEqual(adminBrandBefore, {
    shellAttr: 'admin',
    brandCss: '#E34D59',
    pluginShell: 'admin',
    pluginThemeMode: 'light'
  });

  await page.getByTestId('goto-screen-btn').click();
  await page.getByTestId('screen-shell').waitFor();
  await page.getByTestId('screen-open-ai').click();
  await page.getByTestId('copilot-drawer').waitFor({ timeout: 10000 });
  const screenCheck = await page.evaluate(() => {
    const screenEl = document.querySelector('[data-shell="screen"]');
    const drawerInScreen = screenEl?.querySelector('.t-drawer__content-wrapper');
    const drawerBg = drawerInScreen ? getComputedStyle(drawerInScreen).backgroundColor : '';
    const pluginShell = window.__NDS_PLUGIN_HOST__?.activeMap?.get('demo-map')?.readShell?.();
    return {
      shellAttr: document.documentElement.getAttribute('data-active-shell'),
      screenBrand: screenEl ? getComputedStyle(screenEl).getPropertyValue('--td-brand-color').trim().toLowerCase() : '',
      drawerInsideScreen: Boolean(drawerInScreen),
      drawerBgNotWhite: Boolean(drawerBg && drawerBg !== 'rgb(255, 255, 255)'),
      pluginShell: pluginShell?.current,
      pluginThemeMode: pluginShell?.themeMode
    };
  });
  assert.deepEqual(screenCheck, {
    shellAttr: 'screen',
    screenBrand: '#38bdf8',
    drawerInsideScreen: true,
    drawerBgNotWhite: true,
    pluginShell: 'screen',
    pluginThemeMode: 'dark'
  });
  await page.keyboard.press('Escape');
  await page.waitForTimeout(150);

  await page.getByTestId('screen-back-admin').click();
  await page.getByTestId('dashboard-base-page').waitFor();
  const adminBrandAfter = await page.evaluate(() => {
    const pluginShell = window.__NDS_PLUGIN_HOST__?.activeMap?.get('demo-map')?.readShell?.();
    return {
      brandCss: getComputedStyle(document.documentElement).getPropertyValue('--td-brand-color').trim().toUpperCase(),
      pluginShell: pluginShell?.current,
      pluginThemeMode: pluginShell?.themeMode
    };
  });
  assert.deepEqual(adminBrandAfter, { brandCss: '#E34D59', pluginShell: 'admin', pluginThemeMode: 'light' });

  await page.evaluate(() => window.__NDS_LAYOUT_STORE__.applyStyleConfig({ splitMenu: true }));
  await verifyAdminNavigation(page);

  assert.deepEqual(await page.evaluate(async () => {
    const s = window.__NDS_LAYOUT_STORE__;
    return [await s.setLayout('mix-vertical'), await s.applyStyleConfig({ splitMenu: false })];
  }), [true, true]);
  assert.equal(await page.getByTestId('admin-top-nav').isVisible(), false);
  await expandSideGroup(page, 'workspace');
  await page.getByTestId('nav-item-workspace-workbench').waitFor();
  assert.deepEqual(await page.evaluate(async () => {
    const s = window.__NDS_LAYOUT_STORE__;
    return [await s.applyStyleConfig({ splitMenu: true }), await s.setLayout('side')];
  }), [true, true]);

  // 6. Account isolation (including Bob reload persistence!), corrupted config recovery, auto listener bind/unbind
  // Reload checks durable state, so await the real async storage transactions first.
  assert.deepEqual(await page.evaluate(async () => {
    window.__NDS_AUTH_STORE__.setSession('operator-alice', ['map:read', 'map:admin']);
    const s = window.__NDS_LAYOUT_STORE__;
    return [await s.setThemeMode('dark'), await s.setBrandTheme('#00A870', true)];
  }), [true, true]);
  await page.reload({ waitUntil: 'networkidle' });
  await page.getByTestId('dashboard-base-page').waitFor();
  assert.deepEqual(
    await page.evaluate(() => ({
      user: window.__NDS_AUTH_STORE__.userId,
      mode: window.__NDS_LAYOUT_STORE__.mode,
      brand: window.__NDS_LAYOUT_STORE__.brandTheme
    })),
    { user: 'operator-alice', mode: 'dark', brand: '#00A870' }
  );

  // Switch to Bob, set orange #ED7B2F, reload -> Bob & #ED7B2F must both persist!
  assert.deepEqual(await page.evaluate(async () => {
    window.__NDS_AUTH_STORE__.setSession('operator-bob', ['map:read']);
    const s = window.__NDS_LAYOUT_STORE__;
    return [await s.setThemeMode('light'), await s.setBrandTheme('#ED7B2F', true)];
  }), [true, true]);
  await page.reload({ waitUntil: 'networkidle' });
  await page.getByTestId('dashboard-base-page').waitFor();
  assert.deepEqual(
    await page.evaluate(() => ({
      user: window.__NDS_AUTH_STORE__.userId,
      mode: window.__NDS_LAYOUT_STORE__.mode,
      brand: window.__NDS_LAYOUT_STORE__.brandTheme
    })),
    { user: 'operator-bob', mode: 'light', brand: '#ED7B2F' }
  );

  await page.evaluate(() => {
    const bobKey = Object.keys(localStorage).find(k => k.endsWith(':operator-bob'));
    const guestKey = bobKey ? bobKey.replace(/:operator-bob$/, ':guest') : 'nds:theme:nds-web-templ:__root__:guest';
    localStorage.setItem(guestKey, '{broken-json');
    window.__NDS_AUTH_STORE__.setSession('', []);
  });
  assert.deepEqual(
    await page.evaluate(() => ({
      mode: window.__NDS_LAYOUT_STORE__.mode,
      brand: window.__NDS_LAYOUT_STORE__.brandTheme
    })),
    { mode: 'light', brand: '#0052D9' }
  );

  await page.evaluate(() => {
    window.__NDS_AUTH_STORE__.setSession('operator-alice', ['map:read', 'map:admin']);
    const aliceKey = Object.keys(localStorage).find(k => k.endsWith(':operator-alice'));
    if (aliceKey) localStorage.setItem(aliceKey, '{broken-json');
  });
  await page.reload({ waitUntil: 'networkidle' });
  await page.getByTestId('dashboard-base-page').waitFor();
  assert.deepEqual(
    await page.evaluate(() => ({
      mode: window.__NDS_LAYOUT_STORE__.mode,
      brand: window.__NDS_LAYOUT_STORE__.brandTheme
    })),
    { mode: 'light', brand: '#0052D9' }
  );

  await page.evaluate(() => window.__NDS_LAYOUT_STORE__.setThemeMode('auto'));
  assert.equal(await page.evaluate(() => window.__NDS_THEME_METRICS__.autoMediaListeners), 1);
  await page.evaluate(() => window.__NDS_LAYOUT_STORE__.setThemeMode('light'));
  assert.equal(await page.evaluate(() => window.__NDS_THEME_METRICS__.autoMediaListeners), 0);

  // 7. P1-6: 20 full round-trips with real HEX input events
  const colors = ['#0052D9', '#0594FA', '#00A870', '#EBB105', '#ED7B2F', '#E34D59', '#ED49B4', '#834EC2'];
  for (let round = 0; round < 20; round += 1) {
    const color = colors[round % colors.length];
    const mode = round % 3 === 0 ? 'dark' : round % 3 === 1 ? 'auto' : 'light';
    await page.getByTestId('open-settings-btn').click();
    await page.getByTestId('setting-drawer').waitFor();
    await page.getByTestId(`theme-mode-${mode}`).click();
    await page.getByTestId('brand-color-picker').locator('input').fill(color);
    await page.keyboard.press('Escape');

    await expandSideGroup(page, 'workspace');
    await page.getByTestId('nav-item-workspace-workbench').click();
    await page.getByTestId('home-page').waitFor();
    const leftMetrics = await page.evaluate(() => ({
      styleNodes: document.querySelectorAll('#nds-theme-stylesheet').length,
      charts: window.__NDS_THEME_METRICS__?.activeDashboardCharts ?? 0,
      observers: window.__NDS_THEME_METRICS__?.activeDashboardObservers ?? 0
    }));
    assert.equal(leftMetrics.styleNodes, 1, `Round ${round}: styleNodes drifted`);
    assert.equal(leftMetrics.charts, 0, `Round ${round}: ECharts leaked`);
    assert.equal(leftMetrics.observers, 0, `Round ${round}: ResizeObserver leaked`);

    await page.getByTestId('nav-item-dashboard-base').click();
    await page.getByTestId('dashboard-base-page').waitFor();
  }

  await page.evaluate(() => window.__NDS_LAYOUT_STORE__.resetStyleConfig());
  await expandSideGroup(page, 'workspace');
  await page.getByTestId('nav-item-workspace-workbench').click();
  await page.getByTestId('home-page').waitFor();
  const finalCheck = await page.evaluate(() => ({
    styleNodes: document.querySelectorAll('#nds-theme-stylesheet').length,
    autoMediaListeners: window.__NDS_THEME_METRICS__?.autoMediaListeners ?? 0,
    activeCharts: window.__NDS_THEME_METRICS__?.activeDashboardCharts ?? 0,
    activeObservers: window.__NDS_THEME_METRICS__?.activeDashboardObservers ?? 0,
    mode: window.__NDS_LAYOUT_STORE__.mode,
    brand: window.__NDS_LAYOUT_STORE__.brandTheme,
    layout: window.__NDS_LAYOUT_STORE__.layout
  }));
  assert.deepEqual(finalCheck, {
    styleNodes: 1,
    autoMediaListeners: 0,
    activeCharts: 0,
    activeObservers: 0,
    mode: 'light',
    brand: '#0052D9',
    layout: 'side'
  });
  assert.equal(pageErrors.length, 0, `Unexpected page errors: ${pageErrors.join(' | ')}`);

  console.log('ALL THEME STABILITY, RAF RACE & SCREEN DRAWER CHECKS PASSED!', {
    viewportsVerified: ['1440x1080', '1920x1080'],
    rafRaceVerified: true,
    brandGeometryCases: brandGeometry.cases,
    screenAiDrawerDarkVerified: true,
    realCsvExportVerified: true,
    fullRoundTrips: 20,
    finalCheck,
    pageErrors
  });
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}
