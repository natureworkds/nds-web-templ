import assert from 'node:assert/strict';
import { readFile, writeFile, realpath, copyFile, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

// Only collect this completed local run. Never install, fetch a source, or drive a browser.
const root = fileURLToPath(new URL('../', import.meta.url));
assert.equal(process.versions.node, '22.22.2');
const base = path.join(root, '.workbuddy/alpha7-templ-20261109');
const output = path.join(root, 'docs/verification/request-api-alpha7-20261109');
const json = async file => JSON.parse(await readFile(file, 'utf8'));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const fileHash = async file => hash(await readFile(file));
const relative = file => path.relative(root, file).split(path.sep).join('/');
const clean = text =>
  text
    .replaceAll(root.replace(/\/$/u, ''), '<TEMPL>')
    .replace(/\/Users\/[^/]+\//gu, '<USER_HOME>/')
    .replace(/\u001b\[[0-9;]*[A-Za-z]/gu, '')
    .split('\n')
    .map(line => line.trimEnd())
    .join('\n')
    .trimEnd();
const artifact = 'vendor/nds-request-api-3.0.0-alpha.7.tgz';
const sha256 = await fileHash(path.join(root, artifact));
assert.equal(sha256, 'bcb193e88e369fad6a0bce87ea2ba466a6c74c7270926b0c5cc521efba0a5328');
const installed = await realpath(path.join(root, 'node_modules/quasar-app-extension-nds-request-api'));
assert.ok(installed.startsWith(root + 'node_modules' + path.sep));
assert.equal((await json(path.join(installed, 'package.json'))).version, '3.0.0-alpha.7');
const observations = {},
  network = {},
  suites = {};
for (const ui of ['naive', 'antd']) {
  const raw = await readFile(path.join(base, ui + '-api.cli.txt'), 'utf8');
  assert.ok(!raw.includes('### Error'));
  const match = /### Result\n([\s\S]*?)\n### Ran Playwright code/u.exec(raw);
  assert.ok(match, ui + ' actual browser result');
  const result = JSON.parse(match[1]);
  assert.equal(result.ui, ui);
  assert.match(result.ua, /HeadlessChrome\/156\./u);
  assert.deepEqual(
    result.records.map(item => item.mode),
    ['data', 'full', 'error', 'file']
  );
  const [data, full, error, file] = result.records;
  assert.equal(data.body.code, 200);
  assert.equal(data.body.data.label, 'templ');
  assert.deepEqual(full.body, full.data);
  assert.equal(full.status, 200);
  assert.equal(full.header, 'templ-v3');
  assert.equal(error.kind, 'http');
  assert.equal(error.code, 'API_HTTP_FAILED');
  assert.equal(error.status, 422);
  assert.deepEqual(error.fields, ['label']);
  assert.equal(file.size, 29);
  assert.equal(file.type, 'application/octet-stream');
  assert.equal(file.text, 'NDS alpha.6 protocol fixture\n');
  assert.match(file.disposition, /example\.txt/u);
  network[ui] = (await json(path.join(base, ui + '-network.json'))).records;
  assert.deepEqual(
    network[ui].map(item => item.path),
    ['/api/echo', '/api/echo', '/api/failure', '/api/file']
  );
  assert.deepEqual(
    network[ui].map(item => item.status),
    [200, 200, 422, 200]
  );
  assert.ok(network[ui].every(item => item.method === 'GET' && !item.authorizationPresent));
  const report = await json(path.join(base, 'ui-' + ui + '.json'));
  assert.equal(report.stats.expected, 8);
  assert.equal(report.stats.unexpected, 0);
  assert.equal(report.stats.skipped, 0);
  suites[ui] = { passed: 8, failed: 0, reportSha256: await fileHash(path.join(base, 'ui-' + ui + '.json')) };
  observations[ui] = result;
  await copyFile(path.join(base, 'output/playwright/' + ui + '-api.png'), output + '-' + ui + '.png');
}
const baseline = {};
for (const file of execFileSync('git', ['ls-files', '.nds-api/baseline'], { cwd: root, encoding: 'utf8' })
  .trim()
  .split('\n')
  .filter(Boolean)) {
  const bytes = await readFile(path.join(root, file));
  const previous = execFileSync('git', ['show', '8d07015e:' + file], {
    cwd: root,
    maxBuffer: Math.max(1024 * 1024, bytes.byteLength + 65536)
  });
  assert.deepEqual(bytes, previous, file);
  baseline[file] = hash(bytes);
}
const commands = [
  'install',
  'generate-demo',
  'generate-ruoyi',
  'typecheck',
  'typecheck-api',
  'build-naive',
  'build-antd',
  'ui-naive',
  'ui-antd',
  'generator-tests',
  'governance',
  'governance-tests'
];
assert.match(await readFile(path.join(base, 'generator-tests.log'), 'utf8'), /# pass 6\b/u);
assert.match(await readFile(path.join(base, 'generator-tests.log'), 'utf8'), /# fail 0\b/u);
const logs = [];
for (const name of commands)
  logs.push('COMMAND LOG: ' + name + '\n' + (await readFile(path.join(base, name + '.log'), 'utf8')));
for (const name of ['generator-tests-before', 'generator-types-before'])
  logs.push('EXPECTED PRE-FIX FAILURE: ' + name + '\n' + (await readFile(path.join(base, name + '.log'), 'utf8')));
for (const file of (await readdir(base)).filter(name => name.endsWith('.cli.txt')).sort())
  logs.push('BROWSER CLI: ' + file + '\n' + (await readFile(path.join(base, file), 'utf8')));
const generated = {};
for (const file of [
  'src/api/bind.ts',
  'src/api/demo/mutator.ts',
  'src/api/ruoyi/mutator.ts',
  'src/api/nds-api.manifest.json',
  'package.json',
  'pnpm-lock.yaml',
  'tools/create/request-guide.mjs',
  'tools/create/overlay.mjs',
  'tools/create/options.mjs'
])
  generated[file] = await fileHash(path.join(root, file));
const record = {
  schemaVersion: 1,
  recordVersion: '1.0',
  date: '2026-11-09',
  branch: 'feat/nds-api-rebuild',
  baselineCommit: '8d07015e',
  artifact: {
    file: artifact,
    version: '3.0.0-alpha.7',
    sha256,
    aeSourceCommit: 'ed21845',
    installed: relative(installed)
  },
  environment: { node: '22.22.2', pnpm: '10.29.2', os: process.platform, arch: process.arch },
  commands: commands.map(command => ({ command, exitCode: 0 })),
  observations,
  network,
  suites,
  baselineUnchangedFrom: '8d07015e',
  baselineSha256: baseline,
  generatedSha256: generated,
  reportLimits: [
    'HOST_VUE_CHECKER_PENDING',
    'CLIENT_TYPE_PROBE_LIMIT on ruoyi',
    'Generator-environment review remains independent from successful vue-tsc'
  ],
  console:
    'One intentional HTTP422 resource error per UI; generated error is caught and shown, not a claim of zero console errors.',
  ruoyi: {
    reachable: false,
    probe: 'curl 127.0.0.1:8080/v3/api-docs: connection refused / HTTP000',
    freshSourceRead: false
  },
  notVerified: [
    'Alpha.7 templ dev proxy recheck',
    'Windows and minimum/stable browser matrix',
    'SSR-client/multi-app/stream and resource matrix',
    'Real backend token/refresh/ticket/durable idempotency'
  ],
  evidenceTransform:
    'Only synthetic protocol values; workspace/user paths and ANSI removed, trailing whitespace normalized; screenshots show this isolated test session.'
};
await writeFile(output + '.json', JSON.stringify(record, null, 2) + '\n');
await writeFile(output + '.txt', clean(logs.join('\n\n')) + '\n');
console.log(
  JSON.stringify({
    record: relative(output),
    sha256,
    uiTests: suites,
    protocolRequests: 8,
    baselineFiles: Object.keys(baseline).length
  })
);
