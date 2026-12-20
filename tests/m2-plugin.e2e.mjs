import { createHash } from 'node:crypto';
import http from 'node:http';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');
const spaDir = path.join(repoRoot, 'dist/spa');
const pluginDir = path.join(repoRoot, 'dist/plugin');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

async function hashDir(dir) {
  const out = {};
  async function walk(cur, prefix = '') {
    const entries = await readdir(cur, { withFileTypes: true });
    entries.sort((a, b) => a.name.localeCompare(b.name));
    for (const e of entries) {
      const full = path.join(cur, e.name);
      const rel = prefix ? `${prefix}/${e.name}` : e.name;
      if (e.isDirectory()) await walk(full, rel);
      else if (e.isFile()) out[rel] = createHash('sha256').update(await readFile(full)).digest('hex');
    }
  }
  await walk(dir);
  return out;
}

const spaHashesBefore = await hashDir(spaDir);

// :19540 Host SPA server (config.js allows :19541 remote plugin origin)
const hostServer = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', 'http://127.0.0.1');
  if (url.pathname === '/config.js') {
    res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8' });
    res.end(`window.__NDS_CFG__ = {
      requestDemo: false,
      origins: [{ tag: 'api', baseURL: 'http://127.0.0.1:19540/api/', authDomain: 'host-sso' }],
      allowedPluginOrigins: ['http://127.0.0.1:19540', 'http://127.0.0.1:19541'],
      hostCapabilities: ['canvas-webgl', 'web-worker', 'storage-indexeddb']
    };`);
    return;
  }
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

// :19541 Remote plugin bundle built via `pnpm build:plugin`
const pluginServer = http.createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  if (req.method === 'OPTIONS') return res.writeHead(204).end();
  const url = new URL(req.url || '/', 'http://127.0.0.1');
  const rel = url.pathname.replace(/^\/+/, '');
  try {
    const data = await readFile(path.join(pluginDir, rel));
    res.writeHead(200, { 'Content-Type': MIME[path.extname(rel)] || 'application/octet-stream' });
    res.end(data);
  } catch {
    res.writeHead(404).end('Not Found');
  }
});

await Promise.all([
  new Promise(r => hostServer.listen(19540, '127.0.0.1', r)),
  new Promise(r => pluginServer.listen(19541, '127.0.0.1', r))
]);

const browser = await chromium.launch({
  headless: true,
  channel: process.env.NDS_TEST_CHANNEL || 'chrome'
});

try {
  const page = await browser.newPage();
  const pageErrors = [];
  page.on('pageerror', err => pageErrors.push(err.message));

  // Mode 1 & 2: Static assembly of demo-map + demo-dispatch (topological order resolved from reverse registry)
  await page.goto('http://127.0.0.1:19540/', { waitUntil: 'networkidle' });
  await page.getByTestId('home-page').waitFor();
  const pluginTag = await page.getByTestId('plugin-count-tag').innerText();
  assert.match(pluginTag, /Active Plugins:\s*2/);
  assert.match(pluginTag, /demo-map/);
  assert.match(pluginTag, /demo-dispatch/);

  // Cross-module action dispatch (demo-dispatch -> demo-map.flyTo) + event echo
  await page.getByTestId('demo-dispatch-flyto-btn').click();
  await page.waitForFunction(() =>
    document.querySelector('[data-testid="demo-map-coords"]')?.textContent?.includes('121.47, 31.23')
  );
  const eventEcho = await page.getByTestId('demo-dispatch-event').innerText();
  assert.match(eventEcho, /121\.47/);

  // Mode 3: Dynamic remote hot-plug of `pnpm build:plugin` output without rebuilding Host SPA
  await page.getByTestId('load-remote-bundle-btn').click();
  await page.getByTestId('remote-bundle-view').waitFor({ timeout: 10000 });
  const remoteStatus = await page.getByTestId('remote-load-status').innerText();
  assert.match(remoteStatus, /^LOADED:nds-demo-bundle@3\.0\.0/);

  // Navigate to remote plugin's dynamically mounted route
  await page.goto('http://127.0.0.1:19540/demo-map/view', { waitUntil: 'networkidle' });
  await page.getByTestId('demo-map-view').waitFor();

  const spaHashesAfter = await hashDir(spaDir);
  assert.deepEqual(spaHashesAfter, spaHashesBefore, 'Host SPA hashes must remain unchanged');
  assert.equal(pageErrors.length, 0, `Unexpected page errors: ${pageErrors.join(' | ')}`);

  console.log('ALL M2 E2E CHECKS PASSED!', {
    pluginTag,
    eventEcho,
    remoteStatus,
    hostSpaFileCount: Object.keys(spaHashesAfter).length,
    pageErrors
  });
} finally {
  await browser.close();
  await Promise.all([
    new Promise(r => hostServer.close(r)),
    new Promise(r => pluginServer.close(r))
  ]);
}
