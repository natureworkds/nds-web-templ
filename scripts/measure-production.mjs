import { createServer } from 'node:http';
import { readFile, stat, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { chromium } from '@playwright/test';
const selected = process.argv[2] ?? 'naive';
const base = process.argv[3] ?? '/';
if (!base.startsWith('/') || !base.endsWith('/')) throw new Error('Base must start/end with /');
const root = path.resolve('dist/spa');
const mime = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.json': 'application/json'
};
let simulateUpdate = false;
const server = createServer(async (req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    if (!pathname.startsWith(base)) {
      res.writeHead(404).end();
      return;
    }
    const relative = pathname.slice(base.length) || 'index.html';
    let file = path.resolve(root, relative);
    if (!file.startsWith(root + path.sep)) {
      res.writeHead(403).end();
      return;
    }
    try {
      if (!(await stat(file)).isFile()) throw new Error('not file');
    } catch {
      if (path.extname(relative)) {
        res.writeHead(404).end();
        return;
      }
      file = path.join(root, 'index.html');
    }
    res.setHeader('Content-Type', mime[path.extname(file)] ?? 'application/octet-stream');
    res.setHeader(
      'Cache-Control',
      file.endsWith('index.html') || file.endsWith('config.js') ? 'no-cache' : 'public, max-age=31536000, immutable'
    );
    const content = await readFile(file);
    res.end(
      simulateUpdate && file.endsWith('index.html')
        ? content.toString().replace(/(<meta name="buildTime" content=")[^"]+/, '$1next-build-for-test')
        : content
    );
  } catch {
    res.writeHead(500).end();
  }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;
const browser = await chromium.launch({ channel: process.env.NDS_TEST_CHANNEL ?? 'chrome', headless: true });
const results = [];
try {
  for (let iteration = 0; iteration < 3; iteration++) {
    simulateUpdate = false;
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    const page = await context.newPage();
    const js = new Set();
    const errors = [];
    page.on('request', request => {
      const url = new URL(request.url());
      if (url.origin === 'http://127.0.0.1:' + port && url.pathname.endsWith('.js'))
        js.add(url.pathname.slice(base.length));
    });
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => {
      if (message.type() === 'error') errors.push(message.text().split('\n')[0]);
    });
    const start = performance.now();
    await page.goto('http://127.0.0.1:' + port + base, { waitUntil: 'load' });
    await page.getByTestId('nds-home').waitFor({ timeout: 15000 });
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const interactiveMs = performance.now() - start;
    const chunks = await Promise.all(
      [...js].sort().map(async file => {
        const bytes = await readFile(path.join(root, file));
        return { file, bytes: bytes.length, gzipBytes: gzipSync(bytes).length };
      })
    );
    const gzipBytes = chunks.reduce((n, item) => n + item.gzipBytes, 0);
    const themeSamples = [];
    for (let sample = 0; sample < 9; sample++) {
      themeSamples.push(
        await page.getByRole('button', { name: '主题模式', exact: true }).evaluate(async button => {
          const documentRoot = document.documentElement;
          const beforeScheme = button.getAttribute('data-theme-scheme');
          const beforeColor = getComputedStyle(documentRoot).getPropertyValue('--layout-bg-color').trim();
          const started = performance.now();
          button.click();
          await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
          const milliseconds = performance.now() - started;
          const afterColor = getComputedStyle(documentRoot).getPropertyValue('--layout-bg-color').trim();
          if (!afterColor) throw new Error('Layout color token missing');
          const afterScheme = button.getAttribute('data-theme-scheme');
          if (!beforeScheme || !afterScheme || beforeScheme === afterScheme)
            throw new Error('Theme event did not update scheme');
          if (beforeScheme === 'light' && afterScheme === 'dark' && beforeColor === afterColor)
            throw new Error('Layout dark color did not update');
          return {
            beforeScheme,
            afterScheme,
            beforeColor,
            afterColor,
            milliseconds,
            finiteAnimations: document
              .getAnimations()
              .map(animation => animation.effect?.getTiming())
              .filter(timing => timing && timing.iterations !== Infinity)
              .map(timing => ({ duration: timing.duration, delay: timing.delay }))
          };
        })
      );
    }
    const presetSamples = [];
    await page.getByRole('button', { name: '主题配置', exact: true }).click();
    const drawer = page.getByRole('dialog');
    await drawer.waitFor({ state: 'visible' });
    await drawer.getByText('预设', { exact: true }).click();
    const cards = drawer.locator('[data-testid^="theme-preset-"]');
    const ids = await cards.evaluateAll(elements => elements.map(element => element.getAttribute('data-testid')));
    if (ids.length < 2) throw new Error('Preset fixtures are missing');
    for (const id of ids) {
      const sample = await drawer
        .getByTestId(id)
        .getByRole('button', { name: '应用', exact: true })
        .evaluate(async button => {
          const snapshot = () => {
            const element = document.documentElement,
              style = getComputedStyle(element);
            return {
              primary: style.getPropertyValue('--primary-color').trim(),
              layout: style.getPropertyValue('--layout-bg-color').trim(),
              scheme: element.className
            };
          };
          const before = snapshot(),
            started = performance.now();
          button.click();
          await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
          const milliseconds = performance.now() - started,
            after = snapshot();
          if (!after.primary || !after.layout) throw new Error('Preset did not produce visible theme tokens');
          return {
            before,
            after,
            milliseconds,
            finiteAnimations: document
              .getAnimations()
              .map(animation => animation.effect?.getTiming())
              .filter(timing => timing && timing.iterations !== Infinity)
              .map(timing => ({ duration: timing.duration, delay: timing.delay }))
          };
        });
      presetSamples.push({ id, ...sample });
    }
    if (new Set(presetSamples.map(sample => JSON.stringify(sample.after))).size < 2)
      throw new Error('Presets did not change the visible theme');
    await page.keyboard.press('Escape');
    await drawer.waitFor({ state: 'hidden' });
    // Revisit an actual async route under this deployment base, after recording landing chunks.
    await page.goto('http://127.0.0.1:' + port + base + 'ui-contract', { waitUntil: 'load' });
    await page.getByTestId('ui-contract').waitFor({ timeout: 15000 });
    await page.screenshot({
      path: '.workbuddy/verification/production-' + selected + '-' + iteration + '.png',
      fullPage: true
    });
    const versionNotice = page.getByText('系统版本更新通知', { exact: true });
    const checkVersion = async () => {
      const response = page.waitForResponse(candidate => candidate.url().includes('index.html?time='));
      await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
      await (await response).finished();
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    };
    await checkVersion();
    if (await versionNotice.count()) throw new Error('Unchanged build incorrectly announced an update');
    simulateUpdate = true;
    await checkVersion();
    await versionNotice.waitFor({ state: 'visible', timeout: 5000 });
    const versionCheck = { unchangedBuildQuiet: true, newBuildNotified: true };
    results.push({ iteration, interactiveMs, gzipBytes, chunks, themeSamples, presetSamples, versionCheck, errors });
    await context.close();
  }
  const gzipBytes = Math.max(...results.map(result => result.gzipBytes));
  const themeSamples = results.flatMap(result => result.themeSamples);
  const transitions = [...new Set(themeSamples.map(sample => sample.beforeScheme + '->' + sample.afterScheme))];
  const themeMedians = Object.fromEntries(
    transitions.map(transition => {
      const values = themeSamples
        .filter(sample => sample.beforeScheme + '->' + sample.afterScheme === transition)
        .map(sample => sample.milliseconds)
        .sort((a, b) => a - b);
      return [transition, values[Math.floor(values.length / 2)]];
    })
  );
  const presetSamples = results.flatMap(item => item.presetSamples);
  const presetMedians = Object.fromEntries(
    [...new Set(presetSamples.map(item => item.id))].map(id => {
      const values = presetSamples
        .filter(item => item.id === id)
        .map(item => item.milliseconds)
        .sort((a, b) => a - b);
      return [id, values[Math.floor(values.length / 2)]];
    })
  );
  const themePassed = [...Object.values(themeMedians), ...Object.values(presetMedians)].every(value => value <= 100);
  const report = {
    selected,
    base,
    measurement: 'Production landing JS actually requested before visible frame; not dev cold-start',
    gzipBytes,
    targetBytes: 300000,
    unit: 'bytes; KB=1000 bytes (conservative)',
    theme: {
      targetMilliseconds: 100,
      definition: 'Click event through visible layout token frame after two rAF; finite animations listed separately',
      medians: themeMedians,
      presetMedians,
      passed: themePassed
    },
    browser: browser.version(),
    node: process.version,
    platform: process.platform,
    arch: process.arch,
    passed: gzipBytes <= 300000 && results.every(result => !result.errors.length) && themePassed,
    results
  };
  await mkdir('.workbuddy/verification', { recursive: true });
  await writeFile(
    '.workbuddy/verification/performance-' + selected + (base === '/' ? '' : '-subpath') + '.json',
    JSON.stringify(report, null, 2)
  );
  console.log(
    JSON.stringify({
      selected,
      base,
      gzipBytes,
      kib: gzipBytes / 1024,
      passed: report.passed,
      themeMedians,
      presetMedians,
      interactiveMs: results.map(result => Math.round(result.interactiveMs)),
      errors: results.flatMap(result => result.errors)
    })
  );
  if (!report.passed) process.exitCode = 1;
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}
