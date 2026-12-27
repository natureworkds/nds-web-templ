import assert from 'node:assert/strict';
import http from 'node:http';
import path from 'node:path';
import { readFile, readdir } from 'node:fs/promises';
import { launchBrowser } from '../browser-launch.mjs';

const root = path.resolve(process.env.NDS_GENERATED_DIST ?? 'dist/spa');
const base = '/portal';
const mime = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};
const files = await readdir(path.join(root, 'assets'));
assert.deepEqual(
  files.filter(name => /ThemeStudio|ThemeDock/i.test(name)),
  []
);
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1');
  if (!url.pathname.startsWith(base + '/')) {
    res.writeHead(404);
    res.end();
    return;
  }
  const sub = url.pathname.slice(base.length + 1) || 'index.html';
  try {
    const data = await readFile(path.join(root, sub));
    res.writeHead(200, { 'Content-Type': mime[path.extname(sub)] ?? 'application/octet-stream' });
    res.end(data);
  } catch {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(await readFile(path.join(root, 'index.html')));
  }
});
await new Promise(r => server.listen(19650, '127.0.0.1', r));
const browser = await launchBrowser();
const page = await browser.newPage();
const errors = [];
const requests = [];
page.on('pageerror', e => errors.push(e.message));
page.on('request', r => requests.push(r.url()));
try {
  await page.goto('http://127.0.0.1:19650/portal/', { waitUntil: 'networkidle' });
  await page.getByTestId('screen-shell').waitFor();
  assert.match(page.url(), /\/portal\/screen\/command$/);
  await page.reload({ waitUntil: 'networkidle' });
  await page.getByTestId('screen-shell').waitFor();
  assert.equal(await page.getByTestId('theme-studio-open').count(), 0);
  assert.equal(await page.evaluate(() => document.documentElement.getAttribute('theme-mode')), 'dark');
  assert.equal(await page.evaluate(() => document.querySelector('#nds-theme-stylesheet')?.textContent), '');
  assert.equal(await page.evaluate(() => typeof window.__NDS_LAYOUT_STORE__), 'undefined');
  assert.ok(requests.some(url => url.endsWith('/portal/config.js')));
  assert.equal(
    requests.some(url => /ThemeStudio|ThemeDock/i.test(url)),
    false
  );
  assert.deepEqual(errors, []);
  console.log(
    JSON.stringify(
      {
        browser: browser.version(),
        url: page.url(),
        screenOnly: true,
        studioAssetCount: 0,
        configLoaded: true,
        adminStyleEmpty: true,
        adminStoreAbsent: true,
        pageErrors: errors
      },
      null,
      2
    )
  );
} finally {
  await browser.close();
  await new Promise(r => server.close(r));
}
