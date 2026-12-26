import assert from 'node:assert/strict';
import http from 'node:http';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { launchBrowser } from './browser-launch.mjs';

const matrix = process.env.NDS_PRODUCT_MATRIX_DIST || 'dist';
const browser = await launchBrowser();
const result = {};
try {
  for (const [kind, port] of [
    ['screen', 19549],
    ['admin', 19550]
  ]) {
    const root = path.resolve(matrix, 'matrix-' + kind);
    const assets = await readdir(path.join(root, 'assets'));
    const studioAssets = assets.filter(name => /ThemeStudio|ThemeDock|ThemeFilePanel|admin-theme-files/i.test(name));
    assert.equal(studioAssets.length > 0, kind === 'admin');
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
        const content = await readFile(file);
        res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream' });
        res.end(content);
      } catch {
        res.writeHead(200, { 'Content-Type': 'text/html' });
        res.end(await readFile(path.join(root, 'index.html')));
      }
    });
    await new Promise(resolve => server.listen(port, '127.0.0.1', resolve));
    const page = await browser.newPage();
    const errors = [];
    const requests = [];
    page.on('pageerror', err => errors.push(err.message));
    page.on('request', request => requests.push(request.url()));
    try {
      const base = 'http://127.0.0.1:' + port;
      await page.goto(base + '/', { waitUntil: 'networkidle' });
      if (kind === 'screen') {
        await page.getByTestId('screen-shell').waitFor();
        assert.equal(await page.getByTestId('theme-studio-open').count(), 0);
        assert.equal(await page.getByTestId('theme-file-open').count(), 0);
        assert.equal(await page.getByTestId('screen-back-admin').count(), 0);
        assert.equal(await page.evaluate(() => document.documentElement.getAttribute('theme-mode')), 'dark');
        await page.goto(base + '/dashboard/base', { waitUntil: 'networkidle' });
        await page.getByTestId('screen-shell').waitFor();
        assert.match(page.url(), /\/screen\/command$/);
        assert.equal(
          requests.some(url => /ThemeStudio|ThemeDock|ThemeFilePanel|admin-theme-files/i.test(url)),
          false
        );
      } else {
        await page.getByTestId('dashboard-base-page').waitFor();
        assert.equal(await page.getByTestId('goto-screen-btn').count(), 0);
        assert.equal(
          requests.some(url => /ThemeStudio/i.test(url)),
          false
        );
        await page.getByTestId('theme-studio-open').click();
        await page.getByTestId('theme-studio').waitFor();
        await page.getByTestId('theme-file-open').click();
        await page.getByTestId('theme-file-panel').waitFor();
        assert.equal(await page.getByTestId('theme-file-source').innerText(), '当前预览');
        assert.equal(await page.getByTestId('studio-import').count(), 1);
        assert.equal(await page.getByTestId('theme-studio').locator('footer button').count(), 2);
        assert.equal(
          requests.some(url => /ThemeStudio/i.test(url)),
          true
        );
        await page.goto(base + '/screen/command', { waitUntil: 'networkidle' });
        await page.getByTestId('dashboard-base-page').waitFor();
        assert.match(page.url(), /\/dashboard\/base$/);
      }
      assert.deepEqual(errors, []);
      result[kind] = {
        studioAssets,
        studioLoaded: requests.some(url => /ThemeStudio/i.test(url)),
        finalUrl: new URL(page.url()).pathname,
        pageErrors: errors
      };
    } finally {
      await page.close();
      await new Promise(resolve => server.close(resolve));
    }
  }
  console.log(JSON.stringify({ browser: browser.version(), result }, null, 2));
} finally {
  await browser.close();
}
