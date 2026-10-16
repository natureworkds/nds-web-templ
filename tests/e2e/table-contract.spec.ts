import { appPath } from './app-path';
import { test, expect } from '@playwright/test';
test('表格的横线、竖线和底边属性在双库都有实际效果', async ({ page }) => {
  await page.goto(appPath('/ui-contract'));
  const first = page.getByRole('cell', { name: 'NDS', exact: true });
  const last = page.getByRole('cell', { name: 'Quasar', exact: true });
  await page.getByRole('button', { name: '表格网格', exact: true }).click();
  await expect(first).toHaveCSS('border-right-width', '1px');
  await expect(first).toHaveCSS('border-bottom-width', '1px');
  await expect(last).toHaveCSS('border-bottom-width', '0px');
  await page.getByRole('button', { name: '表格无分隔线', exact: true }).click();
  await expect(first).toHaveCSS('border-right-width', '0px');
  await expect(first).toHaveCSS('border-bottom-width', '0px');
  await expect(last).toHaveCSS('border-bottom-width', '0px');
  await page.getByRole('button', { name: '表格底边线', exact: true }).click();
  await expect(first).toHaveCSS('border-bottom-width', '0px');
  await expect(last).toHaveCSS('border-bottom-width', '1px');
});
