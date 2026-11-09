import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseOptions } from '../tools/create/options.mjs';
import { generatedRequestGuide } from '../tools/create/request-guide.mjs';
test('生成工程指南使用自己的版本和归档身份，不继承模板验收或路径', () => {
  const registry = generatedRequestGuide({ aeVersion: '3.0.0-alpha.8' });
  assert.match(registry, /精确依赖版本为3\.0\.0-alpha\.8/u);
  assert.doesNotMatch(registry, /alpha\.6|\.\.\/verification\//u);
  const internal = generatedRequestGuide({ aeVersion: '3.0.0-alpha.8', aeTarball: 'private-location.tgz' });
  assert.match(internal, /vendor\/nds-request-api\.tgz/u);
  assert.match(internal, /config\/local-artifact\.json/u);
  assert.doesNotMatch(internal, /private-location|精确依赖版本为|\.\.\/verification\//u);
});
test('生成器拒绝未知参数、无值、非精确版本和不合法部署路径', () => {
  for (const options of [
    ['--unknown'],
    ['--name'],
    ['--ae-version', 'latest'],
    ['--base', 'https://example.com/'],
    ['--base', '/../']
  ])
    assert.throws(() => parseOptions(['target', ...options]));
});
test('生成器区分构建 UI/base、元数据和显式内部 tarball', () => {
  const options = parseOptions([
    'target with spaces',
    '--name',
    'example-app',
    '--ui',
    'antd',
    '--base',
    '/demo/',
    '--product',
    '中文标题',
    '--ae-tarball',
    'candidate.tgz',
    '--no-install',
    '--no-git'
  ]);
  assert.equal(options.ui, 'antd');
  assert.equal(options.base, '/demo/');
  assert.equal(options.product, '中文标题');
  assert.equal(options.install, false);
  assert.equal(options.git, false);
  assert.ok(options.aeTarball.endsWith('candidate.tgz'));
});

import { verifyTarget } from '../tools/create/target.mjs';
import { mkdtemp, mkdir, writeFile, symlink, rm, realpath } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
test('输出目录拒绝源树、非空目录、文件及通往源树的目录链接', async () => {
  const owned = await mkdtemp(path.join(tmpdir(), 'nds-generator-target-'));
  if (!owned.startsWith(path.resolve(tmpdir()) + path.sep)) throw new Error('Unexpected temporary path');
  try {
    const source = path.join(owned, 'source');
    await mkdir(source);
    await assert.rejects(verifyTarget(path.join(source, 'nested'), source));
    await assert.rejects(verifyTarget(owned, source));
    const existing = path.join(owned, 'existing');
    await mkdir(existing);
    await writeFile(path.join(existing, 'kept.txt'), 'keep');
    await assert.rejects(verifyTarget(existing, source));
    await assert.rejects(verifyTarget(path.join(existing, 'kept.txt'), source));
    const link = path.join(owned, 'linked');
    await symlink(source, link, process.platform === 'win32' ? 'junction' : 'dir');
    await assert.rejects(verifyTarget(link, source));
    await assert.rejects(verifyTarget(path.join(link, 'nested'), source));
    // Windows TEMP may use an 8.3 alias while verifyTarget returns the canonical path.
    const canonicalOwned = await realpath(owned);
    assert.equal(await verifyTarget(path.join(owned, 'new', 'app'), source), path.join(canonicalOwned, 'new', 'app'));
  } finally {
    await rm(owned, { recursive: true, force: true });
  }
});

import { gzipSync } from 'node:zlib';
import { inspectArtifact } from '../tools/create/artifact.mjs';
function candidatePackage(name, version, complete = true) {
  const files = { 'package/package.json': JSON.stringify({ name, version }) };
  if (complete)
    for (const file of [
      'src/index.js',
      'src/install.js',
      'src/uninstall.js',
      'dist/client/quasar-boot.js',
      'dist/client/quasar.d.ts',
      'dist/client/index.js',
      'dist/client/index.d.ts'
    ])
      files['package/' + file] = 'export {};';
  const records = [];
  for (const [file, content] of Object.entries(files)) {
    const body = Buffer.from(content),
      header = Buffer.alloc(512);
    header.write(file, 0, 100, 'utf8');
    header.write('0000644\0', 100);
    header.write(body.length.toString(8).padStart(11, '0') + '\0', 124);
    header.fill(32, 148, 156);
    header.write('0', 156);
    header.write('ustar\0', 257);
    const checksum = header.reduce((sum, byte) => sum + byte, 0);
    header.write(checksum.toString(8).padStart(6, '0') + '\0 ', 148);
    records.push(header, body, Buffer.alloc((512 - (body.length % 512)) % 512));
  }
  return gzipSync(Buffer.concat([...records, Buffer.alloc(1024)]));
}
test('tarball 名称、版本和运行入口必须在写出工程前核对', () => {
  const name = 'quasar-app-extension-nds-request-api';
  assert.equal(inspectArtifact(candidatePackage(name, '3.0.0-alpha.6'), '3.0.0-alpha.6'), '3.0.0-alpha.6');
  assert.throws(() => inspectArtifact(candidatePackage('unrelated-package', '3.0.0-alpha.6'), '3.0.0-alpha.6'));
  assert.throws(() => inspectArtifact(candidatePackage(name, '3.0.0-alpha.7'), '3.0.0-alpha.6'));
  assert.throws(() => inspectArtifact(candidatePackage(name, '3.0.0-alpha.6', false), '3.0.0-alpha.6'));
});
