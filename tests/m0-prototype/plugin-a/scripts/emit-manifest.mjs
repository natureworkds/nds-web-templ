import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const version = process.env.M0_PLUGIN_VERSION || '1.0.0';
const variant = process.env.M0_PLUGIN_VARIANT || 'normal';
const outName =
  variant === 'conflict' ? 'plugin-a-conflict' : `plugin-a-v${version.replace(/\./g, '')}`;
const outDir = path.resolve('dist', outName);
const base = `http://127.0.0.1:19531/${outName}/`;

const entryPath = path.join(outDir, 'remoteEntry.js');
const entryBuf = await readFile(entryPath);
const integrity = `sha256-${createHash('sha256').update(entryBuf).digest('base64')}`;

const assetsDir = path.join(outDir, 'assets');
const assetFiles = await readdir(assetsDir).catch(() => []);
const cssFiles = assetFiles.filter(f => f.endsWith('.css')).map(f => `${base}assets/${f}`);

const manifest = {
  id: 'nds-plugin-map',
  version,
  sdkRange: '^3.0.0-m0.1',
  remoteName: `nds_plugin_map__v${version.replace(/[^a-zA-Z0-9]/g, '_')}`,
  exposedModule: 'plugin',
  entry: `${base}remoteEntry.js`,
  assetsBase: base,
  styles: cssFiles,
  requiredHostCapabilities: ['canvas-webgl', 'web-worker'],
  shells: ['admin', 'screen'],
  integrity
};

await writeFile(path.join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
console.log(`Emitted ${outName}/manifest.json (${integrity})`);
