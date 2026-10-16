import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
const url = process.argv[2] ?? 'http://127.0.0.1:9529/';
const browser = await chromium.launch({ channel: process.env.NDS_TEST_CHANNEL ?? 'chrome', headless: true });
const page = await browser.newPage();
const errors = [];
page.on('pageerror', error => errors.push(error.message));
page.on('console', message => {
  if (message.type() === 'error' || /Failed to resolve component/u.test(message.text())) errors.push(message.text());
});
try {
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.getByRole('heading', { name: 'NDS Request AE', exact: true }).waitFor();
  const runtime = await page.getByTestId('runtime-version').textContent();
  const boot = await page.getByTestId('boot-version').textContent();
  if (runtime !== '2.0.0' || boot !== '2.0.0') throw new Error('Runtime/CLI boot mismatch: ' + runtime + '/' + boot);
  await mkdir('.workbuddy/verification', { recursive: true });
  await page.screenshot({ path: '.workbuddy/verification/ae-independent.png', fullPage: true });
  await writeFile(
    '.workbuddy/verification/ae-independent-browser.json',
    JSON.stringify({ url, runtime, boot, errors }, null, 2)
  );
  console.log(JSON.stringify({ runtime, boot, errors, passed: errors.length === 0 }));
  if (errors.length) process.exitCode = 1;
} finally {
  await browser.close();
}
