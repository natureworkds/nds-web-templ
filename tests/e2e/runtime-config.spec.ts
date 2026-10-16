import { appPath } from './app-path';
import { test, expect } from '@playwright/test';
for (const scenario of ['missing', 'invalid', 'network'] as const) {
  test('配置错误阻断页面和请求初始化：' + scenario, async ({ page }) => {
    const apiRequests: string[] = [];
    page.on('request', request => {
      if (/\/api\//.test(request.url())) apiRequests.push(request.url());
    });
    await page.route('**/config.js', route =>
      scenario === 'network'
        ? route.abort()
        : route.fulfill({
            contentType: 'text/javascript',
            body:
              scenario === 'missing'
                ? '// missing config'
                : 'window.__NDS_CFG__={origins:[{tag:"api",baseURL:"javascript:alert(1)"}]}'
          })
    );
    await page.goto(appPath('/'));
    await expect(page.getByTestId('configuration-error')).toBeVisible();
    await expect(page.getByTestId('nds-home')).toHaveCount(0);
    expect(apiRequests).toEqual([]);
  });
}
test('配置延迟加载完成前不挂载页面，完成后仍不自动发送业务/认证请求', async ({ page }) => {
  let release!: () => void;
  const ready = new Promise<void>(resolve => {
    release = resolve;
  });
  let intercepted!: () => void;
  const requested = new Promise<void>(resolve => {
    intercepted = resolve;
  });
  const requests: string[] = [];
  page.on('request', request => {
    if (/\/api\//.test(request.url())) requests.push(request.url());
  });
  await page.route('**/config.js', async route => {
    intercepted();
    await ready;
    await route.continue();
  });
  const navigation = page.goto(appPath('/'));
  await requested;
  await expect(page.getByTestId('nds-home')).toHaveCount(0);
  release();
  await navigation;
  await expect(page.getByTestId('nds-home')).toBeVisible();
  expect(requests).toEqual([]);
});
