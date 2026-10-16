import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { createWriteStream } from 'node:fs';
import { mkdir, writeFile, rm, realpath } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from '@playwright/test';
const host = path.resolve(process.argv[2]),
  selected = process.argv[3],
  base = process.argv[4] ?? '/';
if (!['naive', 'antd'].includes(selected) || !base.startsWith('/') || !base.endsWith('/'))
  throw new Error('Invalid generated test options');
const url = 'http://127.0.0.1:9540' + base;
await mkdir(path.join(host, '.workbuddy/verification'), { recursive: true });
const samples = [];
const browser = await chromium.launch({ channel: process.env.NDS_TEST_CHANNEL ?? 'chrome', headless: true });
function stop(child) {
  if (child.exitCode !== null) return;
  if (process.platform === 'win32')
    spawnSync('taskkill', ['/pid', String(child.pid), '/t', '/f'], { windowsHide: true });
  else
    try {
      process.kill(-child.pid, 'SIGTERM');
    } catch (error) {
      if (error.code !== 'ESRCH') throw error;
    }
}
try {
  try {
    await fetch(url);
    throw new Error('Port 9540 already in use');
  } catch (error) {
    if (error.message === 'Port 9540 already in use') throw error;
  }
  for (let iteration = 0; iteration < 3; iteration++) {
    for (const relative of ['.quasar', 'node_modules/.q-cache']) {
      const cache = path.resolve(host, relative);
      const canonical = await realpath(cache).catch(error => {
        if (error.code !== 'ENOENT') throw error;
        return cache;
      });
      if (!canonical.startsWith((await realpath(host)) + path.sep)) throw new Error('Cache escaped owned host');
      await rm(cache, { recursive: true, force: true });
    }
    const started = performance.now();
    const log = createWriteStream(path.join(host, '.workbuddy/verification', 'dev-' + iteration + '.log'));
    const child = spawn(process.execPath, [path.join(host, 'node_modules/@quasar/app-vite/bin/quasar.js'), 'dev'], {
      cwd: host,
      env: { ...process.env, NDS_DEV_PORT: '9540' },
      shell: false,
      windowsHide: true,
      detached: process.platform !== 'win32',
      stdio: ['ignore', 'pipe', 'pipe']
    });
    child.stdout.pipe(log);
    child.stderr.pipe(log);
    try {
      const deadline = Date.now() + 60000;
      for (;;) {
        if (child.exitCode !== null) throw new Error('Dev exited before readiness');
        try {
          if ((await fetch(url)).ok) break;
        } catch {}
        if (Date.now() > deadline) throw new Error('Dev readiness timeout');
        await new Promise(resolve => setTimeout(resolve, 200));
      }
      const context = await browser.newContext(),
        page = await context.newPage(),
        errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(url);
      await page.getByTestId('nds-home').waitFor({ timeout: 30000 });
      samples.push(performance.now() - started);
      assert.deepEqual(errors, []);
      if (iteration === 0 && !process.argv.includes('--cold-only')) {
        const result = spawnSync(
          process.execPath,
          [path.join(host, 'scripts/test-ui.mjs'), selected, 'test', '--url=' + url],
          {
            cwd: host,
            stdio: 'inherit',
            env: { ...process.env, NDS_TEST_URL: url },
            shell: false,
            windowsHide: true
          }
        );
        if (result.error || result.status !== 0) throw new Error('Generated ' + selected + ' contract tests failed');
      }
      await context.close();
    } finally {
      const exited = new Promise(resolve => child.once('exit', resolve));
      stop(child);
      await Promise.race([exited, new Promise(resolve => setTimeout(resolve, 3000))]);
      log.end();
    }
  }
  const median = [...samples].sort((a, b) => a - b)[1];
  const result = {
    selected,
    base,
    node: process.version,
    platform: process.platform,
    browser: browser.version(),
    definition:
      'Process start to visible home in a fresh browser context; Quasar and .q-cache cleared before each of three runs',
    samples,
    median,
    targetMilliseconds: 15000,
    passed: median <= 15000,
    contractSuite: !process.argv.includes('--cold-only')
  };
  await writeFile(path.join(host, '.workbuddy/verification/dev-startup.json'), JSON.stringify(result, null, 2));
  console.log(JSON.stringify(result));
  assert(result.passed, 'Dev cold median exceeded 15 seconds');
} finally {
  await browser.close();
}
