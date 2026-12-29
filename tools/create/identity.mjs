export const reservedPluginIds = new Set(['demo-map', 'demo-dispatch', 'dashboard', 'workspace', 'screen', '_nds']);
const reservedDeviceNames = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i;
export function validSlug(id) {
  return typeof id === 'string' && id.length <= 80 &&
    /^[a-z0-9][a-z0-9-]*$/u.test(id) && !reservedDeviceNames.test(id);
}
export function assertPluginId(id) {
  if (!validSlug(id) || reservedPluginIds.has(id))
    throw new Error('Invalid or reserved plugin id');
}
export function assertTitle(title) {
  if (typeof title !== 'string' || !title.trim() || title.length > 100 || /[\u0000-\u001f\u007f]/u.test(title))
    throw new Error('Plugin title must be nonempty single-line text, up to 100 characters');
}
export function normalizeBasePath(raw = '/') {
  if (raw === '/') return '/';
  if (typeof raw !== 'string' || !raw.startsWith('/') || raw.startsWith('//') ||
      /[?#\\\s\u0000-\u001f\u007f]/u.test(raw))
    throw new Error('Invalid absolute deployment base path');
  const segments = raw.slice(1).replace(/\/$/u, '').split('/');
  for (const segment of segments) {
    let decoded;
    try { decoded = decodeURIComponent(segment); } catch { throw new Error('Invalid deployment base encoding'); }
    if (!decoded || decoded === '.' || decoded === '..' || /[/?#\\\s\u0000-\u001f\u007f]/u.test(decoded))
      throw new Error('Invalid deployment base segment');
  }
  return raw.endsWith('/') ? raw : raw + '/';
}
