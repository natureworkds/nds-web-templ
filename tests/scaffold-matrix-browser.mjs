import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import * as fs from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import { spawn, spawnSync } from 'node:child_process';
import { launchBrowser } from './browser-launch.mjs';

const matrix = process.env.NDS_GENERATED_MATRIX_DIR;
const pnpm = process.env.NDS_TEST_PNPM || process.env.npm_execpath;
assert.ok(matrix && pnpm, 'Set generated matrix and pinned pnpm entry');
const keys = ['A', 'B', 'D', 'E', 'F', 'G'];
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
async function port() {
  const server = http.createServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const number = server.address().port;
  await new Promise(resolve => server.close(resolve));
  return number;
}
async function serve(spec, script) {
  const number = await port(),
    origin = 'http://127.0.0.1:' + number;
  const args = script === 'preview' ? [pnpm, script, '--port', String(number), '--strictPort'] : [pnpm, script];
  const log = await fs.open(path.join(matrix, spec.key + '-' + script + '.log'), 'w');
  const child = spawn(process.execPath, args, {
    cwd: spec.app,
    env: { ...process.env, NDS_DEV_PORT: String(number) },
    stdio: ['ignore', 'pipe', 'pipe'],
    detached: process.platform !== 'win32'
  });
  child.stdout.on('data', data => log.write(data).catch(() => {}));
  child.stderr.on('data', data => log.write(data).catch(() => {}));
  async function stop() {
    try {
      if (process.platform === 'win32')
        spawnSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
      else process.kill(-child.pid, 'SIGTERM');
    } catch {}
    await new Promise(resolve => setTimeout(resolve, 250));
    await log.close();
  }
  for (let i = 0; i < 360; i++) {
    if (child.exitCode !== null) {
      await stop();
      throw Error(spec.key + ' ' + script + ' exited ' + child.exitCode);
    }
    try {
      const response = await fetch(origin + spec.base + 'config.js');
      if (response.ok) return { origin, stop };
    } catch {}
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  await stop();
  throw Error(spec.key + ' ' + script + ' server timeout');
}
const browser = await launchBrowser();
const page = await browser.newPage();
page.setDefaultTimeout(60000);
const result = [];
try {
  for (const key of keys) {
    if (process.env.NDS_MATRIX_ONLY && process.env.NDS_MATRIX_ONLY !== key) continue;
    const spec = JSON.parse(await fs.readFile(path.join(matrix, key + '-build-evidence.json'), 'utf8'));
    const errors = [],
      requests = [],
      onError = e => errors.push(e.message),
      onRequest = r => requests.push(r.url());
    page.on('pageerror', onError);
    page.on('request', onRequest);
    const landing = spec.kind === 'screen' ? 'screen/command' : 'dashboard/base';
    const marker = spec.kind === 'screen' ? 'screen-shell' : 'dashboard-base-page';
    const business = spec.id + '/view';
    const preview = await serve(spec, 'preview');
    let contentType;
    try {
      const res = await fetch(preview.origin + spec.base + 'config.js');
      contentType = res.headers.get('content-type');
      assert.equal(res.status, 200);
      assert.match(contentType, /javascript/);
      assert.match(await res.text(), /__NDS_CFG__/);
      await page.goto(preview.origin + spec.base + landing, { waitUntil: 'networkidle', timeout: 60000 });
      await page.getByTestId(marker).waitFor();
      assert.equal(await page.evaluate(() => window.__NDS_CFG__?.access?.mode), 'demo');
      await page.goto(preview.origin + spec.base + business, { waitUntil: 'networkidle', timeout: 60000 });
      await page.getByTestId(spec.id + '-view').waitFor();
      await page.reload({ waitUntil: 'networkidle', timeout: 60000 });
      await page.getByTestId(spec.id + '-view').waitFor();
      assert.equal(new URL(page.url()).pathname, spec.base + business);
      if (spec.kind === 'screen') {
        assert.equal(await page.getByTestId('theme-studio-open').count(), 0);
        assert.equal(requests.filter(url => /ThemeStudio|ThemeDock|admin-theme-files/i.test(url)).length, 0);
      }
    } finally {
      await preview.stop();
    }
    const css = path.join(spec.app, 'src/features/generated-business/style.css');
    const entry = path.join(spec.app, 'src/features/generated-business/index.ts');
    const cssOriginal = await fs.readFile(css, 'utf8'),
      entryOriginal = await fs.readFile(entry, 'utf8');
    const dev = await serve(spec, 'dev');
    try {
      await page.goto(dev.origin + spec.base + business, { waitUntil: 'networkidle', timeout: 90000 });
      const view = page.getByTestId(spec.id + '-view');
      await view.waitFor();
      await fs.writeFile(css, cssOriginal + '\n.generated-business { border-top: 5px solid rgb(1, 120, 1); }\n');
      await page.waitForFunction(
        id => getComputedStyle(document.querySelector('[data-testid="' + id + '-view"]')).borderTopWidth === '5px',
        spec.id
      );
      const next = entryOriginal.replace("h('h2', descriptor.title)", "h('h2', descriptor.title + ' HMR_CHECK')");
      assert.notEqual(next, entryOriginal, 'Generated business source witness changed');
      await fs.writeFile(entry, next);
      await page.waitForFunction(
        id => document.querySelector('[data-testid="' + id + '-view"]')?.textContent.includes('HMR_CHECK'),
        spec.id,
        { timeout: 60000 }
      );
    } finally {
      await fs.writeFile(css, cssOriginal);
      await fs.writeFile(entry, entryOriginal);
      await dev.stop();
    }
    for (const [file, digest] of Object.entries(spec.hostFiles)) {
      assert.equal(
        hash(await fs.readFile(path.join(spec.app, 'dist/spa', file))),
        digest,
        'Preview/dev must not change production file ' + file
      );
    }
    assert.deepEqual(errors, []);
    result.push({
      key,
      kind: spec.kind,
      base: spec.base,
      configMime: contentType,
      deepLink: true,
      reload: true,
      dev: true,
      cssHmr: true,
      codeHmr: true,
      hostBytesUnchanged: true,
      pageErrors: errors
    });
    console.log(JSON.stringify(result.at(-1)));
    page.off('pageerror', onError);
    page.off('request', onRequest);
  }
  await fs.writeFile(
    path.join(
      matrix,
      process.env.NDS_MATRIX_ONLY ? 'preview-dev-' + process.env.NDS_MATRIX_ONLY + '.json' : 'six-preview-dev.json'
    ),
    JSON.stringify({ browser: browser.version(), result }, null, 2) + '\n'
  );
} finally {
  await browser.close();
}
