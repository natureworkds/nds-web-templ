import { getInstance, init, loadRemote, registerRemotes } from '@module-federation/runtime';
import { normalizeRemoteContainerName, type NdsPlugin, type RemotePluginManifest } from '@nds/plugin-sdk';

async function sha256Base64(buffer: ArrayBuffer): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', buffer);
  const bytes = new Uint8Array(digest);
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return `sha256-${btoa(binary)}`;
}

export function assertAllowedRemoteOrigin(urlStr: string, allowedOrigins: readonly string[]): URL {
  const parsed = new URL(urlStr, window.location.origin);
  if (allowedOrigins.length > 0 && !allowedOrigins.includes(parsed.origin)) {
    throw new Error(`Blocked remote origin: ${parsed.origin}`);
  }
  return parsed;
}

export async function verifyRemoteIntegrity(urlStr: string, expectedIntegrity: string): Promise<void> {
  const res = await fetch(urlStr, { cache: 'no-store' });
  if (!res.ok) throw new Error(`Failed to fetch remote entry (${res.status}): ${urlStr}`);
  const actual = await sha256Base64(await res.arrayBuffer());
  if (actual !== expectedIntegrity) {
    throw new Error(`Integrity mismatch for ${urlStr}: expected ${expectedIntegrity}, got ${actual}`);
  }
}

export async function loadFederatedRemotePlugin(
  manifest: RemotePluginManifest,
  allowedOrigins: readonly string[],
  instanceId: string
): Promise<NdsPlugin> {
  assertAllowedRemoteOrigin(manifest.entry, allowedOrigins);
  await verifyRemoteIntegrity(manifest.entry, manifest.integrity);

  const remoteName = manifest.remoteName || normalizeRemoteContainerName(manifest.id, manifest.version);
  const exposed = manifest.exposedModule || 'plugin';
  // 使用稳定版本化 entry URL，避免随机 query 触发浏览器 ESM Module Map 永久驻留泄漏（R11）
  const entryUrl = manifest.entry;
  void instanceId;

  const mf = getInstance() ?? init({ name: 'nds_host_runtime', remotes: [] });
  registerRemotes([{ name: remoteName, entry: entryUrl, type: 'module' }], { force: true });
  void mf;

  const mod = (await loadRemote(`${remoteName}/${exposed}`)) as { default?: NdsPlugin; plugin?: NdsPlugin } | null;
  const plugin = mod?.default ?? mod?.plugin;
  if (!plugin || typeof plugin.id !== 'string') {
    throw new Error(`Remote ${remoteName}/${exposed} did not export a valid NdsPlugin`);
  }
  return plugin;
}
