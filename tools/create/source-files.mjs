import { execFileSync } from 'node:child_process';
import { readFile, writeFile, lstat, mkdir, realpath } from 'node:fs/promises';
import path from 'node:path';

/** Only tracked template source is eligible. Worktree file contents may be edited,
 * but ignored/untracked files, private configuration and build caches never travel. */
export function sourceFiles(templateRoot) {
  const tracked = execFileSync('git', ['ls-files', '-z', '--', 'build', 'src'], {
    cwd: templateRoot, encoding: 'utf8'
  }).split('\0').filter(Boolean).sort();
  if (!tracked.length) throw new Error('Use an NDS template Git checkout with tracked source');
  return tracked.filter(file => !/(^|\/)(?:\.env(?:\.[^/]+)?|\.npmrc|node_modules|dist|\.git)(?:\/|$)/u.test(file));
}

// Quasar's unplugin writes a product-specific declaration during build/dev.
// It is a generated output, not an authored scaffold input. Use the reviewed
// tracked declaration consistently, regardless of the last locally built product.
const INDEX_GENERATED_FILES = new Set(['src/typings/components.d.ts']);

export async function readSourceInput(templateRoot, file) {
  if (path.isAbsolute(file) || file.split('/').includes('..') || file.includes('\\')) throw new Error('Unsafe source path: ' + file);
  const source = await realpath(templateRoot);
  if (INDEX_GENERATED_FILES.has(file)) {
    return {bytes:execFileSync('git',['show',':'+file],{cwd:source}),mode:0o644};
  }
  const src = path.join(source, file);
  const stat = await lstat(src);
  if (path.relative(src, await realpath(src)) !== '' || !stat.isFile()) throw new Error('Template source must be a regular file: ' + file);
  return {bytes:await readFile(src),mode:stat.mode&0o777};
}

export async function copySourceFiles(templateRoot, target, files) {
  for (const file of files) {
    const {bytes,mode}=await readSourceInput(templateRoot,file);
    const dest = path.join(target, file);
    await mkdir(path.dirname(dest), { recursive: true });
    await writeFile(dest, bytes, {mode,flag:'wx'});
  }
  return files.length;
}
