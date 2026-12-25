import assert from 'node:assert/strict';
const layouts = ['side', 'top', 'mix', 'dual-column', 'mix-vertical', 'mix-horizontal'];
const topLayouts = new Set(['top', 'mix', 'mix-vertical', 'mix-horizontal']);
const groupIcons = { dashboard: 'dashboard', workspace: 'app', plugins: 'extension' };
const presets = [
  ['tdesign-default', '#0052D9'],
  ['tencent-cloud', '#006EFF']
];

function contrast(foreground, background) {
  const [r, g, b, a = 1] = foreground.match(/[\d.]+/g).map(Number);
  const bg = background.match(/[\d.]+/g).map(Number);
  const composite = [r, g, b].map((c, i) => c * a + bg[i] * (1 - a));
  const lum = channels =>
    channels
      .slice(0, 3)
      .map(v => v / 255)
      .map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
      .reduce((value, c, i) => value + c * [0.2126, 0.7152, 0.0722][i], 0);
  const l1 = lum(composite),
    l2 = lum(bg);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

async function geometry(page) {
  return page.evaluate(async () => {
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const sider = document.querySelector('[data-testid="admin-sider"]');
    const animations =
      sider
        ?.getAnimations({ subtree: true })
        .filter(animation => animation instanceof CSSTransition && animation.transitionProperty === 'width') ?? [];
    await Promise.allSettled(animations.map(animation => animation.finished));
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const marks = [...document.querySelectorAll('[data-testid="admin-brand-mark"]')];
    await Promise.all(marks.map(mark => mark.decode()));
    const rect = node => {
      const r = node.getBoundingClientRect();
      return { width: r.width, height: r.height };
    };
    const topNav = document.querySelector('[data-testid="admin-top-nav"]');
    const readMenuIcons = root =>
      [...(root?.querySelectorAll('svg[data-admin-menu-icon]') ?? [])].map(node => ({
        ...rect(node),
        key: node.dataset.adminMenuIcon,
        className: node.getAttribute('class'),
        visibility: getComputedStyle(node).visibility,
        opacity: getComputedStyle(node).opacity
      }));
    return {
      topNav: Boolean(topNav),
      topNavIcons: readMenuIcons(topNav),
      sideNavIcons: readMenuIcons(sider),
      marks: marks.map(mark => ({
        ...rect(mark),
        variant: mark.dataset.brandVariant,
        mode: mark.dataset.brandMode,
        naturalWidth: mark.naturalWidth,
        naturalHeight: mark.naturalHeight,
        fit: getComputedStyle(mark).objectFit,
        paintedWidth: Math.min(mark.width, (mark.height * mark.naturalWidth) / mark.naturalHeight),
        paintedHeight: Math.min(mark.height, (mark.width * mark.naturalHeight) / mark.naturalWidth)
      })),
      icons: [
        ...document.querySelectorAll(
          '[data-testid="admin-header-actions"] button svg, [data-testid="sider-collapse-btn"] svg, [data-testid="admin-tab-bar"] [aria-label="首页"], [data-testid="floating-settings-btn"] svg'
        )
      ]
        .filter(node => node instanceof SVGElement && node.getBoundingClientRect().width > 0)
        .map(node => ({ ...rect(node), name: node.getAttribute('class') })),
      dock: [...document.querySelectorAll('.theme-dock .dock-icon')]
        .map(node => {
          const styles = getComputedStyle(node);
          return {
            ...rect(node),
            color: styles.color,
            paintedColor: styles.backgroundColor,
            bg: getComputedStyle(node.closest('button')).backgroundColor,
            mask: styles.maskImage
          };
        })
        .filter(icon => icon.width > 0)
    };
  });
}

export async function verifyAdminBrandGeometry(page) {
  const original = await page.evaluate(() => window.__NDS_LAYOUT_STORE__.snapshotStyleConfig());
  const viewport = page.viewportSize();
  const records = [];
  const check = async (label, variants, mode, checkDock = true, expectedTop = false) => {
    const g = await geometry(page);
    assert.deepEqual(g.marks.map(mark => mark.variant).sort(), [...variants].sort(), label);
    for (const mark of g.marks) {
      assert.equal(mark.mode, mode, label + ' theme');
      assert.equal(mark.fit, 'contain', label + ' aspect ratio');
      if (mark.variant === 'wordmark') {
        assert.deepEqual([mark.naturalWidth, mark.naturalHeight], [188, 26], label);
        assert.ok(mark.paintedWidth >= 160 && mark.paintedHeight >= 21, label + ' ' + JSON.stringify(mark));
      } else {
        assert.deepEqual([mark.naturalWidth, mark.naturalHeight], [32, 32], label);
        assert.ok(mark.paintedWidth >= 23 && mark.paintedHeight >= 23, label);
      }
    }
    assert.ok(
      g.icons.length > 0 &&
        g.icons.every(i => i.width >= 15.9 && i.height >= 15.9 && i.width <= 20.1 && i.height <= 20.1),
      label + ' ' + JSON.stringify(g.icons)
    );
    const assertGroupIcons = icons => {
      for (const [key, icon] of Object.entries(groupIcons)) {
        const matches = icons.filter(item => item.key === key);
        assert.equal(matches.length, 1, label + ' missing or duplicated menu icon: ' + key);
        const match = matches[0];
        assert.ok(match.className?.split(' ').includes('t-icon-' + icon), label + ' wrong icon: ' + key);
        assert.ok(
          match.width >= 15.9 && match.height >= 15.9 && match.width <= 20.1 && match.height <= 20.1,
          label + ' invalid menu icon geometry: ' + JSON.stringify(match)
        );
        assert.equal(match.visibility, 'visible', label);
        assert.ok(Number(match.opacity) > 0, label);
      }
    };
    assert.equal(g.topNav, expectedTop, label + ' top navigation presence');
    if (expectedTop) assertGroupIcons(g.topNavIcons);
    if (!expectedTop && label.includes('/side/')) assertGroupIcons(g.sideNavIcons);
    if (checkDock) {
      assert.equal(g.dock.length, 5, label);
      for (const icon of g.dock) {
        assert.deepEqual([icon.width, icon.height], [24, 24], label);
        assert.notEqual(icon.mask, 'none');
        assert.equal(icon.paintedColor, icon.color);
        assert.ok(contrast(icon.paintedColor, icon.bg) >= 3, label);
      }
    }
    records.push({
      label,
      marks: g.marks,
      smallestActionIcon: Math.min(...g.icons.map(i => i.width)),
      topNavIcons: g.topNavIcons,
      dockContrast: checkDock ? Math.min(...g.dock.map(i => contrast(i.paintedColor, i.bg))) : null
    });
  };
  const set = async (presetId, brandInput, layout, mode, kind, compact = false, sideMode = 'light') => {
    await page.evaluate(
      ({ presetId, brandInput, layout, mode, kind, compact, sideMode }) => {
        const store = window.__NDS_LAYOUT_STORE__;
        store.adminTheme.cancel();
        const overrides =
          kind === 'normal'
            ? {}
            : kind === 'custom'
              ? {
                  '--td-font-size-body-small': '15px',
                  '--td-font-size-body-medium': '15px',
                  '--td-font-size-body-large': '16px',
                  '--td-size-10': '36px'
                }
              : {
                  '--td-font-size-body-small': '1px',
                  '--td-font-size-body-medium': '1px',
                  '--td-font-size-body-large': '1px',
                  '--td-size-10': '4px'
                };
        store.adminTheme.change({ presetId, brandInput, brandRegenerated: false, overrides });
        store.applyStyleConfig(
          {
            layout,
            mode,
            isSidebarCompact: compact,
            sideMode,
            showHeader: true,
            isUseTabsRouter: true,
            splitMenu: true
          },
          { persist: false, immediate: true }
        );
      },
      { presetId, brandInput, layout, mode, kind, compact, sideMode }
    );
  };
  try {
    await page.setViewportSize({ width: 1440, height: 900 });
    for (const [preset, brand] of presets)
      for (const mode of ['light', 'dark'])
        for (const layout of layouts)
          for (const kind of ['normal', 'custom', 'extreme']) {
            await set(preset, brand, layout, mode, kind);
            await check(
              [preset, layout, mode, kind].join('/'),
              layout === 'dual-column' ? ['compact', 'wordmark'] : ['wordmark'],
              mode,
              true,
              topLayouts.has(layout)
            );
          }
    for (const mode of ['light', 'dark'])
      for (const layout of ['side', 'dual-column', 'mix-vertical']) {
        await set(...presets[0], layout, mode, 'extreme', true);
        await check(
          layout + '/' + mode + '/compact',
          layout === 'dual-column' ? ['compact', 'compact'] : ['compact'],
          mode,
          true,
          topLayouts.has(layout)
        );
      }
    await set(...presets[0], 'side', 'light', 'normal', false, 'dark');
    await check('side/light/independent-dark', ['wordmark'], 'dark');
    await set(...presets[0], 'side', 'light', 'extreme');
    await page.setViewportSize({ width: 980, height: 768 });
    await page.waitForFunction(() => window.__NDS_LAYOUT_STORE__.resolvedSidebarCompact);
    await check('side/narrow-auto', ['compact'], 'light', false);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.evaluate(() =>
      window.__NDS_LAYOUT_STORE__.applyStyleConfig({ showHeader: false }, { persist: false, immediate: true })
    );
    const floating = page.getByTestId('floating-settings-btn').locator('svg');
    await floating.waitFor();
    assert.ok((await floating.boundingBox()).width >= 16);
    await set(...presets[0], 'side', 'dark', 'normal');
    await page.getByTestId('theme-studio-open').click();
    await page.getByTestId('theme-studio').waitFor();
    const parameterIcons = page.locator('.studio-tabs img');
    await parameterIcons.first().waitFor();
    assert.equal(await parameterIcons.count(), 5);
    for (const img of await parameterIcons.all()) {
      const box = await img.boundingBox();
      assert.ok(box.width >= 47 && box.height >= 47);
    }
    await page.getByTestId('studio-cancel').click();
    await page.getByTestId('theme-studio').waitFor({ state: 'detached' });
    await page.getByTestId('studio-preset-open').click();
    const presetImages = page.locator('.dock-presets .preset-swatch img');
    await presetImages.first().waitFor();
    assert.equal(await presetImages.count(), 2);
    for (const img of await presetImages.all()) {
      const size = await img.evaluate(async node => {
        await node.decode();
        const r = node.getBoundingClientRect();
        return [
          Math.min(r.width, (r.height * node.naturalWidth) / node.naturalHeight),
          Math.min(r.height, (r.width * node.naturalHeight) / node.naturalWidth)
        ];
      });
      assert.ok(size[0] >= 50 && size[1] >= 20);
    }
    await page.getByTestId('studio-preset-open').click();
    await page.getByTestId('studio-preset-tencent-cloud').waitFor({ state: 'detached' });
    await page.getByTestId('open-settings-btn').click();
    const previews = page.locator('[data-testid="setting-drawer"] .preview-choice img');
    await previews.first().waitFor();
    assert.equal(await previews.count(), 3);
    for (const img of await previews.all()) {
      assert.deepEqual(
        await img.evaluate(async node => {
          await node.decode();
          return [node.naturalWidth, node.naturalHeight];
        }),
        [88, 48]
      );
    }
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector('[data-testid=setting-drawer].t-drawer--open'));
  } finally {
    await page.setViewportSize(viewport);
    await page.evaluate(original => {
      const store = window.__NDS_LAYOUT_STORE__;
      store.adminTheme.cancel();
      store.applyStyleConfig(original, { persist: false, immediate: true });
    }, original);
  }
  return { cases: records.length, parameterIcons: 5, presetLogos: 2, modeThumbnails: 3, records };
}
