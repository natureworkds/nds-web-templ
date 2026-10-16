import type { UiWatermarkProps } from '../types';
const escapeXml = (value: string) =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
const finite = (value: number | undefined, fallback: number) => (Number.isFinite(value) ? Number(value) : fallback);
/** Trusted SVG structure with escaped user text and numeric geometry; no active HTML. */
export function makeWatermarkSvg(options: UiWatermarkProps): string {
  const width = Math.max(1, finite(options.width, 384)),
    height = Math.max(1, finite(options.height, 384));
  const fontSize = Math.max(1, finite(options.fontSize, 14));
  const lineHeight = Math.max(1, finite(options.lineHeight, fontSize));
  const x = finite(options.xOffset, 12),
    y = finite(options.yOffset, 60),
    rotate = finite(options.rotate, -13);
  const color = escapeXml(options.fontColor ?? 'rgba(0,0,0,.12)');
  const lines = (options.content ?? '').split('\n');
  const text = (dx: number, dy: number) =>
    '<g transform="translate(' +
    dx +
    ' ' +
    dy +
    ') rotate(' +
    rotate +
    ' ' +
    width / 2 +
    ' ' +
    height / 2 +
    ')">' +
    '<text fill="' +
    color +
    '" font-size="' +
    fontSize +
    '" font-family="sans-serif">' +
    lines
      .map((line, index) => '<tspan x="' + x + '" y="' + (y + index * lineHeight) + '">' + escapeXml(line) + '</tspan>')
      .join('') +
    '</text></g>';
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" width="' +
    width +
    '" height="' +
    (options.cross ? height * 2 : height) +
    '">' +
    text(0, 0) +
    (options.cross ? text(width / 2, height) : '') +
    '</svg>'
  );
}
