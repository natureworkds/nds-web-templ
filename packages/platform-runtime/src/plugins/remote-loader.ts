import { getInstance, init, loadRemote, registerRemotes } from '@module-federation/runtime';
import {
  normalizeRemoteContainerName,
  SDK_RUNTIME_IDENTITY,
  type NdsPlugin,
  type RemotePluginManifest
} from '@nds/plugin-sdk';
import { satisfiesSemver } from './semver.js';

async function sha256Base64(buffer: ArrayBuffer): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', buffer);
  const bytes = new Uint8Array(digest);
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return `sha256-${btoa(binary)}`;
}

/** Fail-closed 来源白名单校验：未配置任何允许来源时默认拒绝远程加载 */
export function assertAllowedRemoteOrigin(urlStr: string, allowedOrigins: readonly string[]): URL {
  if (!allowedOrigins || allowedOrigins.length === 0) {
    throw new Error('Remote plugin loading blocked: allowedPluginOrigins is empty (fail-closed)');
  }
  const base = typeof window !== 'undefined' ? window.location.origin : undefined;
  const parsed = new URL(urlStr, base);
  if (!allowedOrigins.includes(parsed.origin)) {
    throw new Error(`Blocked remote origin: ${parsed.origin}`);
  }
  return parsed;
}

export function resolveRemoteManifestUrls(manifest: RemotePluginManifest, manifestUrl: string): RemotePluginManifest {
  // Relative deployment URLs are anchored to the fetched manifest, never the host route.
  const resolve = (value: string) => new URL(value, manifestUrl).href;
  return {
    ...manifest,
    entry: manifest.entry ? resolve(manifest.entry) : manifest.entry,
    styles: manifest.styles?.map(resolve),
    assetsBase: manifest.assetsBase ? resolve(manifest.assetsBase) : manifest.assetsBase
  };
}

export function validateRemoteManifestMeta(
  manifest: RemotePluginManifest,
  allowedOrigins: readonly string[],
  hostCapabilities: readonly string[]
): void {
  if (!manifest?.id || !manifest?.version || !manifest?.entry || !manifest?.sdkRange || !manifest?.integrity) {
    throw new Error('Invalid remote plugin manifest: missing required fields');
  }
  assertAllowedRemoteOrigin(manifest.entry, allowedOrigins);
  if (manifest.assetsBase) assertAllowedRemoteOrigin(manifest.assetsBase, allowedOrigins);
  for (const styleUrl of manifest.styles ?? []) {
    assertAllowedRemoteOrigin(styleUrl, allowedOrigins);
  }
  if (!satisfiesSemver(SDK_RUNTIME_IDENTITY.sdkVersion, manifest.sdkRange)) {
    throw new Error(
      `Incompatible sdkRange "${manifest.sdkRange}" for host SDK ${SDK_RUNTIME_IDENTITY.sdkVersion}`
    );
  }
  for (const cap of manifest.requiredHostCapabilities ?? []) {
    if (!hostCapabilities.includes(cap)) {
      throw new Error(`Missing required host capability: "${cap}"`);
    }
  }
}

export async function verifyRemoteIntegrity(urlStr: string, expectedIntegrity: string, signal?:AbortSignal): Promise<void> {
  const res = await fetch(urlStr, { cache: 'no-store', redirect: 'error', signal });
  if (!res.ok) throw new Error(`Failed to fetch remote entry (${res.status}): ${urlStr}`);
  const actual = await sha256Base64(await res.arrayBuffer());
  if (actual !== expectedIntegrity) {
    throw new Error(`Integrity mismatch for ${urlStr}: expected ${expectedIntegrity}, got ${actual}`);
  }
}

export async function loadFederatedRemotePlugin(
  manifest: RemotePluginManifest,
  allowedOrigins: readonly string[],
  hostCapabilities: readonly string[],
  admission?:{signal?:AbortSignal;check:()=>void}
): Promise<NdsPlugin> {
  validateRemoteManifestMeta(manifest, allowedOrigins, hostCapabilities);
  await verifyRemoteIntegrity(manifest.entry, manifest.integrity,admission?.signal);
  admission?.check();

  const remoteName = manifest.remoteName || normalizeRemoteContainerName(manifest.id, manifest.version);
  const exposed = manifest.exposedModule || 'plugin';
  // 使用稳定版本化 entry URL，避免随机 query 触发浏览器 ESM Module Map 永久驻留泄漏（R11）
  const entryUrl = manifest.entry;

  const mf = getInstance() ?? init({ name: 'nds_host_runtime', remotes: [] });
  registerRemotes([{ name: remoteName, entry: entryUrl, type: 'module' }], { force: true });
  void mf;

  const mod = (await loadRemote(`${remoteName}/${exposed}`)) as { default?: NdsPlugin; plugin?: NdsPlugin } | null;
  admission?.check();
  const plugin = mod?.default ?? mod?.plugin;
  if (!plugin || typeof plugin.id !== 'string') {
    throw new Error(`Remote ${remoteName}/${exposed} did not export a valid NdsPlugin`);
  }
  if (plugin.id !== manifest.id || plugin.version !== manifest.version) {
    throw new Error(
      `Remote plugin identity mismatch: manifest=${manifest.id}@${manifest.version}, exported=${plugin.id}@${plugin.version}`
    );
  }
  return plugin;
}
