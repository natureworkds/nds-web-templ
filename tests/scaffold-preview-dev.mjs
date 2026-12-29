import assert from 'node:assert/strict';
import * as fs from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import { spawn, spawnSync } from 'node:child_process';
import { launchBrowser } from './browser-launch.mjs';

// Actual generated fixture directories prepared by the local candidate runner.
const root = process.env.NDS_SCAFFOLD_FIXTURES;
const pnpm = process.env.NDS_TEST_PNPM || process.env.npm_execpath;
assert.ok(root && pnpm, 'Set NDS_SCAFFOLD_FIXTURES and run using pinned pnpm/Node');
async function reservePort() {
  const s = http.createServer();
  await new Promise(r => s.listen(0, '127.0.0.1', r));
  const p = s.address().port;
  await new Promise(r => s.close(r));
  return p;
}
async function start(cwd, script, label) {
  const port = await reservePort(),
    origin = 'http://127.0.0.1:' + port;
  const child = spawn(process.execPath, [pnpm, script, '--port', String(port), '--strictPort'], {
    cwd,
    detached: process.platform !== 'win32',
    stdio: ['ignore', 'pipe', 'pipe']
  });
  const write = await fs.open(path.join(root, label + '.log'), 'w');
  child.stdout.on('data', b => write.write(b).catch(() => {}));
  child.stderr.on('data', b => write.write(b).catch(() => {}));
  const stop = async () => {
    try {
      if (process.platform !== 'win32') process.kill(-child.pid, 'SIGTERM');
      else spawnSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
    } catch {}
    await new Promise(r => setTimeout(r, 250));
    await write.close();
  };
  for (let i = 0; i < 240; i++) {
    if (child.exitCode !== null) {
      await stop();
      throw Error(label + ' exited ' + child.exitCode);
    }
    try {
      await fetch(origin);
      return { origin, stop };
    } catch {}
    await new Promise(r => setTimeout(r, 250));
  }
  await stop();
  throw Error(label + ' timeout');
}
(async () => {
  const browser = await launchBrowser();
  const out = { browser: browser.version(), preview: [], playground: null };
  const page = await browser.newPage();
  try {
    for (const spec of [
      { dir: 'root app', base: '/', id: 's2-root-business' },
      { dir: 'portal app', base: '/portal/', id: 's2-portal-business' }
    ]) {
      const s = await start(path.join(root, spec.dir), 'preview', 'preview-' + spec.id);
      try {
        const res = await fetch(s.origin + spec.base + 'config.js');
        const contentType = res.headers.get('content-type');
        const body = await res.text();
        assert.equal(res.status, 200);
        assert.match(contentType, /javascript/);
        assert.match(body, /__NDS_CFG__/);
        const errors = [];
        const onError = e => errors.push(e.message);
        page.on('pageerror', onError);
        await page.goto(s.origin + spec.base + 'dashboard/base', { waitUntil: 'networkidle' });
        await page.getByTestId('dashboard-base-page').waitFor();
        assert.equal(await page.evaluate(() => window.__NDS_CFG__.access.mode), 'demo');
        await page.goto(s.origin + spec.base + spec.id + '/view', { waitUntil: 'networkidle' });
        await page.getByTestId(spec.id + '-view').waitFor();
        await page.reload({ waitUntil: 'networkidle' });
        await page.getByTestId(spec.id + '-view').waitFor();
        assert.deepEqual(errors, []);
        out.preview.push({
          base: spec.base,
          configMime: contentType,
          deepLink: true,
          reload: true,
          pageErrors: errors
        });
        console.log('Preview passed', spec.base, contentType);
        page.off('pageerror', onError);
      } finally {
        await s.stop();
      }
    }
    const fixture = path.join(root, 'playground plugin');
    const production = path.join(fixture, 'dist');
    for (const relative of await fs.readdir(production, { recursive: true })) {
      if (!/\.(?:html|js|css)$/u.test(relative)) continue;
      const bytes = await fs.readFile(path.join(production, relative), 'utf8');
      assert.doesNotMatch(bytes, /playground-ping|playground-result|插件本地调试/);
    }
    const s = await start(fixture, 'dev', 'playground-dev');
    const component = path.join(fixture, 'src/components/PluginView.vue'),
      css = path.join(fixture, 'src/components/plugin-view.css');
    const originalVue = await fs.readFile(component, 'utf8'),
      originalCss = await fs.readFile(css, 'utf8');
    try {
      const errors = [];
      const onError = e => errors.push(e.message);
      page.on('pageerror', onError);
      await page.goto(s.origin + '/', { waitUntil: 'networkidle' });
      const view = page.getByTestId('s2-playground-view');
      await view.waitFor();
      await page.getByTestId('plugin-increment').click();
      assert.match(await page.getByTestId('playground-count').innerText(), /1/);
      await page.getByTestId('playground-ping').click();
      await page.waitForFunction(
        () => document.querySelector('[data-testid=playground-result]')?.textContent === 'playground'
      );
      await fs.writeFile(css, originalCss.replace('3px solid', '5px solid'));
      await page.waitForFunction(
        () =>
          getComputedStyle(document.querySelector('[data-testid=s2-playground-view]')).borderInlineStartWidth === '5px'
      );
      await fs.writeFile(component, originalVue.replace('计数 {{ count }}', '热更新 {{ count }}'));
      await page.waitForFunction(() =>
        document.querySelector('[data-testid=plugin-increment]')?.textContent.includes('热更新')
      );
      assert.match(await page.getByTestId('plugin-increment').innerText(), /1/);
      assert.deepEqual(errors, []);
      out.playground = {
        realSfc: true,
        event: true,
        mockAction: true,
        cssHmr: true,
        vueHmr: true,
        stateRetained: true,
        productionExcludesPlayground: true,
        pageErrors: errors
      };
      page.off('pageerror', onError);
    } finally {
      await fs.writeFile(component, originalVue);
      await fs.writeFile(css, originalCss);
      await s.stop();
    }
    console.log(JSON.stringify(out, null, 2));
    await fs.writeFile(path.join(root, 'preview-dev-browser.json'), JSON.stringify(out, null, 2) + '\n');
  } finally {
    await browser.close();
  }
})().catch(e => {
  console.error(e);
  process.exitCode = 1;
});
