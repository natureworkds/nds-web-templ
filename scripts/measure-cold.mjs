import { spawn, spawnSync } from 'node:child_process';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createServer } from 'node:net';
import { chromium } from '@playwright/test';
const selected = process.argv[2] ?? 'naive';
if (!['naive', 'antd'].includes(selected)) throw new Error('Invalid UI');
const root = process.cwd(),
  port = 9547;
const check = createServer();
await new Promise((resolve, reject) => {
  check.once('error', reject);
  check.listen(port, '127.0.0.1', () => check.close(resolve));
});
const output = path.resolve('.workbuddy/verification');
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: process.env.NDS_TEST_CHANNEL ?? 'chrome', headless: true });
const results = [];
try {
  for (let iteration = 0; iteration < 3; iteration++) {
    for (const relative of ['.quasar', 'node_modules/.q-cache']) {
      const target = path.resolve(root, relative);
      if (!target.startsWith(root + path.sep)) throw new Error('Unsafe cache target');
      await rm(target, { recursive: true, force: true });
    }
    const started = performance.now();
    const child = spawn(process.execPath, [path.resolve('node_modules/@quasar/app-vite/bin/quasar.js'), 'dev'], {
      cwd: root,
      env: { ...process.env, UI_LIB: selected, NDS_DEV_PORT: String(port), BROWSER: 'none' },
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe']
    });
    let log = '';
    child.stdout.on('data', chunk => (log += chunk));
    child.stderr.on('data', chunk => (log += chunk));
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    try {
      const deadline = started + 45000;
      let ready = false;
      while (performance.now() < deadline) {
        if (child.exitCode !== null) throw new Error('Dev process exited: ' + child.exitCode);
        try {
          const response = await fetch('http://127.0.0.1:' + port + '/');
          if (response.ok) {
            ready = true;
            break;
          }
        } catch {}
        await new Promise(resolve => setTimeout(resolve, 100));
      }
      if (!ready) throw new Error('Server did not become ready');
      await page.goto('http://127.0.0.1:' + port + '/', { waitUntil: 'load' });
      await page.getByTestId('nds-home').waitFor({ timeout: 30000 });
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      results.push({ iteration, milliseconds: performance.now() - started, errors });
      console.log('Cold dev', selected, iteration, Math.round(results.at(-1).milliseconds), 'ms');
    } finally {
      await context.close();
      if (child.exitCode === null) {
        // This exact pid was created above; only its own process tree is stopped.
        if (process.platform === 'win32')
          spawnSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore' });
        else child.kill('SIGTERM');
      }
      await writeFile(path.join(output, 'cold-' + selected + '-' + iteration + '.log'), log);
      await new Promise(resolve => setTimeout(resolve, 300));
    }
  }
  const median = [...results].sort((a, b) => a.milliseconds - b.milliseconds)[1].milliseconds;
  const passed = median <= 15000 && results.every(result => !result.errors.length);
  await writeFile(
    path.join(output, 'cold-' + selected + '.json'),
    JSON.stringify(
      {
        selected,
        port,
        definition:
          'Installed dependencies; .quasar and Vite .q-cache removed before each run; spawn to visible home frame',
        targetMilliseconds: 15000,
        median,
        passed,
        results
      },
      null,
      2
    )
  );
  console.log(JSON.stringify({ selected, median, passed }));
  if (!passed) process.exitCode = 1;
} finally {
  await browser.close();
}
