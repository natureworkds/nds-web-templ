import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { emitPluginManifest } from './plugin-manifest.mjs';

const pluginId = process.env.NDS_PLUGIN_ID || 'demo-map';
const pluginVersion = process.env.NDS_PLUGIN_VERSION || '3.0.0';
const rawBase = process.env.NDS_PLUGIN_BASE || 'http://127.0.0.1:19541/';

const outDir = path.resolve('dist/plugin');
const manifest = await emitPluginManifest({
  id: pluginId, version: pluginVersion, outDir, rawBase,
  requiredHostCapabilities: ['canvas-webgl'],
  shells: ['admin', 'screen'],
});
console.log(`Emitted dist/plugin/manifest.json (${manifest.remoteName}, ${manifest.integrity})`);
