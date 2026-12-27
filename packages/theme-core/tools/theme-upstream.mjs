import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { openUpstreamWidget, readUpstreamStyles, selectUpstreamPreset } from './upstream-widget.mjs';

function launchBrowser() {
  const executablePath = process.env.NDS_TEST_EXECUTABLE;
  return chromium.launch({ headless: true, ...(executablePath ? { executablePath } : { channel: process.env.NDS_TEST_CHANNEL || 'chrome' }) });
}

const require = createRequire(import.meta.url);
const packageRoot = fileURLToPath(new URL('../', import.meta.url));
const root = path.join(packageRoot, 'src/official');
const baseline = JSON.parse(await readFile(path.join(packageRoot, 'src/admin-preset-tokens.json'), 'utf8'));
const lock = JSON.parse(await readFile(root + '/upstream-lock.json', 'utf8'));
const reportOnly = process.argv.includes('--candidate');
const sourceArg = process.argv.indexOf('--source');
const source = sourceArg === -1 ? undefined : process.argv[sourceArg + 1];
if (sourceArg !== -1 && !source)
  throw new Error('--source requires the upstream packages/theme-generator/src directory');
const hash = data => createHash('sha256').update(data).digest('hex');
const version = name =>
  JSON.parse(require('node:fs').readFileSync(require.resolve(name + '/package.json'), 'utf8')).version;
const versions = {
  generator: {
    name: lock.generator.name,
    version: version(lock.generator.name),
    bundleSha256: hash(await readFile(require.resolve(lock.generator.name)))
  },
  component: {
    name: lock.component.name,
    version: version(lock.component.name),
    cssSha256: hash(await readFile(require.resolve('tdesign-vue-next/dist/tdesign.min.css')))
  },
  palette: { name: lock.palette.name, version: version(lock.palette.name) }
};
const output = 'test-results/theme-upstream';
await mkdir(output, { recursive: true });
const candidate = {},
  raw = {},
  differences = [],
  ruleDifferences = [];
const norm = value => value?.trim().replace(/\s+/g, ' ');
function diffRootTokens(old, next) {
  return [...new Set([...Object.keys(old), ...Object.keys(next)])]
    .filter(key => Object.hasOwn(old, key) !== Object.hasOwn(next, key) || norm(old[key]) !== norm(next[key]))
    .map(key => ({
      key,
      before: old[key] ?? null,
      after: next[key] ?? null,
      kind: !Object.hasOwn(old, key) ? 'added' : !Object.hasOwn(next, key) ? 'removed' : 'changed'
    }));
}
// Regression: reference membership must not come from our frozen JSON alone.
const membershipSentinel = diffRootTokens(
  { '--td-existing': '1px' },
  { '--td-existing': '1px', '--td-upstream-sentinel': '2px' }
);
assert.deepEqual(membershipSentinel, [{ key: '--td-upstream-sentinel', before: null, after: '2px', kind: 'added' }]);
assert.throws(() => assert.deepEqual(membershipSentinel, []), { name: 'AssertionError' });
assert.equal(diffRootTokens({ '--td-removed': '1px' }, {})[0].kind, 'removed');
const browser = await launchBrowser();
let context;
try {
  const official = await openUpstreamWidget(browser);
  context = official.context;
  for (const preset of ['tdesign-default', 'tencent-cloud']) {
    if (preset !== 'tdesign-default') await selectUpstreamPreset(official.page, preset);
    const actual = await readUpstreamStyles(official.page);
    candidate[preset] = actual.tokens;
    raw[preset] = {
      commonKeys: actual.commonKeys,
      additionalRoot: actual.additionalRoot,
      extraRules: actual.extraRules
    };
    const fixture = await readFile(
      path.join(packageRoot, 'oracle', preset === 'tdesign-default' ? 'default.css' : 'tencent-cloud.css'),
      'utf8'
    );
    const oldRules = await official.page.evaluate(css => {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(css);
      return {
        rules: [...sheet.cssRules]
          .filter(rule => !(rule instanceof CSSStyleRule && rule.selectorText.startsWith(':root')))
          .map(rule => rule.cssText),
        additionalRoot: Object.fromEntries(
          [...sheet.cssRules]
            .filter(rule => rule instanceof CSSStyleRule && rule.selectorText.startsWith(':root'))
            .flatMap(rule =>
              [...rule.style]
                .filter(key => key.startsWith('--') && !key.startsWith('--td-'))
                .map(key => [key, rule.style.getPropertyValue(key).trim()])
            )
        )
      };
    }, fixture);
    if (
      JSON.stringify(oldRules.rules) !== JSON.stringify(actual.extraRules) ||
      JSON.stringify(oldRules.additionalRoot) !== JSON.stringify(actual.additionalRoot)
    ) {
      ruleDifferences.push({
        preset,
        before: oldRules.rules.length,
        after: actual.extraRules.length,
        removed: oldRules.rules.filter(rule => !actual.extraRules.includes(rule)),
        added: actual.extraRules.filter(rule => !oldRules.rules.includes(rule)),
        additionalRootBefore: oldRules.additionalRoot,
        additionalRootAfter: actual.additionalRoot,
        orderedSequenceChanged: true
      });
    }
    await writeFile(path.join(output, preset + '.css'), actual.styles.join('\n'));
    for (const mode of ['light', 'dark']) {
      const old = baseline[preset][mode],
        next = actual.tokens[mode];
      differences.push(...diffRootTokens(old, next).map(diff => ({ preset, mode, ...diff })));
    }
  }
  assert.deepEqual(official.errors, [], 'upstream widget errors');
} finally {
  await context?.close();
  await browser.close();
}
// Surface all removed/renamed screen adapter keys instead of silently using fallback.
const screenArg = process.argv.indexOf('--screen-css');
const screenPath = screenArg === -1 ? undefined : process.argv[screenArg + 1];
if (screenArg !== -1 && !screenPath) throw new Error('--screen-css requires an adapter CSS file');
const screen = screenPath ? await readFile(screenPath, 'utf8') : '';
const screenKeys = [...new Set([...screen.matchAll(/(--td-[\w-]+)\s*:/g)].map(match => match[1]))];
if (screenPath) assert.ok(screenKeys.length > 0, 'Screen CSS adapter must contain actual TDesign mappings');
const missingScreenKeys = screenKeys.filter(key => !Object.hasOwn(candidate['tdesign-default'].dark, key));
const sourceHashes = {};
const sourceDifferences = [];
const isMap = relative => /\/(?:color-map|color-preset|font-map|radius-map|shadow-map|size-map)\.ts$/.test(relative);
const textHash = bytes => hash(bytes.toString('utf8').replace(/\r\n/g, '\n'));
for (const [relative, previous] of Object.entries(lock.generator.sourceSha256)) {
  if (isMap(relative) && textHash(await readFile(path.join(root, path.basename(relative)))) !== previous) {
    sourceDifferences.push('NDS copy: ' + relative);
  }
}
if (source) {
  await mkdir(path.join(output, 'maps'), { recursive: true });
  for (const [relative, previous] of Object.entries(lock.generator.sourceSha256)) {
    const bytes = await readFile(path.join(source, relative));
    sourceHashes[relative] = textHash(bytes);
    if (sourceHashes[relative] !== previous) sourceDifferences.push(relative);
    if (isMap(relative)) {
      await writeFile(path.join(output, 'maps', path.basename(relative)), bytes);
    }
  }
}
const versionChanges = Object.keys(versions).filter(key =>
  Object.entries(versions[key]).some(([field, value]) => lock[key][field] !== value)
);
await writeFile(path.join(output, 'candidate-tokens.json'), JSON.stringify(candidate, null, 2));
await writeFile(path.join(output, 'candidate-extra-rules.json'), JSON.stringify(raw, null, 2));
const report = {
  membershipNegativeControl: true,
  versions,
  versionChanges,
  sourceHashes,
  sourceDifferences,
  differences,
  ruleDifferences,
  screenKeysChecked: screenKeys.length,
  missingScreenKeys,
  counts: Object.fromEntries(
    Object.entries(candidate).map(([preset, modes]) => [
      preset,
      Object.fromEntries(Object.entries(modes).map(([mode, tokens]) => [mode, Object.keys(tokens).length]))
    ])
  )
};
await writeFile(path.join(output, 'report.json'), JSON.stringify(report, null, 2));
console.log(
  JSON.stringify(
    {
      counts: report.counts,
      membershipNegativeControl: report.membershipNegativeControl,
      rootDifferences: differences.length,
      extraRuleDifferences: ruleDifferences.length,
      versionChanges,
      sourceDifferences,
      screenKeysChecked: screenKeys.length,
      missingScreenKeys,
      output
    },
    null,
    2
  )
);
if (!reportOnly) {
  assert.deepEqual(versionChanges, [], 'dependency version/hash changed; review candidate before updating lock');
  assert.deepEqual(sourceDifferences, [], 'upstream source or copied maps changed');
  assert.deepEqual(differences, [], 'upstream root token drift');
  assert.deepEqual(ruleDifferences, [], 'upstream component CSS drift');
  assert.deepEqual(missingScreenKeys, [], 'screen adapter token removed; update explicit mapping');
}
