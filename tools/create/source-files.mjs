import { execFileSync } from 'node:child_process';
import { copyFile, lstat, mkdir, realpath } from 'node:fs/promises';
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

export async function copySourceFiles(templateRoot, target, files) {
  const source = await realpath(templateRoot);
  for (const file of files) {
    if (path.isAbsolute(file) || file.split('/').includes('..') || file.includes('\\')) throw new Error('Unsafe source path: ' + file);
    const src = path.join(templateRoot, file);
    const dest = path.join(target, file);
    if (path.relative(path.join(source, file), await realpath(src)) !== '' || !(await lstat(src)).isFile()) throw new Error('Template source must be a regular file: ' + file);
    await mkdir(path.dirname(dest), { recursive: true });
    await copyFile(src, dest);
  }
  return files.length;
}
