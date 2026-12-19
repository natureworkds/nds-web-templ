import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const outName = 'plugin-b-v100';
const outDir = path.resolve('dist', outName);
const base = `http://127.0.0.1:19531/${outName}/`;

const entryBuf = await readFile(path.join(outDir, 'remoteEntry.js'));
const integrity = `sha256-${createHash('sha256').update(entryBuf).digest('base64')}`;

const manifest = {
  id: 'nds-plugin-dispatch',
  version: '1.0.0',
  sdkRange: '^3.0.0-m0.1',
  remoteName: 'nds_plugin_dispatch__v1_0_0',
  exposedModule: 'plugin',
  entry: `${base}remoteEntry.js`,
  assetsBase: base,
  styles: [],
  requiredHostCapabilities: [],
  shells: ['admin'],
  integrity
};

await writeFile(path.join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
console.log(`Emitted ${outName}/manifest.json (${integrity})`);
