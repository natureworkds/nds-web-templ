import { appPath } from './app-path';
import { test, expect } from '@playwright/test';

test('无认证首屏、静态路由、输入、真实确认和主题抽屉', async ({ page }) => {
  const errors: string[] = [];
  const requests: string[] = [];
  page.on('console', message => {
    if (message.type() === 'error') {
      errors.push(message.text());
      console.log('UI ERROR', message.text().split('\n')[0]);
    }
  });
  page.on('console', message => {
    if (
      message.type() === 'warning' &&
      /Failed to resolve component|Invalid prop|Unhandled error/u.test(message.text())
    )
      errors.push(message.text());
  });
  page.on('pageerror', error => {
    errors.push(error.message);
    console.log('UI PAGE ERROR', error.message);
  });
  page.on('request', request => requests.push(request.url()));
  await page.goto(appPath('/'));
  await expect(page.getByTestId('nds-home')).toBeVisible();
  await page.goto(appPath('/ui-contract'));
  await expect(page.getByTestId('ui-contract')).toBeVisible();
  await expect(page.getByTestId('ui-library')).toHaveText(process.env.UI_LIB ?? 'naive');
  await page.getByRole('button', { name: '聚焦输入', exact: true }).click();
  await expect(page.getByPlaceholder('契约输入', { exact: true })).toBeFocused();
  await page.getByPlaceholder('契约输入', { exact: true }).press('Escape');
  await expect(page.getByPlaceholder('契约输入', { exact: true })).not.toBeFocused();
  await page.getByRole('button', { name: '切换水印', exact: true }).click();
  await expect(page.locator('[data-nds-watermark]')).toHaveCSS('pointer-events', 'none');
  await page.getByRole('button', { name: '切换水印', exact: true }).click();
  await expect(page.locator('[data-nds-watermark]')).toHaveCount(0);
  await page.getByPlaceholder('契约输入', { exact: true }).fill('共同契约');
  await page.getByTestId('contract-switch').click();
  await expect(page.getByTestId('contract-state')).toContainText('共同契约|true');
  await page.getByRole('checkbox', { name: '选择状态', exact: true }).check();
  await page.getByTestId('contract-number').locator('input').fill('2');
  await page.getByTestId('contract-number').locator('input').press('Tab');
  await page.getByTestId('contract-select').click();
  await page.getByText('选项 B', { exact: true }).click();
  await expect(page.getByTestId('contract-state')).toHaveText('共同契约|true|2|b|true');
  await page.getByRole('button', { name: '打开确认框', exact: true }).click();
  await page.getByRole('button', { name: '取消', exact: true }).click();
  await expect(page.getByTestId('contract-confirm')).toHaveText('已取消');
  await page.getByRole('button', { name: '打开确认框', exact: true }).click();
  await page.getByRole('button', { name: '确认', exact: true }).click();
  await expect(page.getByTestId('contract-confirm')).toHaveText('已确认');
  await page.getByRole('button', { name: '行内确认', exact: true }).click();
  await page.getByRole('button', { name: '确认', exact: true }).click();
  await expect(page.getByTestId('contract-confirm')).toHaveText('行内已确认');
  await page.getByRole('button', { name: '发送反馈', exact: true }).click();
  await expect(page.getByText('消息已送达', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: '主题模式', exact: true }).click();
  await page.getByRole('button', { name: '主题模式', exact: true }).click();
  await expect(page.locator('html')).toHaveClass(/dark/u);
  await page.getByRole('button', { name: '主题配置', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('dialog').getByText('布局', { exact: true }).click();
  await expect(page.getByText('布局模式', { exact: true })).toBeVisible();
  for (const name of [
    '左侧菜单混合模式',
    '左侧混合-顶部优先',
    '顶部菜单模式',
    '顶部混合-侧边优先',
    '顶部混合-顶部优先',
    '左侧菜单模式'
  ]) {
    const option = page.getByRole('button', { name, exact: true });
    await option.click();
    await expect(option).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByTestId('ui-contract')).toBeVisible();
  }
  await page.getByRole('dialog').getByText('预设', { exact: true }).click();
  const apply = page.getByRole('dialog').getByRole('button', { name: '应用', exact: true });
  expect(await apply.count()).toBeGreaterThanOrEqual(2);
  for (let index = 0; index < (await apply.count()); index++) {
    await apply.nth(index).click();
    await expect(page.getByTestId('ui-contract')).toBeVisible();
  }
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
  await page.getByRole('button', { name: '主题配置', exact: true }).click();
  await expect(page.getByRole('dialog').getByRole('button', { name: '应用', exact: true }).first()).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
  await page.getByRole('menuitem', { name: '首页', exact: true }).click();
  await expect(page.getByTestId('nds-home')).toBeVisible();
  await page.getByRole('menuitem', { name: 'UI 契约示例', exact: true }).click();
  await expect(page.getByTestId('contract-state')).toHaveText('共同契约|true|2|b|true');
  await page.getByTestId('refresh-page').click();
  await expect(page.getByTestId('contract-state')).toHaveText('|false|1|a|false');
  await page.getByRole('button', { name: '搜索', exact: true }).click();
  const search = page.getByRole('dialog');
  await expect(search).toBeVisible();
  await search.getByRole('textbox').fill('首页');
  await expect(search.getByText('首页', { exact: true })).toBeVisible();
  await search.getByRole('textbox').press('Enter');
  await expect(page.getByTestId('nds-home')).toBeVisible();
  await expect(search).toBeHidden();
  await page.getByRole('menuitem', { name: 'UI 契约示例', exact: true }).click();
  await page.getByTestId('language-switch').hover();
  await page.getByText('English', { exact: true }).click();
  await expect(page.getByRole('menuitem', { name: 'Home', exact: true })).toBeVisible();
  await page
    .locator('[data-tab-id]')
    .filter({ hasText: 'UI contracts' })
    .getByRole('button', { name: '关闭标签' })
    .click();
  await expect(page.getByTestId('nds-home')).toBeVisible();
  await page.screenshot({ path: 'test-results/contract-' + (process.env.UI_LIB ?? 'naive') + '.png', fullPage: true });
  expect(requests.filter(url => /\/(auth|login|resource\/sse|resource\/websocket)(\/|\?|$)/u.test(url))).toEqual([]);
  expect(errors).toEqual([]);
});

test('异常页使用空布局并能返回首页', async ({ page }) => {
  for (const route of ['/403', '/404', '/500', '/missing-page']) {
    await page.goto(appPath(route));
    await expect(page.locator('img')).toBeVisible();
    await expect(page.getByRole('menu')).toHaveCount(0);
    await page.getByRole('button').click();
    await expect(page.getByTestId('nds-home')).toBeVisible();
  }
});
