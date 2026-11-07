import assert from 'node:assert/strict';
import { readFile, writeFile, readdir, realpath, copyFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import path from 'node:path';

// Archive the registered DEV-15 run. This never runs or simulates browser actions.
const root = fileURLToPath(new URL('../', import.meta.url));
const preparing = process.argv.includes('--prepare');
const base = path.join(root, '.workbuddy/dev15');
const out = path.join(root, 'docs/verification/request-api-v3-20261107');
const text = file => readFile(file, 'utf8');
const json = async file => JSON.parse(await text(file));
const hash = async file =>
  createHash('sha256')
    .update(await readFile(file))
    .digest('hex');
const relative = file => path.relative(root, file).split(path.sep).join('/');
const sanitize = value =>
  value
    .split(root.replace(/\/$/u, ''))
    .join('{WORKSPACE}')
    .replace(/\/Users\/[^/]+\//gu, '{USER_HOME}/')
    .replace(/\u001b\[[0-9;]*[A-Za-z]/gu, '')
    .split('\n')
    .map(line => line.trimEnd())
    .join('\n');
assert.deepEqual(
  (await json(path.join(root, 'nds-api.config.json'))).sources.map(source => source.id),
  ['demo'],
  'Historical fixture-only evidence is frozen at templ@3bef4948; use the live RuoYi collector for this tree.'
);
const artifact = 'vendor/nds-request-api-3.0.0-alpha.6.tgz';
const sha256 = await hash(path.join(root, artifact));
assert.equal(sha256, '26d7861cb78def5676684376d1c08836cfad3fd95b91fe462ca404badd384d97');
const installed = await realpath(path.join(root, 'node_modules/quasar-app-extension-nds-request-api'));
assert.ok(installed.startsWith(path.join(root, 'node_modules') + path.sep));
assert.equal((await json(path.join(installed, 'package.json'))).version, '3.0.0-alpha.6');
const stages = {};
for (const ui of ['naive', 'antd']) {
  for (const mode of ['dev', 'prod']) {
    const key = `${ui}-${mode}`;
    const results = {};
    for (const operation of ['data', 'full', 'error', 'file']) {
      const observation = await json(path.join(base, `browser-${key}-${operation}.json`));
      assert.equal(observation.ui.trim(), ui);
      assert.equal(observation.result.mode, operation);
      results[operation] = observation;
    }
    const label = `${ui}${mode === 'prod' ? ' prod' : ''} 中文 & + /`;
    assert.equal(results.data.result.body.data.label, label);
    assert.equal(results.data.result.body.code, 200);
    assert.deepEqual(results.full.result.body, results.full.result.data);
    assert.equal(results.full.result.status, 200);
    assert.equal(results.full.result.header, 'templ-v3');
    assert.equal(results.error.result.status, 422);
    assert.equal(results.error.result.kind, 'http');
    assert.equal(results.error.result.code, 'API_HTTP_FAILED');
    assert.deepEqual(results.error.result.fields, ['label']);
    assert.equal(results.file.result.size, 29);
    assert.equal(results.file.result.type, 'application/octet-stream');
    assert.equal(results.file.result.text, 'NDS alpha.6 protocol fixture\n');
    const protocol = await json(path.join(base, `protocol-${key}.json`));
    assert.deepEqual(
      protocol.records.map(r => r.path),
      ['/api/echo', '/api/echo', '/api/failure', '/api/file']
    );
    assert.deepEqual(
      protocol.records.map(r => r.status),
      [200, 200, 422, 200]
    );
    assert.ok(protocol.records.every(r => r.method === 'GET' && !r.authorizationPresent));
    assert.deepEqual(protocol.records[0].query, [['label', label]]);
    const console = await text(path.join(base, `browser-${key}-console.txt`));
    assert.match(console, /Errors: 1, Warnings: 0/u);
    assert.ok(
      console
        .split('\n')
        .filter(l => l.startsWith('[ERROR]'))
        .every(l => l.includes('422'))
    );
    stages[key] = { results, protocol, console, expectedConsoleError: 'Intentional HTTP 422 resource failure only' };
  }
}
const suites = {};
const builds = {};
for (const ui of ['naive', 'antd']) {
  const report = await json(path.join(root, `.workbuddy/verification/browser-${ui}.json`));
  assert.equal(report.stats.expected, 8);
  assert.equal(report.stats.unexpected, 0);
  assert.equal(report.stats.skipped, 0);
  const destination = out + `-ui-${ui}.json`;
  await writeFile(destination, sanitize(JSON.stringify(report, null, 2)) + '\n');
  suites[ui] = { stats: report.stats, evidence: relative(destination), sha256: await hash(destination) };
  const route = await json(path.join(base, `browser-${ui}-prod-route.json`));
  assert.deepEqual(route, { ui, contract: true });
  const files = {};
  const directory = path.join(base, `production/${ui}`);
  async function visit(folder) {
    for (const entry of await readdir(folder, { withFileTypes: true })) {
      const file = path.join(folder, entry.name);
      if (entry.isDirectory()) await visit(file);
      else files[path.relative(directory, file).split(path.sep).join('/')] = await hash(file);
    }
  }
  await visit(directory);
  builds[ui] = {
    files,
    staticConfigOverride: 'QA service opts requestDemo=true; shipped public/config.js remains false'
  };
  const image = out + `-${ui}.png`;
  await copyFile(path.join(base, `output/playwright/${ui}-production.png`), image);
  builds[ui].screenshot = { path: relative(image), sha256: await hash(image) };
}
const logs = [
  '/tmp/nds-dev15-install.txt',
  '/tmp/nds-dev15-install-final.txt',
  '/tmp/nds-dev15-pull.txt',
  '/tmp/nds-dev15-apply.txt',
  ...['naive', 'antd'].flatMap(ui =>
    ['type', 'type-api', 'build', 'dev', 'ui'].map(stage => path.join(base, `${stage}-${ui}.txt`))
  ),
  ...['governance-tests', 'generator-tests', 'governance', 'ui-naive-before'].map(name =>
    path.join(base, name + '.txt')
  )
];
let combined = '';
for (const file of logs) combined += `\n=== ${path.basename(file)} ===\n` + (await text(file));
await writeFile(out + '-logs.txt', sanitize(combined).trimEnd() + '\n');
for (const ui of ['naive', 'antd']) {
  assert.match(await text(path.join(base, `build-${ui}.txt`)), /Build succeeded/u);
  for (const mode of ['type', 'type-api'])
    assert.doesNotMatch(await text(path.join(base, `${mode}-${ui}.txt`)), /error TS\d|ELIFECYCLE/u);
}
const regression = { 'governance-tests': 10, 'generator-tests': 5 };
for (const [file, count] of Object.entries(regression)) {
  const log = await text(path.join(base, file + '.txt'));
  assert.match(log, new RegExp(`# pass ${count}\\b`, 'u'));
  assert.match(log, /# fail 0\b/u);
}
if (!preparing) assert.match(await text(path.join(base, 'governance.txt')), /治理硬门禁通过/u);
const sourceSha256 = {};
const files = [
  'package.json',
  'pnpm-lock.yaml',
  '.gitattributes',
  '.gitignore',
  'quasar.config.ts',
  'nds-api.config.json',
  'config/request-demo.openapi.json',
  'config/governance-exceptions.json',
  'config/directory-policy.json',
  'public/config.js',
  'src/config/runtime.ts',
  'src/config/deployment.ts',
  'src/nds-request.config.ts',
  'src/pages/home/index.vue',
  'src/components/common/request-demo.vue',
  'tests/request-generated-types.ts',
  'tests/tsconfig.request.json',
  'scripts/request-demo-server.mjs',
  'scripts/verify-request-evidence.mjs',
  'scripts/setup-hooks.mjs',
  'scripts/governance/hook-ownership.mjs',
  'scripts/check-governance.mjs',
  'tools/create/artifact.mjs',
  'tools/create/options.mjs',
  'tools/create/overlay.mjs'
];
const manifest = await json(path.join(root, 'src/api/nds-api.manifest.json'));
for (const [file, info] of Object.entries(manifest.files)) {
  assert.equal(await hash(path.join(root, file)), info.sha256);
  files.push(file);
}
for (const file of files) sourceSha256[file] = await hash(path.join(root, file));
const before = await json(path.join(base, 'ui-naive-before.json'));
assert.equal(before.stats.unexpected, 1);
await writeFile(
  out + '.json',
  JSON.stringify(
    {
      schemaVersion: 1,
      phase: preparing ? 'prepared-awaiting-governance' : 'verified',
      date: '2026-11-07',
      node: process.version,
      pnpm: '10.29.2',
      platform: process.platform,
      arch: process.arch,
      templBase: '56442df0678e713e9ddd77ad85c36f0c483f945d',
      aeCommit: execFileSync('git', ['-C', path.join(root, '../nds-request-api-ae'), 'rev-parse', '759c79c'], {
        encoding: 'utf8'
      }).trim(),
      artifact: {
        file: artifact,
        version: '3.0.0-alpha.6',
        sha256,
        installed: relative(installed),
        noSourceLink: true
      },
      stages,
      suites,
      builds,
      regression,
      sourceSha256,
      ruoyi: await json(path.join(base, 'ruoyi-probe.json')),
      priorFixtureFailure: {
        naiveStats: before.stats,
        reason:
          'Static QA server mistook encoded IP route dots for resource extensions; HTML Accept fallback fixed; final suites pass.'
      },
      logs: { path: relative(out + '-logs.txt'), sha256: await hash(out + '-logs.txt') },
      limits: [
        'Only macOS arm64 / actual Chrome156; no Windows/Linux/minimum or stable browser matrix.',
        'No real RuoYi backend/authentication, SSR client host, full generated-project installation or SSE/WS acceptance.',
        'Host skipLibCheck remains enabled; source/generated positive-negative type checks are strict.',
        'No OS download dialog acceptance; file Blob/body/header decoding verified.',
        'Vue host impact CLI reports unavailable; actual vue-tsc checked separately.'
      ]
    },
    null,
    2
  ) + '\n'
);
console.log(JSON.stringify({ sha256, httpCalls: 16, uiSuites: [8, 8], regression, evidence: relative(out + '.json') }));
