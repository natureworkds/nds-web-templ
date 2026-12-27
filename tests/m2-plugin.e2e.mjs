import { expandSideGroup } from './admin-navigation.mjs';
import { createHash } from 'node:crypto';
import http from 'node:http';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { launchBrowser } from './browser-launch.mjs';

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
      else if (e.isFile())
        out[rel] = createHash('sha256')
          .update(await readFile(full))
          .digest('hex');
    }
  }
  await walk(dir);
  return out;
}

const spaHashesBefore = await hashDir(spaDir);

// :19540 Host SPA + mock SSO API (/api/probe)
const hostServer = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', 'http://127.0.0.1');
  if (url.pathname === '/config.js') {
    res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8' });
    res.end(`window.__NDS_CFG__ = {
      requestDemo: false, access: { mode: 'demo' },
      origins: [
        { tag: 'api', baseURL: 'http://127.0.0.1:19540/api/', authDomain: 'host-sso' },
        { tag: 'third-party', baseURL: 'http://127.0.0.1:19546/', authDomain: 'external-anon', allowAnonymous: true }
      ],
      allowedPluginOrigins: ['http://127.0.0.1:19540', 'http://127.0.0.1:19541'],
      hostCapabilities: ['canvas-webgl', 'web-worker', 'storage-indexeddb']
    };`);
    return;
  }
  if (url.pathname === '/api/probe') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ origin: 'api', auth: req.headers.authorization || null }));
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

// :19541 Remote plugin bundle built via `pnpm build:plugin` (SAME demoMapPlugin!)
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

// :19546 Independent third-party origin (must NOT receive host SSO Bearer token)
const thirdPartyServer = http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
  if (req.method === 'OPTIONS') return res.writeHead(204).end();
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ origin: 'third-party', auth: req.headers.authorization || null }));
});

await Promise.all([
  new Promise(r => hostServer.listen(19540, '127.0.0.1', r)),
  new Promise(r => pluginServer.listen(19541, '127.0.0.1', r)),
  new Promise(r => thirdPartyServer.listen(19546, '127.0.0.1', r))
]);

const browser = await launchBrowser();

/** Runs IDENTICAL route, action, and AE-managed request assertions on demo-map */
async function assertSameDemoMapBehavior(page, modeLabel) {
  const probe = await page.evaluate(async () => {
    const host = window.__NDS_PLUGIN_HOST__;
    const fly = await host.actions.requestAiAction('demo-map.flyTo', { lng: 120.15, lat: 30.28, zoom: 13 });
    const apiRes = await host.actions.requestAiAction('demo-map.probeApi', { service: 'api', path: '/probe' });
    const extRes = await host.actions.requestAiAction('demo-map.probeApi', {
      service: 'third-party',
      path: '/weather'
    });
    return { fly, apiRes, extRes };
  });
  assert.equal(probe.fly.output.success, true, `${modeLabel}: flyTo failed`);
  assert.equal(probe.fly.output.lng, 120.15, `${modeLabel}: lng mismatch`);
  assert.equal(probe.apiRes.output.auth, 'Bearer m2-ae-sso-token', `${modeLabel}: AE SSO token missing on api`);
  assert.equal(probe.extRes.output.auth, null, `${modeLabel}: SSO token leaked to third-party origin!`);
  await page.getByTestId('goto-demo-map').click();
  await page.getByTestId('demo-map-view').waitFor();
  const coords = await page.getByTestId('demo-map-coords').innerText();
  assert.match(coords, /120\.15,\s*30\.28/, `${modeLabel}: view did not reflect flyTo coords`);
}

try {
  const pageErrors = [];

  // Mode 1 & 2: Static assembly of demo-map + demo-dispatch
  const pageStatic = await browser.newPage();
  pageStatic.on('pageerror', err => pageErrors.push(err.message));
  await pageStatic.addInitScript(() => sessionStorage.setItem('nds-access-token', 'm2-ae-sso-token'));
  await pageStatic.goto('http://127.0.0.1:19540/workspace/workbench', { waitUntil: 'networkidle' });
  await pageStatic.getByTestId('home-page').waitFor();
  assert.match(await pageStatic.getByTestId('plugin-count-tag').innerText(), /Active Plugins:\s*2/);
  await assertSameDemoMapBehavior(pageStatic, 'StaticMode');
  await pageStatic.close();

  // Mode 3: Same demo-map plugin loaded REMOTELY via `pnpm build:plugin` (?mode=remote-only)
  const pageRemote = await browser.newPage();
  pageRemote.on('pageerror', err => pageErrors.push(err.message));
  await pageRemote.addInitScript(() => sessionStorage.setItem('nds-access-token', 'm2-ae-sso-token'));
  await pageRemote.goto('http://127.0.0.1:19540/?mode=remote-only', { waitUntil: 'networkidle' });
  await pageRemote.getByTestId('dashboard-base-page').waitFor();
  assert.equal(new URL(pageRemote.url()).searchParams.get('mode'), 'remote-only');
  await expandSideGroup(pageRemote, 'workspace');
  await pageRemote.getByTestId('nav-item-workspace-workbench').click();
  await pageRemote.getByTestId('home-page').waitFor();
  assert.match(await pageRemote.getByTestId('plugin-count-tag').innerText(), /Active Plugins:\s*0/);

  await pageRemote.getByTestId('load-remote-bundle-btn').click();
  try {
    await pageRemote.waitForFunction(() =>
      document.querySelector('[data-testid="remote-load-status"]')?.textContent?.startsWith('LOADED:demo-map@3.0.0')
    );
  } catch (error) {
    console.error('Remote install diagnostic', await pageRemote.evaluate(() => ({
      url:location.href, status:document.querySelector('[data-testid="remote-load-status"]')?.textContent ?? null,
      active:[...(window.__NDS_PLUGIN_HOST__?.activeMap.keys()??[])],
      auth:window.__NDS_AUTH_STORE__?.accessState?.status,
      route:document.querySelector('#q-app')?.__vue_app__?.config.globalProperties.$router?.hasRoute('demo-map.view')
    })), pageErrors);
    throw error;
  }
  await assertSameDemoMapBehavior(pageRemote, 'RemoteHotPlugMode');
  await pageRemote.close();

  const spaHashesAfter = await hashDir(spaDir);
  assert.deepEqual(spaHashesAfter, spaHashesBefore, 'Host SPA hashes must remain unchanged');
  assert.equal(pageErrors.length, 0, `Unexpected page errors: ${pageErrors.join(' | ')}`);

  console.log('ALL M2 SAME-ENTRY 3-MODE & AE REQUEST CHECKS PASSED!', {
    samePluginId: 'demo-map@3.0.0',
    staticAndRemoteBehaviorIdentical: true,
    aeSsoIsolationVerified: true,
    hostSpaFileCount: Object.keys(spaHashesAfter).length,
    pageErrors
  });
} finally {
  await browser.close();
  await Promise.all([
    new Promise(r => hostServer.close(r)),
    new Promise(r => pluginServer.close(r)),
    new Promise(r => thirdPartyServer.close(r))
  ]);
}
