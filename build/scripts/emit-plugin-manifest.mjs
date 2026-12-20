import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const pluginId = process.env.NDS_PLUGIN_ID || 'nds-demo-bundle';
const pluginVersion = process.env.NDS_PLUGIN_VERSION || '3.0.0';
const rawBase = process.env.NDS_PLUGIN_BASE || 'http://127.0.0.1:19541/';
const base = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;
const normId = pluginId.replace(/[^a-zA-Z0-9]/g, '_').replace(/^_+|_+$/g, '');
const normVer = pluginVersion.replace(/[^a-zA-Z0-9]/g, '_').replace(/^_+|_+$/g, '');
const remoteName = `${normId}__v${normVer}`;

const outDir = path.resolve('dist/plugin');
const entryBuf = await readFile(path.join(outDir, 'remoteEntry.js'));
const integrity = `sha256-${createHash('sha256').update(entryBuf).digest('base64')}`;

const assetsDir = path.join(outDir, 'assets');
const assetFiles = await readdir(assetsDir).catch(() => []);
const styles = assetFiles.filter(f => f.endsWith('.css')).map(f => `${base}assets/${f}`);

const manifest = {
  id: pluginId,
  version: pluginVersion,
  sdkRange: '^3.0.0',
  remoteName,
  exposedModule: 'plugin',
  entry: `${base}remoteEntry.js`,
  assetsBase: base,
  styles,
  requiredHostCapabilities: ['canvas-webgl'],
  shells: ['admin', 'screen'],
  integrity
};

await writeFile(path.join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
console.log(`Emitted dist/plugin/manifest.json (${remoteName}, ${integrity})`);
