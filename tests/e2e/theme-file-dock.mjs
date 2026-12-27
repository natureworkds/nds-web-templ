import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const layouts = ['side', 'top', 'mix', 'dual-column', 'mix-vertical', 'mix-horizontal'];
const presets = ['tdesign-default', 'tencent-cloud'];
const names = {
  'studio-export-official-css': 'theme.css',
  'studio-export-css': 'admin.theme.css',
  'studio-export-json': 'theme-profile.json'
};

/** Actual UI entry point, used by full studio regression and stage acceptance. */
export async function openThemeFiles(page) {
  const panel = page.getByTestId('theme-file-panel');
  if (!(await panel.isVisible())) await page.getByTestId('theme-file-open').click();
  await panel.waitFor();
  return panel;
}
export async function exportFromThemeFiles(page, id) {
  const panel = await openThemeFiles(page);
  const event = page.waitForEvent('download');
  await panel.getByTestId(id).click();
  const file = await event;
  assert.equal(file.suggestedFilename(), names[id]);
  return file;
}
export async function closeThemeFiles(page) {
  const panel = page.getByTestId('theme-file-panel');
  if (await panel.isVisible()) {
    await page.getByTestId('theme-file-open').click();
    await panel.waitFor({ state: 'detached' });
  }
}

async function assertExportedBrand(page, css, expected) {
  const evidence = await page.evaluate(css => {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(css);
    const root = [...sheet.cssRules].find(
      rule => rule instanceof CSSStyleRule && rule.style.getPropertyValue('--td-brand-color')
    );
    const alias = root?.style.getPropertyValue('--td-brand-color').trim();
    const ref = /^var\((--td-brand-color-\d+)\)$/.exec(alias ?? '');
    return {
      actual: getComputedStyle(document.documentElement).getPropertyValue('--td-brand-color').trim().toLowerCase(),
      exported: (ref ? root.style.getPropertyValue(ref[1]) : alias)?.trim().toLowerCase()
    };
  }, css);
  assert.deepEqual(evidence, { actual: expected.toLowerCase(), exported: expected.toLowerCase() });
}

export async function verifyThemeFileDock(browser, url, { stage2 = false } = {}) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  const dock = page.locator('.theme-dock');
  const panel = page.getByTestId('theme-file-panel');
  const editor = page.getByTestId('theme-studio');
  const dirty = () => page.evaluate(() => window.__NDS_LAYOUT_STORE__.adminTheme.dirty);
  const profile = () =>
    page.evaluate(() => JSON.parse(JSON.stringify(window.__NDS_LAYOUT_STORE__.adminTheme.effective)));
  const state = () =>
    page.evaluate(() => {
      const s = window.__NDS_LAYOUT_STORE__.adminTheme;
      return {
        effective: JSON.parse(JSON.stringify(s.effective)),
        saved: JSON.parse(JSON.stringify(s.savedProfile)),
        dirty: s.dirty,
        history: s.history.length
      };
    });
  const records = [];
  const assertRegion = async label => {
    const proof = await page.evaluate(async () => {
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      const dock = document.querySelector('.theme-dock'),
        panel = document.querySelector('[data-testid=theme-file-panel]');
      const editor = document.querySelector('[data-testid=theme-studio]');
      const rect = el => {
        const r = el.getBoundingClientRect();
        return { x: r.x, y: r.y, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
      };
      const b = rect(dock),
        p = rect(panel),
        e = editor ? rect(editor) : null;
      const actions = [...panel.querySelectorAll('.theme-file-card')].map(el => {
        const r = rect(el),
          label = el.querySelector('strong'),
          small = el.querySelector('small');
        const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
        return {
          ...r,
          hit: el.contains(hit),
          font: getComputedStyle(label).fontSize,
          secondary: getComputedStyle(small).fontSize,
          label: label.textContent
        };
      });
      return {
        dock: b,
        panel: p,
        editor: e,
        actions,
        width: innerWidth,
        height: innerHeight,
        footerButtons: editor ? [...editor.querySelectorAll('footer button')].map(b => b.textContent.trim()) : []
      };
    });
    assert.ok(
      proof.dock.x >= -1 &&
        proof.dock.y >= -1 &&
        proof.dock.right <= proof.width + 1 &&
        proof.dock.bottom <= proof.height + 1,
      label + JSON.stringify(proof)
    );
    assert.ok(
      proof.panel.x >= proof.dock.x && proof.panel.right <= proof.dock.right + 1 && proof.actions.length === 4,
      label
    );
    if (proof.editor) {
      assert.ok(proof.dock.right <= proof.editor.x + 1, label + ' dock must not be behind editor');
      if (!stage2)
        assert.deepEqual(
          proof.footerButtons.sort(),
          ['保存', '撤销'].sort(),
          label + ' only editing transaction actions'
        );
    }
    for (const item of proof.actions) {
      assert.ok(item.hit && item.width > 100 && item.height >= 46, label + ' ' + JSON.stringify(item));
      assert.equal(item.font, '14px');
      assert.equal(item.secondary, '12px');
    }
    records.push({ label, proof });
  };
  async function seed(presetId, mode, layout, overrides = {}) {
    await page.evaluate(
      async ({ presetId, mode, layout, overrides }) => {
        const s = window.__NDS_LAYOUT_STORE__;
        s.adminTheme.cancel();
        s.adminTheme.change({
          presetId,
          brandInput: presetId === 'tdesign-default' ? '#0052D9' : '#006EFF',
          overrides
        });
        await s.saveAdminTheme();
        s.applyStyleConfig({ mode, layout, showHeader: true, splitMenu: true }, { immediate: true, persist: false });
      },
      { presetId, mode, layout, overrides }
    );
    await page.waitForFunction(
      ({ presetId, mode, layout }) => {
        const el = document.querySelector('[data-shell="admin"]');
        return (
          el?.dataset.adminPreset === presetId &&
          el?.dataset.layoutMode === layout &&
          document.querySelector('.theme-dock')?.dataset.mode === mode
        );
      },
      { presetId, mode, layout }
    );
  }
  async function importFile(text, name = 'theme.json') {
    const menu = await openThemeFiles(page);
    const chooserEvent = page.waitForEvent('filechooser');
    await menu.getByTestId('studio-import-trigger').click();
    const chooser = await chooserEvent;
    await chooser.setFiles({ name, mimeType: 'application/json', buffer: Buffer.from(text) });
  }
  async function openEditor() {
    if (!(await editor.isVisible())) await page.getByTestId('theme-studio-open').click();
    await editor.waitFor();
    if (!stage2) {
      assert.equal(await page.getByTestId('studio-import').count(), 1, 'one file input owned by dock');
      assert.equal(await page.getByRole('button', { name: '恢复默认主题', exact: true }).count(), 1, 'one reset owner');
      assert.equal(
        await editor
          .locator('[data-testid^=studio-export], [data-testid=studio-import-trigger], [data-testid=studio-reset]')
          .count(),
        0
      );
    }
  }
  async function cancelEditor() {
    await closeThemeFiles(page);
    if (await editor.isVisible()) {
      await page.getByTestId('studio-cancel').click();
      await editor.waitFor({ state: 'detached' });
    }
  }
  try {
    await mkdir('test-results', { recursive: true });
    await page.goto(url, { waitUntil: 'networkidle' });
    await page.getByTestId('dashboard-base-page').waitFor();
    // 6 layouts × 2 presets × 2 modes, real UI opening the dock both closed and editing.
    for (const layout of layouts)
      for (const preset of presets)
        for (const mode of ['light', 'dark']) {
          await seed(preset, mode, layout);
          await openThemeFiles(page);
          assert.equal(await page.getByTestId('theme-file-source').innerText(), '已保存主题');
          await assertRegion(layout + '/' + preset + '/' + mode + '/closed');
          await closeThemeFiles(page);
          await openEditor();
          await openThemeFiles(page);
          assert.equal(await page.getByTestId('theme-file-source').innerText(), '当前预览');
          await assertRegion(layout + '/' + preset + '/' + mode + '/editing');
          if (layout === 'dual-column')
            await page.screenshot({ path: 'test-results/theme-files-' + preset + '-' + mode + '.png' });
          await cancelEditor();
        }
    // Custom theme extremes and narrow editor; file management stays readable and outside the editor.
    await page.setViewportSize({ width: 1024, height: 768 });
    for (const preset of presets)
      for (const mode of ['light', 'dark']) {
        await seed(preset, mode, 'dual-column', {
          '--td-font-size-body-small': '1px',
          '--td-font-size-body-medium': '1px',
          '--td-font-size-body-large': '1px',
          '--td-size-10': '4px',
          '--td-radius-medium': '0px'
        });
        await openEditor();
        await openThemeFiles(page);
        await assertRegion('narrow-extreme/' + preset + '/' + mode);
        await cancelEditor();
      }
    await seed('tdesign-default', 'light', 'side');
    const baseline = await state(),
      saved = await profile();
    // Saved-profile exports: real downloaded files, not just buttons.
    for (const id of Object.keys(names)) {
      const file = await exportFromThemeFiles(page, id),
        content = await readFile(await file.path(), 'utf8');
      if (id === 'studio-export-json') assert.deepEqual(JSON.parse(content), saved);
      if (id === 'studio-export-official-css') {
        await assertExportedBrand(page, content, saved.brandInput);
        assert.doesNotMatch(content, /data-active-shell/);
      }
      if (id === 'studio-export-css') {
        assert.match(content, /data-active-shell='admin'/);
        await assertExportedBrand(page, content, (await profile()).brandInput);
      }
    }
    assert.deepEqual(await state(), baseline);
    // Invalid/oversized input cannot change saved or draft profile.
    await importFile('{"schemaVersion":2,"extraCss":"body{}"}', 'bad.json');
    await panel.getByRole('status').filter({ hasText: '配置不合法' }).waitFor();
    assert.deepEqual(await state(), baseline);
    await importFile('x'.repeat(65537), 'oversize.json');
    await panel.getByRole('status').filter({ hasText: '配置不合法' }).waitFor();
    assert.deepEqual(await state(), baseline);
    const a = { ...saved, brandInput: '#0894FA' },
      b = { ...saved, brandInput: '#33AA44' };
    await importFile(JSON.stringify(a));
    await editor.waitFor();
    await panel.waitFor({ state: 'detached' });
    assert.equal((await profile()).brandInput, a.brandInput);
    assert.equal(await dirty(), true);
    if (!stage2) {
      assert.equal(await page.getByTestId('studio-dirty-status').getAttribute('data-dirty'), 'true');
      assert.match(await page.getByTestId('studio-dirty-status').innerText(), /未保存/);
    }
    const draft = await state();
    for (const id of Object.keys(names)) {
      const file = await exportFromThemeFiles(page, id),
        content = await readFile(await file.path(), 'utf8');
      assert.equal(await page.getByTestId('theme-file-source').innerText(), '当前预览');
      if (id === 'studio-export-json') assert.deepEqual(JSON.parse(content), a);
      if (id === 'studio-export-official-css') {
        await assertExportedBrand(page, content, a.brandInput);
        assert.doesNotMatch(content, /data-active-shell/);
      }
      if (id === 'studio-export-css') {
        assert.match(content, /data-active-shell='admin'/);
        await assertExportedBrand(page, content, (await profile()).brandInput);
      }
    }
    assert.deepEqual(await state(), draft);
    // Replacement is explicit, and one undo restores the previous preview.
    await importFile(JSON.stringify(b));
    await panel.getByTestId('theme-import-confirm').waitFor();
    assert.deepEqual(await state(), draft);
    await panel.getByTestId('theme-import-cancel').click();
    assert.deepEqual(await state(), draft);
    await importFile(JSON.stringify(b));
    await panel.getByTestId('theme-import-replace').click();
    await panel.waitFor({ state: 'detached' });
    assert.equal(await editor.isVisible(), true);
    assert.equal((await profile()).brandInput, b.brandInput);
    assert.equal((await state()).history, draft.history + 1);
    await page.getByTestId('studio-undo').click();
    assert.deepEqual(await state(), draft);
    await importFile(JSON.stringify(b));
    await panel.getByTestId('theme-import-confirm').waitFor();
    await page.evaluate(() => window.__NDS_AUTH_STORE__.setSession('file-isolation', []));
    await panel.waitFor({ state: 'detached' });
    await editor.waitFor({ state: 'detached' });
    await page.evaluate(() => window.__NDS_AUTH_STORE__.setSession('operator-alice', ['map:read', 'map:admin']));
    assert.deepEqual(await profile(), saved);
    // Delayed actual file-read result cannot cross a user change even if the same
    // account returns before the read completes. The pure gate uses the same check.
    await page.evaluate(() => {
      window.__themeFileNativeText = File.prototype.text;
      File.prototype.text = function () {
        return new Promise(resolve => {
          window.__themeFileRelease = () => window.__themeFileNativeText.call(this).then(resolve);
        });
      };
    });
    await importFile(JSON.stringify(a));
    await panel.getByTestId('studio-import-trigger').filter({ hasText: '正在读取 JSON' }).waitFor();
    await page.evaluate(() => {
      window.__NDS_AUTH_STORE__.setSession('file-late', []);
      window.__NDS_AUTH_STORE__.setSession('operator-alice', ['map:read', 'map:admin']);
      window.__themeFileRelease();
      File.prototype.text = window.__themeFileNativeText;
      delete window.__themeFileNativeText;
      delete window.__themeFileRelease;
    });
    await panel.waitFor({ state: 'detached' });
    await page.waitForTimeout(150);
    assert.equal(await editor.isVisible(), false);
    assert.deepEqual(await profile(), saved);
    // Import from saved state, save then refresh. No persist until save.
    await importFile(JSON.stringify(a));
    await editor.waitFor();
    assert.equal((await state()).saved.brandInput, saved.brandInput);
    await page.getByTestId('studio-save').click();
    await editor.waitFor({ state: 'detached' });
    await page.reload({ waitUntil: 'networkidle' });
    assert.equal((await profile()).brandInput, a.brandInput);
    await openThemeFiles(page);
    await panel.getByTestId('studio-export-json').focus();
    await page.keyboard.press('Escape');
    await panel.waitFor({ state: 'detached' });
    assert.equal(await page.getByTestId('theme-file-open').evaluate(el => document.activeElement === el), true);
    await openThemeFiles(page);
    await page.getByTestId('studio-preset-open').click();
    await panel.waitFor({ state: 'detached' });
    await page.locator('.dock-preset-panel').waitFor();
    await page.getByTestId('theme-file-open').click();
    await page.locator('.dock-preset-panel').waitFor({ state: 'detached' });
    await assertRegion('exclusive-panels');
    await closeThemeFiles(page);
    await openEditor();
    const grip = await page.getByRole('button', { name: '拖动工具条' }).boundingBox();
    await page.mouse.move(grip.x + grip.width / 2, grip.y + grip.height / 2);
    await page.mouse.down();
    await page.mouse.move(1023, 1, { steps: 10 });
    await page.mouse.up();
    await openThemeFiles(page);
    await assertRegion('drag-right-with-editor');
    await closeThemeFiles(page);
    await cancelEditor();
    assert.deepEqual(errors, []);
    console.log(
      'Theme file dock passed:',
      records.length,
      'geometry cases; saved/draft export, invalid/oversize, confirmation, undo, account isolation, save/reload, keyboard, drag'
    );
  } finally {
    await writeFile('test-results/theme-file-dock-proof.json', JSON.stringify({ records, errors }, null, 2));
    await page.close();
  }
}
