import { lstat, realpath, readdir } from 'node:fs/promises';
import path from 'node:path';
export async function verifyTarget(target, source) {
  let existing = target;
  const missing = [];
  let stat;
  for (;;) {
    try {
      stat = await lstat(existing);
      break;
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
      const parent = path.dirname(existing);
      if (parent === existing) throw error;
      missing.unshift(path.basename(existing));
      existing = parent;
    }
  }
  if (existing === target && stat.isSymbolicLink()) throw new Error('Use a real output directory, not a symlink');
  if (!stat.isDirectory()) throw new Error('Output parent must be a directory');
  const canonical = path.join(await realpath(existing), ...missing);
  const sourcePath = await realpath(source);
  if (
    canonical === sourcePath ||
    canonical.startsWith(sourcePath + path.sep) ||
    sourcePath.startsWith(canonical + path.sep)
  )
    throw new Error('Output must be outside the template repository');
  if (existing === target && (await readdir(target)).length)
    throw new Error('Target is not empty; choose a new directory');
  return canonical;
}
