import assert from 'node:assert/strict';
import { readFile, writeFile, readdir, copyFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

// Registered live-server run only. No requests, browser actions or credential reads.
const root = fileURLToPath(new URL('../', import.meta.url));
const base = path.join(root, '.workbuddy/ruoyi-live-20261107');
const output = path.join(root, 'docs/verification/ruoyi-live-20261107');
const prepare = process.argv.includes('--prepare');
const json = async file => JSON.parse(await readFile(file, 'utf8'));
const hash = async file =>
  createHash('sha256')
    .update(await readFile(file))
    .digest('hex');
const clean = text =>
  text
    .split(root.replace(/\/$/u, ''))
    .join('{WORKSPACE}')
    .replace(/\/Users\/[^/]+\//gu, '{USER_HOME}/')
    .replace(/\u001b\[[0-9;]*[A-Za-z]/gu, '')
    .split('\n')
    .map(line => line.trimEnd())
    .join('\n')
    .trimEnd();
const artifact = 'vendor/nds-request-api-3.0.0-alpha.6.tgz';
const sha256 = await hash(path.join(root, artifact));
assert.equal(sha256, '26d7861cb78def5676684376d1c08836cfad3fd95b91fe462ca404badd384d97');
const observations = {};
for (const label of ['naive', 'antd', 'dev']) {
  const cases = {};
  for (const mode of ['missing', 'captcha', 'raw', 'policy']) {
    cases[mode] = await json(path.join(base, `${label}-${mode}.json`));
    assert.equal(cases[mode].result.mode, mode);
    assert.equal(cases[mode].ui.trim(), label === 'dev' ? 'naive' : label);
  }
  assert.equal(cases.missing.result.errorCode, 'AUTH_CREDENTIAL_MISSING');
  assert.equal(cases.captcha.result.status, 200);
  assert.equal(cases.captcha.result.code, 200);
  if (cases.captcha.result.captchaEnabled) {
    assert.ok(cases.captcha.result.hasUuid);
    assert.ok(cases.captcha.result.imageLength > 0);
  }
  assert.equal(cases.raw.result.status, 200);
  assert.equal(cases.raw.result.code, 401);
  assert.equal(cases.policy.result.kind, 'auth');
  assert.equal(cases.policy.result.errorCode, 'AUTH_REJECTED');
  assert.equal(cases.policy.result.status, 200);
  assert.equal(cases.policy.result.code, 401);
  let requests;
  if (label === 'dev') {
    assert.deepEqual(await json(path.join(base, 'dev-counts.json')), [0, 1, 2, 3]);
    const network = await readFile(path.join(base, 'dev-network-final.txt'), 'utf8');
    requests = network.split('\n').filter(line => /GET.*9532\/ruoyi\//u.test(line));
    assert.equal(requests.length, 6); // first probe + explicit measurement repeat
  } else {
    assert.deepEqual(await json(path.join(base, `${label}-counts.json`)), [0, 1, 2, 3]);
    requests = (await json(path.join(base, `proxy-${label}.json`))).records;
    assert.deepEqual(
      requests.map(r => r.businessCode),
      [200, 401, 401]
    );
    assert.ok(requests.every(r => r.status === 200 && !r.authorizationPresent));
  }
  const console = await readFile(path.join(base, `${label}-console.txt`), 'utf8');
  assert.match(console, /Errors: 0, Warnings: 0/u);
  observations[label] = { cases, requests, console };
}
const commands = await json(path.join(base, 'commands.json'));
assert.equal(commands.length, 10);
assert.ok(commands.every(command => command.exitCode === 0));
const ui = {};
for (const label of ['naive', 'antd']) {
  const report = await json(path.join(base, `ui-${label}.json`));
  assert.equal(report.stats.expected, 8);
  assert.equal(report.stats.unexpected, 0);
  assert.equal(report.stats.skipped, 0);
  ui[label] = report.stats;
  await writeFile(output + `-ui-${label}.json`, clean(JSON.stringify(report, null, 2)) + '\n');
  await copyFile(path.join(base, `output/playwright/ruoyi-${label}.png`), output + `-${label}.png`);
}
for (const [label, count] of [
  ['governance-tests', 10],
  ['generator-tests', 5]
]) {
  const log = await readFile(path.join(base, label + '.txt'), 'utf8');
  assert.match(log, new RegExp(`# pass ${count}\\b`, 'u'));
  assert.match(log, /# fail 0\b/u);
}
const upstream = await json(path.join(base, 'upstream-contract.json'));
const authConvention = await json(path.join(base, 'backend-auth-convention.json'));
assert.equal(authConvention.header, 'Authorization');
assert.equal(authConvention.prefix, 'Bearer');
assert.equal(upstream.status, 200);
assert.equal(upstream.businessCode, 401);
assert.ok(upstream.dataIsNull);
const spec = await json(path.join(base, 'openapi.json'));
assert.equal(Object.keys(spec.paths).length, 288);
assert.equal(Object.keys(spec.components.securitySchemes ?? {}).length, 0);
const before = await json(path.join(base, 'dev-timing-before.json'));
assert.equal(before.entries, 250);
const logFiles = [
  'pull',
  'apply',
  'prepare-naive',
  'type-naive',
  'type-api-naive',
  'build-naive',
  'prepare-antd',
  'type-antd',
  'type-api-antd',
  'build-antd',
  'ui-naive',
  'ui-antd',
  'dev-proxy',
  'governance-tests',
  'generator-tests'
];
let logs = '';
for (const file of logFiles)
  logs += `\n=== ${file}.txt ===\n` + (await readFile(path.join(base, file + '.txt'), 'utf8'));
for (const label of ['naive', 'antd'])
  assert.match(await readFile(path.join(base, `build-${label}.txt`), 'utf8'), /Build succeeded/u);
await writeFile(output + '-logs.txt', clean(logs) + '\n');
const sources = [
  'nds-api.config.json',
  'src/nds-request.config.ts',
  'quasar.config.ts',
  'src/components/common/ruoyi-request-demo.vue',
  'src/pages/home/index.vue',
  'src/typings/components.d.ts',
  'tests/request-generated-types.ts',
  'config/governance-exceptions.json',
  'pnpm-lock.yaml',
  'scripts/request-demo-server.mjs',
  'scripts/verify-request-evidence.mjs',
  'scripts/verify-ruoyi-evidence.mjs',
  '.nds-api/baseline/ruoyi/meta.json',
  '.nds-api/baseline/ruoyi/names.json',
  '.nds-api/baseline/ruoyi/openapi.json'
];
const manifest = await json(path.join(root, 'src/api/nds-api.manifest.json'));
for (const [file, item] of Object.entries(manifest.files)) {
  assert.equal(await hash(path.join(root, file)), item.sha256);
  sources.push(file);
}
const sourceSha256 = {};
for (const file of sources) sourceSha256[file] = await hash(path.join(root, file));
const builds = {};
for (const label of ['naive', 'antd']) {
  const directory = path.join(base, 'production', label),
    files = {};
  async function walk(folder) {
    for (const entry of await readdir(folder, { withFileTypes: true })) {
      const file = path.join(folder, entry.name);
      if (entry.isDirectory()) await walk(file);
      else files[path.relative(directory, file).split(path.sep).join('/')] = await hash(file);
    }
  }
  await walk(directory);
  builds[label] = files;
}
if (!prepare) assert.match(await readFile(path.join(base, 'governance.txt'), 'utf8'), /治理硬门禁通过/u);
await writeFile(
  output + '.json',
  JSON.stringify(
    {
      schemaVersion: 1,
      phase: prepare ? 'prepared-awaiting-governance' : 'verified-local',
      date: '2026-11-07',
      templBase: '3bef4948afa35a732a42f24571908e8612fa39e7',
      aeImplementation: '759c79c',
      node: process.version,
      pnpm: '10.29.2',
      platform: process.platform,
      arch: process.arch,
      artifact: { file: artifact, version: '3.0.0-alpha.6', sha256 },
      spec: {
        url: 'http://127.0.0.1:8080/v3/api-docs',
        openapi: spec.openapi,
        rawSha256: await hash(path.join(base, 'openapi.json')),
        paths: 288,
        generatedOperations: ['getCode', 'getInfo_6']
      },
      observations,
      commands,
      ui,
      builds,
      sourceSha256,
      upstream,
      authConvention,
      measurementCorrection: {
        before,
        firstResults: await Promise.all(
          ['missing', 'captcha', 'raw', 'policy'].map(mode => json(path.join(base, `dev-${mode}-before.json`)))
        ),
        correctedCounts: [0, 1, 2, 3],
        reason:
          'Dev Resource Timing list was full at 250 entries; real network had requests; clear and enlarge measurement buffer before repeating.'
      },
      counts: { productionCalls: 6, developmentCallsIncludingExplicitRepeat: 6, automaticProtectedReplays: 0 },
      limits: [
        'No valid token/login/refresh or successful protected access.',
        'No Windows/Linux/minimum or stable browser matrix/SSR acceptance.',
        'Actual unauthenticated HTTP200/code401/data:null differs from declared 401 string error and nonnullable success data schema; generated types reflect the spec.',
        'Only two selected operations generated/called; 288-path acquisition does not prove all operations supported.',
        'Host skipLibCheck unchanged; no whole dependency-declaration validation.'
      ]
    },
    null,
    2
  ) + '\n'
);
console.log(
  JSON.stringify({
    phase: prepare ? 'prepared' : 'verified',
    ui,
    backend: '8080 reachable',
    evidence: path.relative(root, output + '.json')
  })
);
