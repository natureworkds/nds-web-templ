import { lstat, realpath, readdir, mkdir, mkdtemp, rename, rmdir, rm, chmod } from 'node:fs/promises';
import path from 'node:path';

const inside = (parent, child) => {
  const rel = path.relative(parent, child);
  return rel === '' || (!path.isAbsolute(rel) && rel !== '..' && !rel.startsWith('..' + path.sep));
};

export async function verifyTarget(target, source) {
  let existing = path.resolve(target);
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
  if (stat.isSymbolicLink()) throw new Error('Use a real output directory, not a symlink or junction');
  if (!stat.isDirectory()) throw new Error('Output parent must be a directory');
  const canonical = path.join(await realpath(existing), ...missing);
  const sourcePath = await realpath(source);
  if (inside(sourcePath, canonical) || inside(canonical, sourcePath))
    throw new Error('Output must be outside the template repository');
  if (!missing.length && (await readdir(canonical)).length)
    throw new Error('Target is not empty; choose a new directory');
  return canonical;
}

/** Build off-target and publish only after all source generation succeeds. */
export async function withScaffoldTarget(root, source, write) {
  const parent = path.dirname(root);
  await mkdir(parent, { recursive: true });
  if (await verifyTarget(root, source) !== root) throw new Error('Output path changed');
  const stage = await mkdtemp(path.join(parent, '.nds-create-'));
  let removedEmpty = false;
  try {
    const result = await write(stage);
    if (await verifyTarget(root, source) !== root) throw new Error('Output path changed');
    const existingMode = await lstat(root).then(stat => stat.mode & 0o777).catch(error => {
      if (error.code !== 'ENOENT') throw error;
      return 0o777 & ~process.umask();
    });
    await chmod(stage, existingMode);
    try {
      // rmdir is atomic and refuses non-empty paths; never remove a tree.
      await rmdir(root);
      removedEmpty = true;
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
    await rename(stage, root);
    removedEmpty = false;
    return { ...result, root };
  } finally {
    if (removedEmpty) await mkdir(root).catch(error => {
      if (error.code !== 'EEXIST') throw error;
    });
    await rm(stage, { recursive: true, force: true });
  }
}
