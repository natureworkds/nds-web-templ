import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { emitPluginManifest, normalizeContainer } from '../build/scripts/plugin-manifest.mjs';

test('artifact emitter preserves SDK identity, entry integrity, capabilities and actual styles', async () => {
  const outDir = await mkdtemp(path.join(os.tmpdir(), 'nds-manifest-'));
  try {
    const bytes = Buffer.from('export default {}');
    await writeFile(path.join(outDir, 'remoteEntry.js'), bytes);
    const descriptor = { id: 'sample-gis', version: '1.2.0-rc.1', outDir,
      rawBase: './', requiredHostCapabilities: ['canvas-webgl'], shells: ['screen'] };
    const empty = await emitPluginManifest(descriptor);
    assert.equal(empty.remoteName, 'sample_gis__v1_2_0_rc_1');
    assert.equal(empty.remoteName, normalizeContainer(descriptor.id, descriptor.version));
    assert.equal(empty.entry, './remoteEntry.js');
    assert.equal(empty.integrity, 'sha256-' + createHash('sha256').update(bytes).digest('base64'));
    assert.deepEqual(empty.styles, []);
    assert.deepEqual(empty.requiredHostCapabilities, descriptor.requiredHostCapabilities);
    assert.deepEqual(empty.shells, descriptor.shells);
    await mkdir(path.join(outDir, 'assets'));
    await writeFile(path.join(outDir, 'assets', 'view.css'), 'body {}');
    await writeFile(path.join(outDir, 'assets', 'icon.svg'), '<svg/>');
    const styled = await emitPluginManifest({ ...descriptor, rawBase: 'https://example.test/remote' });
    assert.deepEqual(styled.styles, ['https://example.test/remote/assets/view.css']);
    assert.equal(styled.entry, 'https://example.test/remote/remoteEntry.js');
    assert.deepEqual(JSON.parse(await readFile(path.join(outDir, 'manifest.json'), 'utf8')), styled);
    await writeFile(path.join(outDir, 'assets', 'unexpected.css'), 'body {}');
    await assert.rejects(emitPluginManifest(descriptor), /explicit build dependency order/);
    await rm(path.join(outDir, 'remoteEntry.js'));
    await assert.rejects(emitPluginManifest(descriptor), /ENOENT/);
  } finally {
    await rm(outDir, { recursive: true, force: true });
  }
});
