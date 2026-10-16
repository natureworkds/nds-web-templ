import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
const outputs = [
  spawnSync('git', ['diff', '--name-only', '--diff-filter=ACM', '-z'], { encoding: 'utf8' }),
  spawnSync('git', ['ls-files', '--others', '--exclude-standard', '-z'], { encoding: 'utf8' })
];
for (const output of outputs) if (output.status !== 0) throw new Error(output.stderr);
const files = [...new Set(outputs.flatMap(output => output.stdout.split('\0')).filter(Boolean))]
  .filter(file => /\.(?:[cm]?[jt]sx?|vue|json|md|ya?ml|s?css)$/u.test(file) && existsSync(file))
  .filter(
    file =>
      ![
        'src/router/elegant/routes.ts',
        'src/router/elegant/imports.ts',
        'src/router/elegant/transform.ts',
        'src/typings/elegant-router.d.ts',
        'src/typings/components.d.ts'
      ].includes(file)
  );
const cli = path.resolve('node_modules/oxfmt/bin/oxfmt');
const result = spawnSync(process.execPath, [cli, ...files], { stdio: 'inherit' });
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
