import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

/** Genuine distributed widget. Separate origin/context prevents its global CSS
 * and localStorage from touching the host or the user's saved settings. */
export async function openUpstreamWidget(browser, { openEditor = true, showSetting = false } = {}) {
  const bundle = await readFile(require.resolve('@tdesign/theme-generator'));
  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    locale: 'zh-CN',
    acceptDownloads: true
  });
  const page = await context.newPage();
  // The distributed bundle contains a Node environment check. Match production
  // bundler behavior without rewriting the official code.
  await page.addInitScript(() => {
    globalThis.process = { env: { NODE_ENV: 'production' } };
  });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/*', route => {
    const url = route.request().url();
    if (url === 'http://theme-upstream.invalid/') {
      return route.fulfill({
        contentType: 'text/html',
        body: `<!doctype html><html lang="zh-CN"><body><td-theme-generator device="web"${showSetting ? ' show-setting="true"' : ''}></td-theme-generator><script type="module" src="/widget.js"></script></body></html>`
      });
    }
    if (url === 'http://theme-upstream.invalid/widget.js') {
      return route.fulfill({ contentType: 'text/javascript', body: bundle });
    }
    return route.abort();
  });
  await page.goto('http://theme-upstream.invalid/');
  await page.locator('td-theme-generator .dock').waitFor();
  if (openEditor) {
    await page.locator('.dock .generator-btn').nth(1).click();
    await page.locator('.color-content__main').filter({ visible: true }).waitFor();
  }
  return { page, context, errors };
}

export async function selectUpstreamPreset(page, preset) {
  await page.locator('.dock .generator-btn').first().click();
  await page
    .locator('.recommend-theme__flex > div')
    .nth(preset === 'tdesign-default' ? 0 : 1)
    .click();
  await page.waitForTimeout(400);
  // Some releases close the drawer on preset selection.
  if (!(await page.locator('.color-content__main').filter({ visible: true }).count())) {
    await page.locator('.dock .generator-btn').nth(1).click();
  }
}

export async function readUpstreamStyles(page) {
  return page.evaluate(() => {
    const styles = ['custom-theme', 'custom-theme-dark', 'custom-theme-extra'].map(id => {
      const node = document.getElementById(id);
      if (!node) throw new Error('Missing upstream stylesheet: ' + id);
      return node.textContent;
    });
    const parse = css => {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(css);
      return [...sheet.cssRules];
    };
    const read = (rules, prefix = '--td-') =>
      Object.fromEntries(
        rules
          .filter(rule => rule instanceof CSSStyleRule && rule.selectorText.startsWith(':root'))
          .flatMap(rule =>
            [...rule.style]
              .filter(key => key.startsWith(prefix))
              .map(key => [key, rule.style.getPropertyValue(key).trim()])
          )
      );
    const [light, dark, extra] = styles.map(parse);
    const common = read(extra);
    return {
      styles,
      tokens: { light: { ...read(light), ...common }, dark: { ...read(dark), ...common } },
      commonKeys: Object.keys(common),
      additionalRoot: Object.fromEntries(Object.entries(read(extra, '--')).filter(([key]) => !key.startsWith('--td-'))),
      extraRules: extra
        .filter(rule => !(rule instanceof CSSStyleRule && rule.selectorText.startsWith(':root')))
        .map(rule => rule.cssText)
    };
  });
}

export const settle = page => page.waitForTimeout(150);
export const read = (page, keys) =>
  page.evaluate(
    keys =>
      Object.fromEntries(
        keys.map(key => [
          key,
          getComputedStyle(document.documentElement)
            .getPropertyValue(key)
            .trim()
            .toLowerCase()
            .replace(/\s+/g, ' ')
            .replace(/,\s*/g, ',')
        ])
      ),
    keys
  );

// Use the official slider's actual rail, not the formatted number field;
// the 1.3.0 widget can clamp a programmatic text-field fill to 100.
export async function setOfficialSize(page, value, key) {
  const popup = page.locator('.panel__size-slider').filter({ visible: true });
  // The official popup animates after opening; a visible bounding box alone
  // can still move. Playwright hover waits for a stable, pointer-receiving
  // handle before starting the same actual mouse drag.
  const handle = popup.locator('.t-slider__button-wrapper');
  await handle.hover();
  const rail = await popup.locator('.t-slider__rail').boundingBox();
  assert.ok(rail && await handle.boundingBox());
  await page.mouse.down();
  try {
    await page.mouse.move(rail.x + (rail.width * value) / 100, rail.y + rail.height / 2, { steps: 6 });
  } finally {
    await page.mouse.up();
  }
  await settle(page);
  assert.equal((await read(page, [key]))[key], value + 'px', 'official slider reached the requested value');
}
