import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');
const spaDir = path.join(repoRoot, 'dist/spa');
const pluginDir = path.join(repoRoot, 'dist/plugin');

const args = process.argv.slice(2);
const roundsIdx = args.indexOf('--rounds');
const totalRounds = roundsIdx >= 0 ? Number(args[roundsIdx + 1]) : 20;
const warmupRounds = 10;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

const hostServer = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', 'http://127.0.0.1');
  if (url.pathname === '/config.js') {
    res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8' });
    res.end(`window.__NDS_CFG__ = {
      requestDemo: false,
      origins: [{ tag: 'api', baseURL: 'http://127.0.0.1:19544/api/', authDomain: 'host-sso' }],
      allowedPluginOrigins: ['http://127.0.0.1:19544', 'http://127.0.0.1:19541'],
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
  new Promise(r => hostServer.listen(19544, '127.0.0.1', r)),
  new Promise(r => pluginServer.listen(19541, '127.0.0.1', r))
]);

const browser = await chromium.launch({
  headless: true,
  channel: process.env.NDS_TEST_CHANNEL || 'chrome'
});

try {
  const context = await browser.newContext();
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send('HeapProfiler.enable');
  await cdp.send('Performance.enable');

  const pageErrors = [];
  page.on('pageerror', err => pageErrors.push(err.message));

  await page.goto('http://127.0.0.1:19544/', { waitUntil: 'networkidle' });
  await page.getByTestId('home-page').waitFor();

  const measureHeapMiB = async () => {
    await cdp.send('HeapProfiler.collectGarbage');
    const { metrics } = await cdp.send('Performance.getMetrics');
    const used = metrics.find(m => m.name === 'JSHeapUsedSize')?.value ?? 0;
    return Number((used / 1024 / 1024).toFixed(2));
  };

  const runCycle = async () => {
    await page.evaluate(async () => {
      const host = window.__NDS_PLUGIN_HOST__;
      await host.loadRemoteManifest('http://127.0.0.1:19541/manifest.json');
      await host.unloadPlugin('nds-demo-bundle');
    });
  };

  // Warmup cycles
  for (let i = 0; i < warmupRounds; i += 1) await runCycle();
  const warmupHeapMiB = await measureHeapMiB();

  // Measured stress rounds
  const samples = [];
  for (let i = 1; i <= totalRounds; i += 1) {
    await runCycle();
    if (i % 20 === 0 || i === totalRounds) {
      samples.push({ round: i, heapMiB: await measureHeapMiB() });
    }
  }

  const finalHeapMiB = samples[samples.length - 1].heapMiB;
  const deltaMiB = Number((finalHeapMiB - warmupHeapMiB).toFixed(2));

  const postState = await page.evaluate(() => {
    const host = window.__NDS_PLUGIN_HOST__;
    return {
      activePluginIds: [...host.activeMap.keys()],
      residualStyleLinks: document.querySelectorAll('link[data-nds-plugin-id]').length,
      residualRemoteAction: host.actions.hasAction('nds-demo-bundle.ping')
    };
  });

  assert.equal(postState.residualStyleLinks, 0, 'Expected 0 residual plugin <link> tags');
  assert.equal(postState.residualRemoteAction, false, 'Expected remote action to be completely unregistered');
  assert.deepEqual(postState.activePluginIds.sort(), ['demo-dispatch', 'demo-map']);
  assert.ok(deltaMiB <= 4, `Heap grew by ${deltaMiB} MiB (> 4 MiB threshold) over ${totalRounds} rounds`);
  assert.equal(pageErrors.length, 0, `Unexpected page errors: ${pageErrors.join(' | ')}`);

  console.log(`ALL M5 STRESS CHECKS PASSED (${totalRounds} rounds)!`, {
    warmupRounds,
    totalRounds,
    warmupHeapMiB,
    finalHeapMiB,
    deltaMiB,
    samples,
    postState,
    pageErrors
  });
} finally {
  await browser.close();
  await Promise.all([
    new Promise(r => hostServer.close(r)),
    new Promise(r => pluginServer.close(r))
  ]);
}
