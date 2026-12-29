import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { lstat, readFile, realpath } from 'node:fs/promises';
import path from 'node:path';
import { parseDocument } from 'yaml';
import { LOCK_FILES } from './candidate.mjs';
import { APP_COPY_FILES, APP_WORKSPACE, appPackageManifest, pluginPackageManifest } from './package-specs.mjs';

export const sha256 = value => createHash('sha256').update(value).digest('hex');

function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === 'object') return Object.fromEntries(Object.keys(value).sort().map(key => [key, canonical(value[key])]));
  return value;
}

export function dependencyDigest(pkg, kind) {
  return sha256(JSON.stringify(canonical({
    packageManager: pkg.packageManager, engines: pkg.engines,
    dependencies: pkg.dependencies ?? {}, devDependencies: pkg.devDependencies ?? {},
    peerDependencies: pkg.peerDependencies ?? {}, pnpm: pkg.pnpm ?? {},
    workspace: kind === 'app' ? APP_WORKSPACE : ''
  })));
}

export function expectedPackage(candidate, kind) {
  const records = candidate.allRecords ?? candidate.records;
  const all = { ...candidate, records: kind === 'app' ? records : records.filter(record => record.entry.name === '@nds/plugin-sdk') };
  return kind === 'app'
    ? appPackageManifest({ name: 'lock-probe', version: '1.0.0', candidate: all })
    : pluginPackageManifest({ id: 'lock-probe', version: '1.0.0', candidate: all });
}

export async function generatorFingerprint(templateRoot) {
  const canonicalRoot = await realpath(templateRoot);
  const tracked = execFileSync('git', ['ls-files', '-z', '--', 'build', 'src', 'tools/create'], {
    cwd: canonicalRoot, encoding: 'utf8'
  }).split('\0').filter(Boolean);
  const files = [...new Set([...tracked, ...APP_COPY_FILES, 'pnpm-lock.yaml'])].sort();
  const hash = createHash('sha256');
  for (const file of files) {
    assert.ok(!path.isAbsolute(file) && !file.split('/').includes('..') && !file.includes('\\'), 'Unsafe fingerprint input');
    const full = path.join(canonicalRoot, file);
    assert.equal(path.relative(full, await realpath(full)), '', 'Linked scaffold source: '+file);
    assert.ok((await lstat(full)).isFile(), 'Non-regular scaffold source: '+file);
    hash.update(JSON.stringify([file, sha256(await readFile(full))])+'\n');
  }
  return hash.digest('hex');
}

export async function validateLockImporter(bytes, pkg, kind, templateRoot) {
  const doc = parseDocument(bytes.toString(), { uniqueKeys: true });
  assert.equal(doc.errors.length, 0, 'Invalid lock YAML');
  const lock = doc.toJS({ maxAliasCount: 0 });
  assert.equal(String(lock.lockfileVersion), '9.0', 'Unsupported lockfile version');
  assert.deepEqual(Object.keys(lock.importers), ['.'], 'Lock must contain one independent root importer');
  const importer = lock.importers['.'];
  for (const group of ['dependencies', 'devDependencies', 'optionalDependencies']) {
    const expected = pkg[group] ?? {};
    const actual = Object.fromEntries(Object.entries(importer[group] ?? {}).map(([name, spec]) => [name, spec.specifier]));
    assert.deepEqual(actual, expected, 'Lock importer dependency specifiers mismatch: '+group);
  }
  assert.deepEqual(lock.overrides ?? {}, pkg.pnpm?.overrides ?? {}, 'Lock overrides mismatch');
  assert.deepEqual(lock.settings, { autoInstallPeers: true, excludeLinksFromLockfile: false }, 'Unexpected lock settings');
  if (kind === 'app') {
    const patch = 'patches/@quasar__app-vite@3.10.2.patch';
    assert.deepEqual(lock.patchedDependencies, {
      '@quasar/app-vite@3.10.2': { hash: sha256(await readFile(path.join(templateRoot, patch))), path: patch }
    }, 'Lock patch mismatch');
  } else assert.deepEqual(lock.patchedDependencies ?? {}, {}, 'Unexpected plugin patch');
  const allowed = new Set(Object.values({ ...pkg.dependencies, ...pkg.devDependencies }).filter(spec => spec.startsWith('file:')));
  // A generated project is independent: every local file reference must point
  // to one of its verified relative vendor archives, never a workspace link.
  function verifyReferences(value) {
    if (typeof value === 'string') {
      for (const match of value.matchAll(/(?:file:|link:|workspace:)[^\s()'",}]+/g)) {
        assert.ok(allowed.has(match[0]), 'Unexpected local lock reference: '+match[0]);
      }
    } else if (value && typeof value === 'object') {
      for (const [key, item] of Object.entries(value)) { verifyReferences(key); verifyReferences(item); }
    }
  }
  verifyReferences(lock);
  return lock;
}

export async function verifyScaffoldEnvelope(candidate, templateRoot) {
  const envelope = candidate.envelope;
  assert.ok(envelope, 'Full scaffold lock envelope required; use --legacy-candidate only for historical or author bootstrap');
  const { manifest, bytes } = envelope;
  assert.equal(manifest.schemaVersion, 1);
  assert.equal(manifest.state, 'unpublished-scaffold-candidate');
  assert.equal(manifest.catalogSha256, candidate.digest, 'Scaffold catalog mismatch');
  assert.match(manifest.generatorSourceCommit, /^[a-f0-9]{40}$/);
  assert.equal(manifest.generatorSha256, await generatorFingerprint(templateRoot), 'Scaffold generator fingerprint mismatch');
  assert.equal(manifest.node, '22.22.2');
  assert.equal(manifest.packageManager, 'pnpm@10.29.2');
  assert.deepEqual(Object.keys(manifest.locks).sort(), ['app','plugin'], 'Incomplete lock inventory');
  for (const kind of ['app', 'plugin']) {
    const record = manifest.locks[kind], pkg = expectedPackage(candidate, kind);
    assert.equal(record.file, LOCK_FILES[kind]);
    assert.equal(record.sha256, sha256(bytes[kind]), 'Scaffold lock digest mismatch: '+kind);
    assert.equal(record.dependencySha256, dependencyDigest(pkg, kind), 'Scaffold dependency digest mismatch: '+kind);
    await validateLockImporter(bytes[kind], pkg, kind, templateRoot);
  }
  return envelope;
}
