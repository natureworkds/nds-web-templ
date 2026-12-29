import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { launchBrowser } from './browser-launch.mjs';
import { launchSafariBrowser, instrumentSafariHtml } from './safari-native-page.mjs';
const safari=process.env.NDS_TEST_CHANNEL==='safari';

const [app, plugin] = process.argv.slice(2);
assert.ok(
  app && plugin,
  'Usage: node tests/scaffold-app-pure-composition.mjs <generated app root> <generated pure plugin root>'
);
const descriptor = JSON.parse(await readFile(path.join(app, 'config/nds-app.json'), 'utf8'));
const spa = path.join(app, 'dist/spa'),
  remoteDir = path.join(plugin, 'dist');
const manifest = JSON.parse(await readFile(path.join(remoteDir, 'manifest.json'), 'utf8'));
const id = manifest.id,
  base = '/portal/';
const mime = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml'
};
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const requests = [];
async function tree(dir) {
  const out = {};
  for (const file of await readdir(dir, { recursive: true, withFileTypes: true })) {
    if (!file.isFile()) continue;
    const full = path.join(file.parentPath ?? file.path, file.name);
    out[path.relative(dir, full)] = sha(await readFile(full));
  }
  return out;
}
async function serve(handler) {
  const server = http.createServer((q, r) =>
    handler(q, r).catch(error => {
      console.error(error);
      r.writeHead(500).end('fixture error');
    })
  );
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  return { server, origin: 'http://127.0.0.1:' + server.address().port };
}
async function content(root, relative, response, fallback, observe=false) {
  const file = path.join(root, relative || 'index.html');
  try {
    response.setHeader('Content-Type', mime[path.extname(file)] || 'application/octet-stream');
    const data=await readFile(file);
    response.end(observe&&path.extname(file)==='.html'?instrumentSafariHtml(data.toString('utf8')):data);
  } catch {
    if (fallback) {
      response.setHeader('Content-Type', 'text/html');
      const html=await readFile(path.join(root, 'index.html'));
      response.end(observe?instrumentSafariHtml(html.toString('utf8')):html);
    } else response.writeHead(404).end('missing');
  }
}
let host, remote, browser;
try {
  const before = await tree(spa),
    remoteBefore = await tree(remoteDir);
  assert.equal(manifest.entry, './remoteEntry.js');
  assert.equal(
    manifest.integrity,
    'sha256-' +
      createHash('sha256')
        .update(await readFile(path.join(remoteDir, 'remoteEntry.js')))
        .digest('base64')
  );
  remote = await serve(async (q, r) => {
    const u = new URL(q.url, 'http://localhost');
    requests.push({
      path: u.pathname,
      authorization: Boolean(q.headers.authorization),
      cookie: Boolean(q.headers.cookie)
    });
    r.setHeader('Access-Control-Allow-Origin', '*');
    const variants = {
      '/bad-sdk.json': { sdkRange: '^99.0.0' },
      '/bad-css.json': { styles: [...manifest.styles, './missing.css'] },
      '/bad-integrity.json': { integrity: 'sha256-' + Buffer.alloc(32).toString('base64') },
      '/bad-origin.json': { entry: 'https://blocked.invalid/remoteEntry.js' }
    };
    if (variants[u.pathname]) {
      r.setHeader('Content-Type', 'application/json');
      return r.end(JSON.stringify({ ...manifest, ...variants[u.pathname] }));
    }
    return content(remoteDir, u.pathname.slice(1), r, false);
  });
  host = await serve(async (q, r) => {
    const u = new URL(q.url, 'http://localhost');
    if (u.pathname === base + 'config.js') {
      r.setHeader('Content-Type', 'text/javascript');
      return r.end(
        'window.__NDS_CFG__=' +
          JSON.stringify({
            requestDemo: false,
            access: { mode: 'demo' },
            origins: [{ tag: 'api', baseURL: host.origin + '/api/', authDomain: 'host-sso' }],
            allowedPluginOrigins: [host.origin, remote.origin],
            hostCapabilities: ['canvas-webgl', 'web-worker', 'storage-indexeddb'],
            assetPolicy: { mode: 'local' },
            navigationResources: { allowedOrigins: [], frames: {}, links: {} }
          })
      );
    }
    return content(spa, u.pathname.startsWith(base) ? u.pathname.slice(base.length) : u.pathname, r, true, safari);
  });
  browser = await (safari?launchSafariBrowser():launchBrowser());
  const page = await browser.newPage(),
    errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(host.origin + base, { waitUntil: 'networkidle' });
  await page.getByTestId('dashboard-base-page').waitFor();
  const rejection = async (name, pattern) => {
    const message = await page.evaluate(
      async url => {
        try {
          await window.__NDS_PLUGIN_HOST__.loadRemoteManifest(url);
          return '';
        } catch (e) {
          return e.message;
        }
      },
      remote.origin + '/' + name
    );
    assert.match(message, pattern);
    assert.equal(await page.evaluate(id => window.__NDS_PLUGIN_HOST__.activeMap.has(id), id), false);
    assert.equal(await page.locator('link[data-nds-plugin-id="' + id + '"]').count(), 0);
  };
  await rejection('bad-sdk.json', /Incompatible sdkRange/);
  await rejection('bad-origin.json', /Blocked remote origin/);
  assert.equal(requests.filter(r => r.path === '/remoteEntry.js').length, 0);
  await rejection('bad-integrity.json', /Integrity mismatch/);
  await rejection('bad-css.json', /Failed to load plugin style/);
  const loaded = await page.evaluate(async url => {
    const response = await window.__NDS_PLUGIN_HOST__.loadRemoteManifest(url);
    return response.instance.pluginId;
  }, remote.origin + '/manifest.json');
  assert.equal(loaded, id);
  const group = page.getByTestId('submenu-plugins');
  await group.waitFor();
  if (!(await group.evaluate(e => e.classList.contains('t-is-opened'))))
    await group.locator(':scope > .t-menu__item').click();
  await page.getByTestId('nav-item-' + id + '.view').click();
  const view = page.getByTestId(id + '-view');
  try{await view.waitFor();}catch(error){if(safari)console.error('Safari route diagnostic',JSON.stringify(await page.evaluate(id=>({url:location.pathname,active:window.__NDS_PLUGIN_HOST__?.activeMap.has(id),navCount:document.querySelectorAll('[data-testid="nav-item-'+id+'.view"]').length,viewCount:document.querySelectorAll('[data-testid="'+id+'-view"]').length,errors:window.__ndsNativeErrors?.(),click:window.__ndsNativeClickWitness}),id)));throw error;}
  assert.equal(new URL(await page.evaluate(()=>location.href)).pathname, base + id + '/view');
  await view.locator('img').evaluate(img => img.decode());
  const visual = await view.evaluate(e => ({
    border: getComputedStyle(e).borderInlineStartWidth,
    image: e.querySelector('img').naturalWidth,
    src: e.querySelector('img').src
  }));
  assert.equal(visual.border, '3px');
  assert.equal(visual.image, 24);
  assert.ok(visual.src.startsWith(remote.origin + '/assets/'));
  await page.leaveCompactMenu?.();
  await page.getByTestId('plugin-increment').click();
  assert.match(await page.getByTestId('plugin-increment').innerText(), /1/);
  const ping = await page.evaluate(
    async id =>
      window.__NDS_PLUGIN_HOST__.actions.dispatch(id + '.ping', { echo: 'generated app' }, { caller: 'user' }),
    id
  );
  assert.deepEqual(ping, { pong: 'generated app' });
  const result = await page.evaluate(id => window.__NDS_PLUGIN_HOST__.unloadPlugin(id), id);
  assert.equal(result.unloaded, true);
  await page.getByTestId('dashboard-base-page').waitFor();
  assert.equal(await page.getByTestId('nav-item-' + id + '.view').count(), 0);
  assert.equal(await page.locator('link[data-nds-plugin-id="' + id + '"]').count(), 0);
  assert.equal(await page.evaluate(id => window.__NDS_PLUGIN_HOST__.actions.hasAction(id + '.ping'), id), false);
  assert.deepEqual(await tree(spa), before);
  assert.deepEqual(await tree(remoteDir), remoteBefore);
  assert.ok(requests.every(r => !r.authorization && !r.cookie));
  await page.flushObservedErrors?.();
  assert.deepEqual(errors, []);
  console.log(
    JSON.stringify(
      {
        browser: browser.version(),
        host: descriptor.appId,
        plugin: id,
        base,
        visual,
        negativeCases: 4,
        ping: true,
        unload: true,
        unchangedHost: true,
        unchangedRemote: true,
        credentialFree: true,
        pageErrors: errors
      },
      null,
      2
    )
  );
} finally {
  if (browser) await browser.close();
  for (const x of [host, remote]) if (x) await new Promise(resolve => x.server.close(resolve));
}
