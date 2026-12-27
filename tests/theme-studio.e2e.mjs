import assert from 'node:assert/strict';
import http from 'node:http';
import { mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { launchBrowser } from './browser-launch.mjs';
import { setColor, verifyOfficialActions } from './e2e/theme-studio-actions.mjs';
import { verifyLiveUpstream } from './e2e/theme-upstream-actions.mjs';
import { verifyDefaultSize, verifyTencentSize } from './e2e/theme-upstream-tencent.mjs';
import { verifyFooterTheme } from './e2e/theme-studio-footer.mjs';
import { verifyThemePresetDock } from './e2e/theme-preset-dock.mjs';
import { verifyThemeFileDock, exportFromThemeFiles, openThemeFiles, closeThemeFiles } from './e2e/theme-file-dock.mjs';
import { sampleTheme, verifyOracle, verifyExtraRules } from './e2e/theme-studio-oracle.mjs';

const root = path.resolve('dist/spa');
const mime = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml'
};
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1');
  const file = path.join(root, url.pathname === '/' ? 'index.html' : url.pathname);
  try {
    const data = await readFile(file);
    res.writeHead(200, { 'Content-Type': mime[path.extname(file)] ?? 'application/octet-stream' });
    res.end(data);
  } catch {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(await readFile(path.join(root, 'index.html')));
  }
});
await new Promise(resolve => server.listen(19548, '127.0.0.1', resolve));
const browser = await launchBrowser();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, acceptDownloads: true });
const errors = [];
const requests = [];
page.on('pageerror', e => errors.push(e.message));
page.on('request', r => requests.push(r.url()));
const sample = shell => sampleTheme(page, shell);
const select = async (id, label) => {
  await page.getByTestId(id).click();
  await page
    .locator('.t-select-option')
    .filter({ hasText: new RegExp('^' + label + '$') })
    .filter({ visible: true })
    .click();
};
const number = async (id, val) => {
  const input = page.getByTestId(id).locator('input');
  await input.fill(String(val));
  await input.press('Enter');
  await input.blur();
};
const preset = async id => {
  await page.getByTestId('studio-preset-open').click();
  await page.getByTestId('studio-preset-' + id).click();
  await page.getByTestId('studio-preset-' + id).waitFor({ state: 'detached' });
};
const open = () => page.getByTestId('theme-studio-open').click();
const tab = name => page.getByTestId('studio-tab-' + name).click();
const baselineTokens = JSON.parse(await readFile('packages/theme-core/src/admin-preset-tokens.json', 'utf8'));
const unionKeys = [...new Set(Object.values(baselineTokens).flatMap(m => Object.values(m).flatMap(Object.keys)))];
const screenTokens = () =>
  page.evaluate(
    keys =>
      Object.fromEntries(
        keys.map(key => [
          key,
          getComputedStyle(document.querySelector('[data-shell="screen"]')).getPropertyValue(key).trim()
        ])
      ),
    unionKeys
  );
const snapshots = {};
const footerThemeProof = [];
try {
  await verifyThemePresetDock(browser, 'http://127.0.0.1:19548/');
  await verifyThemeFileDock(browser, 'http://127.0.0.1:19548/');
  await page.goto('http://127.0.0.1:19548/', { waitUntil: 'networkidle' });
  await page.getByTestId('dashboard-base-page').waitFor();
  assert.equal(
    requests.some(x => /ThemeStudio/i.test(x)),
    false,
    'editor must not load on initial page'
  );
  snapshots.adminBaseline = await sample();
  const grip = await page.getByRole('button', { name: '拖动工具条', exact: true }).boundingBox();
  const dockStart = await page.locator('.theme-dock').boundingBox();
  await page.mouse.move(grip.x + grip.width / 2, grip.y + grip.height / 2);
  await page.mouse.down();
  await page.mouse.move(grip.x - 100, grip.y - 100, { steps: 8 });
  await page.mouse.up();
  const dockEnd = await page.locator('.theme-dock').boundingBox();
  assert.ok(dockEnd.y < dockStart.y - 50);
  await page.setViewportSize({ width: 1440, height: 900 });
  // Wait for the resize listener and Vue to apply the new position before measuring.
  await page.waitForFunction(
    () => {
      const rect = document.querySelector('.theme-dock')?.getBoundingClientRect();
      return rect && rect.left >= 0 && rect.right <= innerWidth && rect.top >= 0 && rect.bottom <= innerHeight;
    },
    undefined,
    { timeout: 3000 }
  );
  const clamped = await page.locator('.theme-dock').boundingBox();
  assert.ok(clamped.x >= 0 && clamped.x + clamped.width <= 1440 && clamped.y >= 0 && clamped.y + clamped.height <= 900);
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.locator('.theme-dock').getByRole('button', { name: '页面配置', exact: true }).click();
  await page.waitForFunction(() => Boolean(document.querySelector('[data-testid=setting-drawer].t-drawer--open')));
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.querySelector('[data-testid=setting-drawer].t-drawer--open'));

  await page.getByTestId('goto-screen-btn').click();
  await page.getByTestId('screen-shell').waitFor();
  snapshots.screenBaseline = await sample('screen');
  const screenBeforeAll = await screenTokens();
  assert.equal(snapshots.screenBaseline.rootMode, 'dark');
  assert.equal(await page.getByTestId('theme-studio-open').count(), 0);
  await page.getByTestId('screen-back-admin').click();
  await page.getByTestId('dashboard-base-page').waitFor();

  await open();
  footerThemeProof.push(await verifyFooterTheme(page, 'default light'));
  await preset('tencent-cloud');
  footerThemeProof.push(await verifyFooterTheme(page, 'Tencent light'));
  snapshots.preset = await sample();
  assert.equal(snapshots.preset.values['radius-medium'], '0px');
  assert.equal(snapshots.preset.values['font-size-body-medium'], '12px');
  const parity = await verifyOracle(browser, page, preset, baselineTokens);
  const liveUpstream = await verifyLiveUpstream(browser, page, { preset, tab, select });
  const defaultSize = await verifyDefaultSize(browser, page, { preset, tab });
  console.log('Live official default size passed');
  const tencentSize = await verifyTencentSize(browser, page, { preset, tab });
  console.log('Live official Tencent size exception passed');
  const actionChecks = await verifyOfficialActions(page, { preset, tab, select });
  console.log('Existing complete theme actions passed');
  await preset('tencent-cloud');
  await tab('color');
  // Actual official preset semantics in both modes, including gray aliases.
  await page.getByTestId('color-gray').locator('summary').click();
  assert.equal(await page.getByTestId('palette-gray').locator('.grades button').count(), 14);
  assert.equal(await page.getByTestId('palette-gray').locator('[data-token]').count(), 11);
  await page.evaluate(() => window.__NDS_LAYOUT_STORE__.setThemeMode('dark'));
  assert.equal(await page.getByTestId('palette-gray').locator('[data-token]').count(), 12);
  await page.evaluate(() => window.__NDS_LAYOUT_STORE__.setThemeMode('light'));
  await mkdir('test-results', { recursive: true });
  await page.screenshot({ path: 'test-results/studio-color-grade.png' });
  await tab('font');
  await select('studio-font-preset', '默认');
  await page.getByText('NDS 扩展 · 字体族', { exact: true }).click();
  await select('studio-font-family', '等宽');
  await page.getByText('递增倍数', { exact: true }).click();
  await number('studio-line-height', 1.5);
  await page.screenshot({ path: 'test-results/studio-font.png' });
  await tab('radius');
  await select('studio-radius-preset', '超大');
  await page.screenshot({ path: 'test-results/studio-radius.png' });
  await tab('shadow');
  await select('studio-shadow-preset', '超深');
  await page.screenshot({ path: 'test-results/studio-shadow.png' });
  await tab('size');
  await number('studio-size-10', 36);
  await page.screenshot({ path: 'test-results/studio-size.png' });
  await tab('color');
  await page.getByRole('button', { name: '风信子蓝', exact: true }).click();
  await page.getByTestId('color-gray').locator('summary').click();
  await page.getByTestId('studio-neutral').click();
  await page.getByTestId('color-success').locator('summary').click();
  await setColor(page, '成功色基色', '#33aa44');
  footerThemeProof.push(await verifyFooterTheme(page, 'custom light'));
  await page.setViewportSize({ width: 1024, height: 768 });
  footerThemeProof.push(await verifyFooterTheme(page, 'custom narrow'));
  await page.setViewportSize({ width: 1920, height: 1080 });
  snapshots.draft = await sample();
  assert.equal(snapshots.draft.values['font-size-body-medium'], '14px');
  assert.equal(snapshots.draft.values['radius-medium'], '12px');
  assert.equal(snapshots.draft.card.radius, '12px');
  assert.notEqual(snapshots.draft.card.background, snapshots.adminBaseline.card.background);
  assert.equal(snapshots.draft.values['comp-size-m'], '36px');
  assert.match(snapshots.draft.values['shadow-1'], /20px/);
  assert.match(snapshots.draft.values['font-family'], /Consolas/);
  assert.notEqual(snapshots.draft.values['success-color'], snapshots.preset.values['success-color']);
  assert.notEqual(snapshots.draft.values['gray-color-1'], snapshots.preset.values['gray-color-1']);
  assert.notEqual(snapshots.draft.values['brand-color'], snapshots.preset.values['brand-color']);
  assert.equal(snapshots.draft.styles, 1);
  assert.equal(snapshots.draft.externalStyles, 0);
  assert.equal(
    await page.evaluate(() =>
      Object.keys(localStorage).some(k => {
        try {
          return Boolean(JSON.parse(localStorage.getItem(k))?.adminThemeProfile);
        } catch {
          return false;
        }
      })
    ),
    false
  );
  const cssDownload = await exportFromThemeFiles(page, 'studio-export-css');
  const css = await readFile(await cssDownload.path(), 'utf8');
  assert.equal(cssDownload.suggestedFilename(), 'admin.theme.css');
  assert.equal((css.match(/:root\[data-active-shell='admin'\]\[theme-mode='/g) ?? []).length, 2);
  assert.match(css, /--td-radius-medium: 12px/);
  const jsonDownload = await exportFromThemeFiles(page, 'studio-export-json');
  const json = await readFile(await jsonDownload.path(), 'utf8');
  assert.equal(JSON.parse(json).brandInput, '#0894FA');
  assert.equal(JSON.parse(json).schemaVersion, 2);
  const officialDownload = await exportFromThemeFiles(page, 'studio-export-official-css');
  await closeThemeFiles(page);
  const official = await readFile(await officialDownload.path(), 'utf8');
  assert.equal(officialDownload.suggestedFilename(), 'theme.css');
  assert.match(official, /@keyframes t-tree-toggle/);
  assert.doesNotMatch(official, /data-active-shell/);
  const extraRuleProof = await verifyExtraRules(page, official, css);
  await mkdir('test-results', { recursive: true });
  await page.screenshot({ path: 'test-results/studio-live-preview.png' });
  // Fail-closed save: simulate quota failure and retain the draft.
  await page.evaluate(() => {
    window.__studioNativeSetItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key.startsWith('nds:theme:')) throw new DOMException('quota', 'QuotaExceededError');
      return window.__studioNativeSetItem.call(this, key, value);
    };
  });
  await page.getByTestId('studio-save').click();
  await page.getByRole('status').filter({ hasText: '草稿仍保留' }).waitFor();
  assert.deepEqual(await sample(), snapshots.draft);
  await page.evaluate(() => {
    Storage.prototype.setItem = window.__studioNativeSetItem;
    delete window.__studioNativeSetItem;
  });
  // Cancel does not persist; import round trip then save.
  await page.getByTestId('studio-cancel').click();
  assert.deepEqual(await sample(), snapshots.adminBaseline);
  await open();
  const filePanel = await openThemeFiles(page);
  const chooserPromise = page.waitForEvent('filechooser');
  await filePanel.getByTestId('studio-import-trigger').click();
  const chooser = await chooserPromise;
  await chooser.setFiles({
    name: 'bad.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{"schemaVersion":1,"extraCss":"body{}"}')
  });
  await page.getByRole('status').filter({ hasText: '配置不合法' }).waitFor();
  assert.deepEqual(await sample(), snapshots.adminBaseline);
  const { neutralBase, brandRegenerated, overrides, lineHeight, ...legacy } = JSON.parse(json);
  await page.getByTestId('studio-import').setInputFiles({
    name: 'legacy-theme.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ ...legacy, schemaVersion: 1, radius: 8 }))
  });
  await filePanel.waitFor({ state: 'detached' });
  assert.equal((await sample()).values['radius-medium'], '8px');
  await openThemeFiles(page);
  await page
    .getByTestId('studio-import')
    .setInputFiles({ name: 'theme-profile.json', mimeType: 'application/json', buffer: Buffer.from(json) });
  await filePanel.getByTestId('theme-import-replace').click();
  await filePanel.waitFor({ state: 'detached' });
  assert.deepEqual(await sample(), snapshots.draft);
  await page.getByTestId('studio-save').click();
  await page.reload({ waitUntil: 'networkidle' });
  await page.getByTestId('dashboard-base-page').waitFor();
  assert.deepEqual(await sample(), snapshots.draft);
  // Actual user isolation and rehydration; demo session is existing test-only surface.
  await page.evaluate(() => window.__NDS_AUTH_STORE__.setSession('studio-other', []));
  assert.deepEqual(await sample(), snapshots.adminBaseline);
  await page.evaluate(() => window.__NDS_AUTH_STORE__.setSession('operator-alice', ['map:read', 'map:admin']));
  assert.deepEqual(await sample(), snapshots.draft);
  // Dark admin and same-route screen: all representative tokens unchanged in screen.
  await page.evaluate(() => window.__NDS_LAYOUT_STORE__.setThemeMode('dark'));
  snapshots.dark = await sample();
  assert.equal(snapshots.dark.rootMode, 'dark');
  assert.equal(snapshots.dark.values['radius-medium'], '12px');
  assert.notEqual(snapshots.dark.values['bg-color-page'], snapshots.draft.values['bg-color-page']);
  await open();
  footerThemeProof.push(await verifyFooterTheme(page, 'custom dark'));
  await tab('radius');
  await number('studio-radius-medium', 2);
  assert.equal((await sample()).values['radius-medium'], '2px');
  // Route away while editor open. Keyboard activation is available even when the panel overlays the header.
  await page.getByTestId('goto-screen-btn').focus();
  await page.getByTestId('goto-screen-btn').press('Enter');
  await page.getByTestId('screen-shell').waitFor();
  snapshots.screenAfter = await sample('screen');
  assert.deepEqual(await screenTokens(), screenBeforeAll);
  assert.deepEqual(snapshots.screenAfter, snapshots.screenBaseline);
  assert.equal(await page.getByTestId('theme-studio').count(), 0);
  const screenOverride = await page.evaluate(() => {
    const screen = document.querySelector('[data-shell="screen"]');
    screen.style.setProperty('--nds-screen-accent', '#ff00ff');
    const screenBrand = getComputedStyle(screen).getPropertyValue('--td-brand-color').trim();
    const rootBrand = getComputedStyle(document.documentElement).getPropertyValue('--td-brand-color').trim();
    screen.style.removeProperty('--nds-screen-accent');
    return { screenBrand, rootBrand };
  });
  assert.equal(screenOverride.screenBrand, '#ff00ff');
  assert.notEqual(screenOverride.rootBrand, '#ff00ff');
  assert.deepEqual(await screenTokens(), screenBeforeAll);
  await page.screenshot({ path: 'test-results/studio-screen-isolated.png' });
  await page.getByTestId('screen-back-admin').click();
  assert.deepEqual(await sample(), snapshots.dark);
  await open();
  await tab('radius');
  for (let i = 0; i < 20; i++) {
    await number('studio-radius-medium', i % 2 ? 8 : 10);
    assert.equal((await sample()).values['radius-medium'], (i % 2 ? 8 : 10) + 'px');
    await page.getByTestId('studio-undo').click();
  }
  assert.deepEqual(await sample(), snapshots.dark);
  await page.screenshot({ path: 'test-results/studio-dark-preview.png' });
  await page.getByTestId('studio-cancel').click();
  assert.deepEqual(await sample(), snapshots.dark);
  await open();
  await tab('radius');
  await number('studio-radius-medium', 8);
  await page.setViewportSize({ width: 960, height: 900 });
  await page.getByTestId('theme-studio').waitFor({ state: 'detached' });
  assert.equal(await page.getByTestId('theme-studio-open').isVisible(), false);
  await page.setViewportSize({ width: 1920, height: 1080 });
  assert.deepEqual(await sample(), snapshots.dark);
  assert.deepEqual(errors, []);
  console.log(
    JSON.stringify(
      {
        browser: browser.version(),
        snapshots,
        parity,
        actionChecks,
        liveUpstream,
        defaultSize,
        tencentSize,
        screenOverride,
        footerThemeProof,
        extraRuleProof,
        dockDrag: true,
        screenTokens: unionKeys.length,
        rounds: 20,
        pageErrors: errors
      },
      null,
      2
    )
  );
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}
