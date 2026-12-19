import { getInstance, init, loadRemote, registerRemotes } from '@module-federation/runtime';
import type { NdsPlugin, RemotePluginManifest } from '@nds/plugin-sdk';

async function sha256Base64(buffer: ArrayBuffer): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', buffer);
  const bytes = new Uint8Array(digest);
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return `sha256-${btoa(binary)}`;
}

export function assertAllowedOrigin(urlStr: string, allowedOrigins: string[]): URL {
  const parsed = new URL(urlStr, window.location.origin);
  if (!allowedOrigins.includes(parsed.origin)) {
    throw new Error(`Blocked remote origin: ${parsed.origin}`);
  }
  return parsed;
}

export async function verifyIntegrity(urlStr: string, expectedIntegrity: string): Promise<void> {
  const res = await fetch(urlStr, { cache: 'no-store' });
  if (!res.ok) throw new Error(`Failed to fetch remote entry (${res.status}): ${urlStr}`);
  const actual = await sha256Base64(await res.arrayBuffer());
  if (actual !== expectedIntegrity) {
    throw new Error(`Integrity mismatch for ${urlStr}: expected ${expectedIntegrity}, got ${actual}`);
  }
}

export async function loadFederatedPlugin(
  manifest: RemotePluginManifest,
  allowedOrigins: string[],
  instanceId: string
): Promise<NdsPlugin> {
  assertAllowedOrigin(manifest.entry, allowedOrigins);
  await verifyIntegrity(manifest.entry, manifest.integrity);

  const remoteName = manifest.remoteName || manifest.id.replace(/[^a-zA-Z0-9_]/g, '_');
  const exposed = manifest.exposedModule || 'plugin';
  const entryUrl = `${manifest.entry}${manifest.entry.includes('?') ? '&' : '?'}v=${encodeURIComponent(instanceId)}`;

  const mf = getInstance() ?? init({ name: 'nds_host_c_runtime', remotes: [] });
  registerRemotes(
    [{ name: remoteName, entry: entryUrl, type: 'module' }],
    { force: true }
  );
  // Ensure instance is initialized before loading remote
  void mf;

  const mod = (await loadRemote(`${remoteName}/${exposed}`)) as { default?: NdsPlugin; plugin?: NdsPlugin } | null;
  const plugin = mod?.default ?? mod?.plugin;
  if (!plugin || typeof plugin.id !== 'string') {
    throw new Error(`Remote ${remoteName}/${exposed} did not export a valid NdsPlugin`);
  }
  return plugin;
}
