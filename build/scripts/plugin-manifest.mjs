import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

export function normalizeContainer(id, version) {
  const normalize = value => value.replace(/[^a-zA-Z0-9]/g, '_').replace(/^_+|_+$/g, '');
  return `${normalize(id)}__v${normalize(version)}`;
}

/** Shared build-time artifact contract. No host/runtime dependencies. */
export async function emitPluginManifest({ id, version, outDir, rawBase, requiredHostCapabilities, shells }) {
  const base = rawBase.endsWith('/') ? rawBase : rawBase + '/';
  const remoteName = normalizeContainer(id, version);
  const entry = await readFile(path.join(outDir, 'remoteEntry.js'));
  const integrity = 'sha256-' + createHash('sha256').update(entry).digest('base64');
  const assetFiles = await readdir(path.join(outDir, 'assets'), { withFileTypes: true }).catch(error => {
    if (error.code === 'ENOENT') return [];
    throw error;
  });
  // Both production Vite configurations use cssCodeSplit:false. Do not silently
  // guess cascade order if that contract ever changes.
  const styles = assetFiles.filter(file => file.isFile() && file.name.endsWith('.css'))
    .map(file => `${base}assets/${file.name}`);
  if (styles.length > 1) throw new Error('Multiple CSS bundles require an explicit build dependency order');
  const manifest = {
    id, version, sdkRange: '^3.0.0', remoteName, exposedModule: 'plugin',
    entry: base + 'remoteEntry.js', assetsBase: base, styles,
    requiredHostCapabilities, shells, integrity
  };
  await writeFile(path.join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
  return manifest;
}
