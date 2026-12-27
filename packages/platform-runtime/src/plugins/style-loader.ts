import type { RemotePluginManifest } from '@nds/plugin-sdk';
import { assertAllowedRemoteOrigin } from './remote-loader.js';

export async function mountPluginStyles(
  manifest: RemotePluginManifest,
  instanceId: string,
  allowedOrigins: readonly string[]
): Promise<HTMLLinkElement[]> {
  const created: HTMLLinkElement[] = [];
  try {
    for (const href of manifest.styles ?? []) {
      assertAllowedRemoteOrigin(href, allowedOrigins);
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = `${href}${href.includes('?') ? '&' : '?'}v=${encodeURIComponent(instanceId)}`;
      link.dataset.ndsPluginId = manifest.id;
      link.dataset.ndsInstanceId = instanceId;
      created.push(link);
      await new Promise<void>((resolve, reject) => {
        link.onload = () => resolve();
        link.onerror = () => reject(new Error(`Failed to load plugin style: ${href}`));
        document.head.appendChild(link);
      });
    }
    return created;
  } catch (error) {
    created.forEach(link => link.remove());
    throw error;
  }
}
