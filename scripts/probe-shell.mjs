import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
const output = process.env.NDS_EVIDENCE_DIR ?? '.workbuddy/browser';
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const errors = [];
const requests = [];
page.on('pageerror', error => errors.push(error.message));
page.on('console', message => {
  if (message.type() === 'error') errors.push(message.text());
});
page.on('requestfailed', request => errors.push(request.url() + ': ' + request.failure()?.errorText));
page.on('request', request => requests.push(request.url()));
try {
  await page.goto('http://127.0.0.1:9527/', { waitUntil: 'networkidle', timeout: 90000 });
  await page
    .getByTestId('nds-home')
    .getByRole('heading', { name: 'NDS Web Template', exact: true })
    .waitFor({ timeout: 30000 });
  console.log((await page.locator('body').innerText()).slice(0, 6000));
  console.log('ERRORS', JSON.stringify(errors));
  await page.screenshot({ path: output + '/shell-initial.png', fullPage: true });
  await writeFile(output + '/shell-initial.json', JSON.stringify({ errors, requests, url: page.url() }, null, 2));
  if (errors.length) process.exitCode = 1;
} finally {
  console.log('FINAL ERRORS', JSON.stringify(errors));
  await page.screenshot({ path: output + '/shell-final.png', fullPage: true });
  await writeFile(output + '/shell-final.json', JSON.stringify({ errors, requests, url: page.url() }, null, 2));
  await browser.close();
}
