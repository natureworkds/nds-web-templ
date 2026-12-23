import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';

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

let breakConfigJs = false;

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', 'http://127.0.0.1');
  if (url.pathname === '/config.js' && breakConfigJs) {
    res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8' });
    res.end('window.__NDS_CFG__ = { invalidKey: true };');
    return;
  }
  const rel = url.pathname === '/' ? 'index.html' : url.pathname.replace(/^\/+/, '');
  const file = path.join(spaDir, rel);
  try {
    const data = await readFile(file);
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
    res.end(data);
  } catch {
    // Production history fallback to index.html
    const fallback = await readFile(path.join(spaDir, 'index.html'));
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(fallback);
  }
});

await new Promise(resolve => server.listen(19540, '127.0.0.1', resolve));

const browser = await chromium.launch({
  headless: true,
  channel: process.env.NDS_TEST_CHANNEL || 'chrome'
});

try {
  const page = await browser.newPage();
  const requests = [];
  const pageErrors = [];
  page.on('request', req => requests.push(req.url()));
  page.on('pageerror', err => pageErrors.push(err.message));

  // 1. First screen render: '/' redirects to /dashboard/base preserving query & hash
  await page.goto('http://127.0.0.1:19540/?probe=1#section-a', { waitUntil: 'networkidle' });
  await page.getByTestId('dashboard-base-page').waitFor();
  const landedUrl = new URL(page.url());
  assert.equal(landedUrl.pathname, '/dashboard/base', `Expected /dashboard/base, got ${landedUrl.pathname}`);
  assert.equal(landedUrl.searchParams.get('probe'), '1', 'Redirect must preserve query string');
  assert.equal(landedUrl.hash, '#section-a', 'Redirect must preserve hash');

  // 2. Zero @tdesign-vue-next/chat chunk requested before opening AI drawer
  const preAiChatReqs = requests.filter(u => u.includes('/assets/') && /chat|CopilotDrawer/i.test(u));
  assert.equal(preAiChatReqs.length, 0, `Unexpected eager chat chunks: ${preAiChatReqs.join(', ')}`);

  // 3. Workbench deep-link & runtime config initialization
  await page.goto('http://127.0.0.1:19540/workspace/workbench', { waitUntil: 'networkidle' });
  await page.getByTestId('home-page').waitFor({ timeout: 5000 });
  const originsText = await page.getByTestId('runtime-origins-tag').innerText();
  assert.match(originsText, /Origins:\s*api/);

  // 4. Deep-link direct navigation & full page reload (history fallback, R02)
  await page.goto('http://127.0.0.1:19540/workspace/detail/42', { waitUntil: 'networkidle' });
  await page.getByTestId('workspace-detail-page').waitFor({ timeout: 5000 });
  assert.match(await page.getByTestId('detail-param-id').innerText(), /42/);
  await page.reload({ waitUntil: 'networkidle' });
  await page.getByTestId('workspace-detail-page').waitFor();
  assert.match(await page.getByTestId('detail-param-id').innerText(), /42/);

  // 4. Open Copilot drawer -> lazy loads @tdesign-vue-next/chat cleanly
  await page.getByTestId('open-copilot-btn').click();
  await page.getByTestId('copilot-drawer').waitFor({ timeout: 10000 });
  await page.waitForFunction(() =>
    document.querySelector('[data-testid="copilot-status"]')?.textContent?.includes('已按需就绪')
  );
  const postAiChatReqs = requests.filter(u => /chat|CopilotDrawer/i.test(u));
  assert.ok(postAiChatReqs.length > 0, 'Expected lazy-loaded CopilotDrawer/chat chunks after click');

  assert.equal(pageErrors.length, 0, `Unexpected page errors: ${pageErrors.join(' | ')}`);

  // 5. Invalid config.js renders dedicated configuration-error page and blocks boot
  breakConfigJs = true;
  const errPage = await browser.newPage();
  await errPage.goto('http://127.0.0.1:19540/', { waitUntil: 'networkidle' });
  await errPage.getByTestId('configuration-error').waitFor({ timeout: 5000 });
  const errText = await errPage.getByTestId('configuration-error').innerText();
  assert.match(errText, /应用配置错误/);

  console.log('ALL M1 E2E CHECKS PASSED!', {
    originsText,
    preAiChatReqs: preAiChatReqs.length,
    postAiChatReqs: postAiChatReqs.length,
    deepLinkReloadOk: true,
    invalidConfigBlocked: true,
    pageErrors
  });
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}
