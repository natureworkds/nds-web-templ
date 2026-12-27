import { gunzipSync } from 'node:zlib';
export function inspectPackageArtifact(compressed, expectedName, expectedVersion) {
  const archive = gunzipSync(compressed),
    entries = new Map();
  for (let offset = 0; offset + 512 <= archive.length; ) {
    const header = archive.subarray(offset, offset + 512);
    if (header.every(byte => byte === 0)) break;
    const text = (start, length) => {
      const bytes = header.subarray(start, start + length);
      const end = bytes.indexOf(0);
      return bytes.subarray(0, end < 0 ? bytes.length : end).toString();
    };
    const name = text(0, 100),
      prefix = text(345, 155),
      size = parseInt(text(124, 12).trim() || '0', 8);
    if (!Number.isSafeInteger(size) || size < 0) throw new Error('Invalid npm tar header');
    const file = prefix ? prefix + '/' + name : name;
    if (file.startsWith('/') || file.split('/').includes('..') || ['1', '2'].includes(text(156, 1)))
      throw new Error('Unsafe npm tar entry');
    entries.set(file, archive.subarray(offset + 512, offset + 512 + size));
    offset += 512 + Math.ceil(size / 512) * 512;
  }
  const manifest = entries.get('package/package.json');
  if (!manifest) throw new Error('Missing npm package manifest');
  const pkg = JSON.parse(manifest.toString());
  if (pkg.name !== expectedName || pkg.version !== expectedVersion)
    throw new Error('Tarball name/version mismatch: ' + expectedName + '@' + expectedVersion);
  return { pkg, entries };
}
export function inspectArtifact(compressed, expectedVersion) {
  const { pkg, entries } = inspectPackageArtifact(compressed, 'quasar-app-extension-nds-request-api', expectedVersion);
  for (const file of [
    'src/index.js',
    'src/install.js',
    'src/uninstall.js',
    'dist/client/quasar-boot.js',
    'dist/client/quasar.d.ts',
    'dist/client/index.js',
    'dist/client/index.d.ts'
  ])
    if (!entries.has('package/' + file)) throw new Error('Incomplete AE tarball: ' + file);
  return pkg.version;
}
