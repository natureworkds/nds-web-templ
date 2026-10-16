import { appPath } from './app-path';
import { test, expect } from '@playwright/test';
test('iframe 同源/外源 HTTP 与无效地址', async ({ page }) => {
  for (const target of ['http://127.0.0.1:9527/fixture-frame', 'https://example.org/fixture-frame']) {
    await page.route(target, route => route.fulfill({ contentType: 'text/html', body: '<h1>NDS iframe fixture</h1>' }));
    await page.goto(appPath('/iframe-page/' + encodeURIComponent(target)));
    await expect(page.frameLocator('#iframePage').getByRole('heading', { name: 'NDS iframe fixture' })).toBeVisible();
  }
  await page.goto(appPath('/iframe-page/' + encodeURIComponent('javascript:alert(1)')));
  await expect(page.getByRole('alert')).toContainText('Invalid iframe URL');
  await expect(page.locator('iframe')).toHaveCount(0);
});
