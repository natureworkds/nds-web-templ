import { spawnSync } from 'node:child_process';
import path from 'node:path';
const selected = process.argv[2] ?? 'naive';
if (!['naive', 'antd'].includes(selected)) throw new Error('Unsupported UI_LIB: ' + selected);
const mode = process.argv[3] ?? 'test';
if (!['test', 'build', 'dev'].includes(mode)) throw new Error('Unsupported UI command: ' + mode);
const cli = mode === 'test' ? 'node_modules/@playwright/test/cli.js' : 'node_modules/@quasar/app-vite/bin/quasar.js';
const extra = process.argv.slice(4);
const base = extra.find(value => value.startsWith('--base='))?.slice(7);
const url = extra.find(value => value.startsWith('--url='))?.slice(6);
if (url && !['http:', 'https:'].includes(new URL(url).protocol)) throw new Error('Invalid test URL');
if (base && (!base.startsWith('/') || !base.endsWith('/') || base.includes('..')))
  throw new Error('Invalid build base');
const result = spawnSync(
  process.execPath,
  [path.resolve(cli), mode, ...extra.filter(value => !value.startsWith('--base=') && !value.startsWith('--url='))],
  {
    stdio: 'inherit',
    env: {
      ...process.env,
      UI_LIB: selected,
      ...(base ? { VITE_BASE_URL: base } : {}),
      ...(url ? { NDS_TEST_URL: url } : {})
    }
  }
);
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
