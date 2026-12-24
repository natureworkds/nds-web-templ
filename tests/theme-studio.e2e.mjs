import assert from 'node:assert/strict';
import http from 'node:http';
import { mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { launchBrowser } from './browser-launch.mjs';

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
const names = [
  'brand-color',
  'bg-color-page',
  'success-color',
  'warning-color',
  'error-color',
  'gray-color-1',
  'font-family',
  'font-size-body-medium',
  'radius-medium',
  'shadow-1',
  'comp-size-m',
  'size-10',
  'text-color-primary'
];
const sample = async (shell = 'admin') => {
  await page.waitForTimeout(140);
  return page.evaluate(
    ({ names, shell }) => {
      const node = document.querySelector('[data-shell="' + shell + '"]');
      const s = getComputedStyle(node);
      const card = document.querySelector('[data-testid="kpi-card-revenue"]');
      const cardStyle = card ? getComputedStyle(card) : null;
      return {
        card: cardStyle ? { background: cardStyle.backgroundColor, radius: cardStyle.borderRadius } : null,
        values: Object.fromEntries(names.map(n => [n, s.getPropertyValue('--td-' + n).trim()])),
        rootMode: document.documentElement.getAttribute('theme-mode'),
        styles: document.querySelectorAll('#nds-theme-stylesheet').length,
        externalStyles: document.querySelectorAll('#custom-theme,#custom-theme-dark,#custom-theme-extra').length
      };
    },
    { names, shell }
  );
};
const setRange = async (id, val) =>
  page.getByTestId(id).evaluate((el, n) => {
    el.value = String(n);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }, val);
const open = () => page.getByTestId('theme-studio-open').click();
const tab = name => page.getByTestId('studio-tab-' + name).click();
const snapshots = {};
try {
  await page.goto('http://127.0.0.1:19548/', { waitUntil: 'networkidle' });
  await page.getByTestId('dashboard-base-page').waitFor();
  assert.equal(
    requests.some(x => /ThemeStudio/i.test(x)),
    false,
    'editor must not load on initial page'
  );
  snapshots.adminBaseline = await sample();
  await page.getByTestId('goto-screen-btn').click();
  await page.getByTestId('screen-shell').waitFor();
  snapshots.screenBaseline = await sample('screen');
  assert.equal(snapshots.screenBaseline.rootMode, 'dark');
  assert.equal(await page.getByTestId('theme-studio-open').count(), 0);
  await page.getByTestId('screen-back-admin').click();
  await page.getByTestId('dashboard-base-page').waitFor();

  await open();
  await page.getByTestId('studio-preset-tencent-cloud').click();
  snapshots.preset = await sample();
  assert.equal(snapshots.preset.values['radius-medium'], '0px');
  assert.equal(snapshots.preset.values['font-size-body-medium'], '12px');
  await tab('font');
  await page.getByTestId('studio-font-family').selectOption('mono');
  await setRange('studio-font', 2);
  await tab('radius');
  await setRange('studio-radius', 12);
  await tab('shadow');
  await page.getByTestId('studio-shadow').selectOption('none');
  await tab('size');
  await setRange('studio-density', 120);
  await tab('color');
  await page.getByTestId('studio-brand').fill('#e34d59');
  await page.getByTestId('studio-success').fill('#33aa44');
  await page.getByTestId('studio-neutral').click();
  snapshots.draft = await sample();
  assert.equal(snapshots.draft.values['font-size-body-medium'], '14px');
  assert.equal(snapshots.draft.values['radius-medium'], '12px');
  assert.equal(snapshots.draft.card.radius, '12px');
  assert.notEqual(snapshots.draft.card.background, snapshots.adminBaseline.card.background);
  assert.equal(snapshots.draft.values['comp-size-m'], '36px');
  assert.equal(snapshots.draft.values['shadow-1'], 'none');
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
  const dlPromise = page.waitForEvent('download');
  await page.getByTestId('studio-export-css').click();
  const cssDownload = await dlPromise;
  const css = await readFile(await cssDownload.path(), 'utf8');
  assert.equal(cssDownload.suggestedFilename(), 'admin.theme.css');
  assert.equal((css.match(/data-active-shell='admin'/g) ?? []).length, 2);
  assert.match(css, /--td-radius-medium: 12px/);
  const jsonPromise = page.waitForEvent('download');
  await page.getByTestId('studio-export-json').click();
  const jsonDownload = await jsonPromise;
  const json = await readFile(await jsonDownload.path(), 'utf8');
  assert.equal(JSON.parse(json).brandInput, '#E34D59');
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
  await page.getByTestId('studio-import').setInputFiles({
    name: 'bad.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{"schemaVersion":1,"extraCss":"body{}"}')
  });
  await page.getByRole('status').filter({ hasText: '配置不合法' }).waitFor();
  assert.deepEqual(await sample(), snapshots.adminBaseline);
  await page
    .getByTestId('studio-import')
    .setInputFiles({ name: 'theme-profile.json', mimeType: 'application/json', buffer: Buffer.from(json) });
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
  await tab('radius');
  await setRange('studio-radius', 2);
  // Route away while editor open. Keyboard activation is available even when the panel overlays the header.
  await page.getByTestId('goto-screen-btn').focus();
  await page.getByTestId('goto-screen-btn').press('Enter');
  await page.getByTestId('screen-shell').waitFor();
  snapshots.screenAfter = await sample('screen');
  assert.deepEqual(snapshots.screenAfter, snapshots.screenBaseline);
  assert.equal(await page.getByTestId('theme-studio').count(), 0);
  await page.screenshot({ path: 'test-results/studio-screen-isolated.png' });
  await page.getByTestId('screen-back-admin').click();
  assert.deepEqual(await sample(), snapshots.dark);
  await open();
  await tab('radius');
  for (let i = 0; i < 20; i++) {
    await setRange('studio-radius', i % 2 ? 8 : 10);
    await page.getByTestId('studio-undo').click();
  }
  assert.deepEqual(await sample(), snapshots.dark);
  await page.screenshot({ path: 'test-results/studio-dark-preview.png' });
  await page.getByTestId('studio-cancel').click();
  assert.deepEqual(await sample(), snapshots.dark);
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ browser: browser.version(), snapshots, rounds: 20, pageErrors: errors }, null, 2));
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}
