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

await new Promise(resolve => server.listen(19543, '127.0.0.1', resolve));

const browser = await chromium.launch({
  headless: true,
  channel: process.env.NDS_TEST_CHANNEL || 'chrome'
});

try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const requests = [];
  const pageErrors = [];
  page.on('request', req => requests.push(req.url()));
  page.on('pageerror', err => pageErrors.push(err.message));

  await page.goto('http://127.0.0.1:19543/', { waitUntil: 'networkidle' });
  await page.getByTestId('home-page').waitFor();

  // 1. Zero chat chunk requested on initial load (R10)
  const preChatReqs = requests.filter(u => /chat|CopilotDrawer/i.test(u));
  assert.equal(preChatReqs.length, 0);

  // 2. Open CopilotDrawer & verify ContextHub redacts sensitive token and phone (R19)
  await page.getByTestId('open-copilot-btn').click();
  await page.getByTestId('copilot-drawer').waitFor({ timeout: 10000 });
  await page.waitForFunction(() =>
    document.querySelector('[data-testid="copilot-ctx-output"]')?.textContent?.includes('demo-map.context')
  );
  const ctxText = await page.getByTestId('copilot-ctx-output').innerText();
  assert.ok(!ctxText.includes('raw-secret-token-must-redact'), 'Sensitive accessToken leaked!');
  assert.ok(!ctxText.includes('13912345678'), 'Sensitive phone number leaked!');
  assert.ok(ctxText.includes('[REDACTED]'), 'Expected [REDACTED] marker in ContextHub output');

  // 3. Spawn whitelist map card -> allowed action succeeds -> forbidden action blocked (R21)
  await page.getByTestId('copilot-spawn-card').click();
  await page.getByTestId('ai-block-allowed-btn').waitFor();
  await page.getByTestId('ai-block-allowed-btn').click();
  await page.waitForFunction(() =>
    document.querySelector('[data-testid="ai-block-feedback"]')?.textContent?.includes('113.26')
  );

  await page.getByTestId('ai-block-forbidden-btn').click();
  await page.waitForFunction(() =>
    document.querySelector('[data-testid="ai-block-feedback"]')?.textContent?.includes('无权触发动作')
  );
  const forbiddenMsg = await page.getByTestId('ai-block-feedback').innerText();

  // 4. Trigger dangerous action -> ConfirmCard appears -> human approves -> executes with callId (R06)
  await page.getByTestId('copilot-request-dangerous').click();
  await page.getByTestId('confirm-card').waitFor();
  await page.getByTestId('confirm-card-approve').click();
  await page.waitForFunction(() =>
    document.querySelector('[data-testid="copilot-confirm-result"]')?.textContent?.includes('CONFIRMED_OK')
  );
  const confirmResult = await page.getByTestId('copilot-confirm-result').innerText();

  // 5. Unload demo-map plugin -> historical card in CopilotDrawer degrades to unavailable placeholder (R21)
  await page.keyboard.press('Escape');
  await page.getByTestId('unload-demo-map-btn').first().click();
  await page.waitForFunction(() =>
    !document.querySelector('[data-testid="plugin-count-tag"]')?.textContent?.includes('demo-map')
  );
  await page.getByTestId('open-copilot-btn').click();
  await page.getByTestId('ai-block-unavailable').waitFor({ timeout: 5000 });
  const unavailableText = await page.getByTestId('ai-block-unavailable').innerText();
  assert.match(unavailableText, /组件已停用\/不可用/);

  assert.equal(pageErrors.length, 0, `Unexpected page errors: ${pageErrors.join(' | ')}`);
  console.log('ALL M4 E2E CHECKS PASSED!', {
    preChatReqs: preChatReqs.length,
    contextRedacted: true,
    forbiddenMsg,
    confirmResult,
    unavailableText,
    pageErrors
  });
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}
