import assert from 'node:assert/strict';
import http from 'node:http';
import path from 'node:path';
import { readFile } from 'node:fs/promises';
import { launchBrowser } from '../browser-launch.mjs';

const root = path.resolve('dist/spa');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://127.0.0.1');
  const file = path.join(root, u.pathname === '/' ? 'index.html' : u.pathname);
  try {
    res.setHeader('content-type', mime[path.extname(file)] || 'application/octet-stream');
    res.end(await readFile(file));
  } catch {
    res.setHeader('content-type', 'text/html'); res.end(await readFile(path.join(root, 'index.html')));
  }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const url = 'http://127.0.0.1:' + server.address().port + '/';
const browser = await launchBrowser();
const cases = [];
const errors = [];
async function load(page) {
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.getByTestId('dashboard-base-page').waitFor();
}
async function pair(fn, fallback = false) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  try {
    if (fallback) await context.addInitScript(() => Object.defineProperty(navigator, 'locks', { value: undefined, configurable: true }));
    const a = await context.newPage(), b = await context.newPage();
    await load(a); await load(b);
    assert.equal(await a.evaluate(() => window.__NDS_LAYOUT_STORE__.persistenceCoordination), fallback ? 'single-tab' : 'origin-lock');
    assert.equal(await a.evaluate(() => window.__NDS_LAYOUT_STORE__.setLayout('side')), true);
    const key = await a.evaluate(() => Object.keys(localStorage).find(k => k.startsWith('nds:theme:')));
    assert.ok(key);
    await fn(a, b, key);
  } finally { await context.close(); }
}
async function draft(page, color) {
  assert.equal(await page.evaluate(brandInput => window.__NDS_LAYOUT_STORE__.adminTheme.change({ brandInput, brandRegenerated: true }), color), true);
}
const save = page => page.evaluate(() => window.__NDS_LAYOUT_STORE__.saveAdminTheme());
const layout = page => page.evaluate(() => window.__NDS_LAYOUT_STORE__.setLayout('dual-column'));
const record = (page, key) => page.evaluate(key => JSON.parse(localStorage.getItem(key)), key);
async function checkBoth(a, b, key) {
  for (const p of [a, b]) {
    await p.reload({ waitUntil: 'networkidle' });
    await p.getByTestId('dashboard-base-page').waitFor();
    const r = await record(p, key);
    assert.equal(r.layout, 'dual-column');
    assert.equal(r.brandTheme, '#0894FA');
    assert.equal(r.adminThemeProfile.brandInput, '#0894FA');
    assert.deepEqual(await p.evaluate(() => {
      const s = window.__NDS_LAYOUT_STORE__; return { layout: s.layout, brand: s.brandTheme };
    }), { layout: 'dual-column', brand: '#0894FA' });
  }
}
try {
  for (const order of ['theme-then-layout', 'layout-then-theme', 'concurrent']) {
    await pair(async (a,b,key) => {
      await draft(a, '#0894FA');
      if (order === 'theme-then-layout') { await save(a); assert.equal(await layout(b), true); }
      else if (order === 'layout-then-theme') { assert.equal(await layout(b), true); await save(a); }
      else { const [, result] = await Promise.all([save(a), layout(b)]); assert.equal(result, true); }
      await checkBoth(a,b,key);
      cases.push(order); console.log('PASS', order);
    });
  }

  await pair(async (a,b,key) => {
    // Preview-only geometry must not be persisted by a later unrelated settings action.
    await a.evaluate(() => window.__NDS_LAYOUT_STORE__.applyStyleConfig({ layout: 'dual-column' }, { persist: false }));
    assert.equal(await a.evaluate(() => window.__NDS_LAYOUT_STORE__.layout), 'dual-column');
    assert.equal((await record(a,key)).layout, 'side');
    assert.equal(await a.evaluate(() => window.__NDS_LAYOUT_STORE__.applyStyleConfig({ showRailTitle: true })), true);
    assert.equal((await record(a,key)).layout, 'side');
    assert.equal((await record(a,key)).showRailTitle, true);
    assert.equal(await a.evaluate(() => window.__NDS_LAYOUT_STORE__.layout), 'side');
    cases.push('preview-only fields never saved implicitly'); console.log('PASS', cases.at(-1));
  });

  await pair(async (a,b,key) => {
    await b.getByTestId('theme-studio-open').click();
    await b.getByTestId('theme-studio').waitFor();
    await draft(b, '#E34D59');
    await draft(a, '#0894FA');
    await save(a);
    await b.getByTestId('studio-save').click();
    await b.getByTestId('studio-footer').getByText('其他标签页已修改主题，请关闭后重新编辑；当前草稿仍保留。').waitFor();
    assert.equal((await record(b,key)).brandTheme, '#0894FA');
    assert.equal(await b.evaluate(() => window.__NDS_LAYOUT_STORE__.adminTheme.draft.brandInput), '#E34D59');
    await b.getByTestId('studio-cancel').click();
    assert.equal(await b.evaluate(() => window.__NDS_LAYOUT_STORE__.brandTheme), '#0894FA');
    cases.push('real-UI conflict preserves draft'); console.log('PASS', cases.at(-1));
  });

  for (const cancel of ['account-switch','draft-close']) {
    await pair(async (a,b,key) => {
      const before = await record(a,key);
      await b.evaluate(key => {
        window.__held = false;
        void navigator.locks.request(key, () => new Promise(resolve => { window.__release = resolve; window.__held = true; }));
      }, key);
      await b.waitForFunction(() => window.__held);
      await draft(a, '#0894FA');
      await a.evaluate(() => {
        const s = window.__NDS_LAYOUT_STORE__;
        window.__save = s.saveAdminTheme().then(() => 'saved', error => error.name);
      });
      await a.waitForFunction(() => window.__NDS_LAYOUT_STORE__.savingTheme);
      await a.evaluate(cancel => {
        const s = window.__NDS_LAYOUT_STORE__;
        if (cancel === 'account-switch') s.hydrateForUser('operator-bob');
        else s.adminTheme.cancel();
      }, cancel);
      await b.evaluate(() => window.__release());
      assert.equal(await a.evaluate(() => window.__save), 'ThemePersistenceCancelled');
      assert.deepEqual(await record(a,key), before);
      if (cancel === 'account-switch') assert.equal(await a.evaluate(() => Object.keys(localStorage).some(k => k.endsWith(':operator-bob'))), false);
      cases.push(cancel + ' pending lock');
    });
  }

  for (const method of ['setItem','getItem']) {
    await pair(async (a,b,key) => {
      await draft(a, '#E34D59'); await save(a);
      const before = await record(a,key);
      assert.equal(before.brandTheme, '#E34D59');
      await draft(a, '#0894FA');
      const result = await a.evaluate(async ({ method, key }) => {
        const s = window.__NDS_LAYOUT_STORE__, original = Storage.prototype[method];
        Storage.prototype[method] = function (k,...args) {
          if (k === key) throw new Error('injected storage failure');
          return original.call(this,k,...args);
        };
        try { await s.saveAdminTheme(); return 'saved'; }
        catch { return { draft: s.adminTheme.draft.brandInput, committedBrand: s.brandTheme, error: s.persistenceError }; }
        finally { Storage.prototype[method] = original; }
      }, { method,key });
      assert.deepEqual(result, { draft: '#0894FA', committedBrand: '#E34D59', error: '无法写入浏览器存储，设置未保存。' });
      assert.deepEqual(await record(b,key), before);
      cases.push(method + ' failure retains draft');
    });
  }

  await pair(async (a,b,key) => {
    await draft(a, '#0894FA'); await save(a);
    assert.equal((await record(a,key)).brandTheme, '#0894FA');
    assert.equal(await a.evaluate(() => window.__NDS_LAYOUT_STORE__.resetStyleConfig()), true);
    assert.equal(await b.evaluate(key => localStorage.getItem(key), key), null);
    cases.push('fallback single-tab save/reset');
  }, true);

  await pair(async (a,b,key) => {
    const prior = await a.evaluate(() => {
      const s = window.__NDS_LAYOUT_STORE__;
      return s.setThemeMode('auto').then(() => ({
        styles: document.querySelectorAll('#nds-theme-stylesheet').length,
        listeners: window.__NDS_THEME_METRICS__.autoMediaListeners
      }));
    });
    assert.deepEqual(prior, { styles: 1, listeners: 1 });
    assert.deepEqual(await a.evaluate(() => {
      window.__NDS_LAYOUT_STORE__.$dispose();
      return { styles: document.querySelectorAll('#nds-theme-stylesheet').length, listeners: window.__NDS_THEME_METRICS__.autoMediaListeners };
    }), { styles: 0, listeners: 0 });
    cases.push('owner dispose removes style and listener');
  });
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ browser: browser.version(), cases, pageErrors: errors }, null, 2));
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}
