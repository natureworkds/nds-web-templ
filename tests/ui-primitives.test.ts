import assert from 'node:assert/strict';
import { test } from 'node:test';
import { makeWatermarkSvg } from '../src/ui-libs/shared/watermark';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { getColorName } =
  require('../packages/color/src/shared/name.ts') as typeof import('../packages/color/src/shared/name');
const { colorNames } =
  require('../packages/color/src/constant/name.ts') as typeof import('../packages/color/src/constant/name');
test('水印保留文字、行距、偏移和 cross，同时把用户内容作为文本', () => {
  const svg = makeWatermarkSvg({
    content: '<script>x</script>\n第二行 & text',
    width: 200,
    height: 100,
    lineHeight: 20,
    xOffset: 12,
    yOffset: 30,
    rotate: -10,
    cross: true
  });
  assert.ok(!svg.includes('<script>'));
  assert.ok(svg.includes('&lt;script&gt;x&lt;/script&gt;'));
  assert.ok(svg.includes('width="200" height="200"'));
  assert.ok(svg.includes('y="50"'));
  assert.ok(svg.includes('translate(100 100)'));
});
test('已登记的精确颜色必须返回其名称，不回落到错误的近似项', () => {
  for (const index of [0, Math.floor(colorNames.length / 2), colorNames.length - 1]) {
    const [hex, name] = colorNames[index]!;
    assert.equal(getColorName(hex), name);
  }
});
