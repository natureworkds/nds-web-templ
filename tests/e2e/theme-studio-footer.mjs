import assert from 'node:assert/strict';

// Compare computed component appearances to the currently resolved Admin semantic tokens,
// including Tencent Cloud's component rules; the rest of the parameter editor stays stable.
export async function verifyFooterTheme(page, state) {
  await page.getByTestId('studio-footer').waitFor({ state: 'visible' });
  const proof = await page.evaluate(async () => {
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const footer = document.querySelector('[data-testid="studio-footer"]');
    // Theme changes transition the actual buttons; compare their settled values
    // to the independent current-token probe, not a mid-transition frame.
    await Promise.allSettled(
      footer
        .getAnimations({ subtree: true })
        .filter(a => a instanceof CSSTransition)
        .map(a => a.finished)
    );
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const editor = document.querySelector('[data-testid="theme-studio"]');
    const save = document.querySelector('[data-testid="studio-save"]');
    const outline = document.querySelector('[data-testid="studio-undo"]');
    const root = document.documentElement;
    const style = node => getComputedStyle(node);
    const token = (node, key) => style(node).getPropertyValue(key).trim();
    const p = document.createElement('div');
    p.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none;';
    p.style.backgroundColor = 'var(--td-brand-color)';
    p.style.borderRadius = 'var(--td-radius-default)';
    p.style.height = 'var(--td-comp-size-m)';
    document.querySelector('[data-shell="admin"]').append(p);
    const saveExpected = {
      brand: style(p).backgroundColor,
      buttonRadius: style(p).borderRadius,
      buttonHeight: style(p).height
    };
    p.style.backgroundColor = 'var(--td-bg-color-container)';
    p.style.borderRadius = 'var(--td-radius-medium)';
    p.style.boxShadow = 'var(--td-shadow-1)';
    p.style.font = 'var(--td-font-body-medium)';
    p.style.gap = 'var(--td-comp-margin-xs)';
    p.style.paddingTop = 'var(--td-comp-paddingTB-s)';
    p.style.borderColor = outline.disabled ? 'var(--td-border-level-2-color)' : 'var(--td-component-border)';
    const expected = {
      ...saveExpected,
      font: [style(p).fontFamily, style(p).fontSize, style(p).lineHeight],
      footerBg: style(p).backgroundColor,
      footerRadius: style(p).borderRadius,
      footerShadow: style(p).boxShadow,
      gap: style(p).gap,
      padding: style(p).paddingTop,
      outlineBorder: style(p).borderTopColor,
      outlineHeight: saveExpected.buttonHeight,
      outlineRadius: saveExpected.buttonRadius
    };
    p.remove();
    const actual = {
      brand: style(save).backgroundColor,
      buttonRadius: style(save).borderRadius,
      buttonHeight: style(save).height,
      font: [style(footer).fontFamily, style(footer).fontSize, style(footer).lineHeight],
      footerBg: style(footer).backgroundColor,
      footerRadius: style(footer).borderRadius,
      footerShadow: style(footer).boxShadow,
      gap: style(footer).gap,
      padding: style(footer).paddingTop,
      outlineBorder: style(outline).borderTopColor,
      outlineHeight: style(outline).height,
      outlineRadius: style(outline).borderRadius
    };
    return {
      actual,
      expected,
      stableEditorBrand: token(editor, '--td-brand-color'),
      activeBrand: token(root, '--td-brand-color'),
      allNativeButtons: [...footer.querySelectorAll('button')].every(b => b.classList.contains('t-button')),
      transactionOnly:
        [...footer.querySelectorAll('button')]
          .map(b => b.dataset.testid)
          .sort()
          .join(',') === 'studio-save,studio-undo',
      dirtyStatusReadable: style(footer.querySelector('[data-testid="studio-dirty-status"]')).fontSize === '12px',
      footerWithinViewport: footer.getBoundingClientRect().bottom <= innerHeight + 1,
      parameterAreaHeight: editor.querySelector('.studio-content').getBoundingClientRect().height
    };
  });
  assert.deepEqual(proof.actual, proof.expected, state + ' footer theme');
  assert.ok(
    proof.allNativeButtons &&
      proof.transactionOnly &&
      proof.dirtyStatusReadable &&
      proof.footerWithinViewport &&
      proof.parameterAreaHeight > 0,
    state
  );
  if (state === 'Tencent light')
    assert.notEqual(proof.stableEditorBrand, proof.activeBrand, 'editor theme remains stable');
  return { state, ...proof };
}
