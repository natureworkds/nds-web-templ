import type { RemotePluginManifest } from '@nds/plugin-sdk';
import { assertAllowedRemoteOrigin } from './remote-loader.js';

export async function mountPluginStyles(
  manifest: RemotePluginManifest,
  instanceId: string,
  allowedOrigins: readonly string[],
  signal?:AbortSignal
): Promise<HTMLLinkElement[]> {
  const created: HTMLLinkElement[] = [];
  try {
    for (const href of manifest.styles ?? []) {
      signal?.throwIfAborted();
      assertAllowedRemoteOrigin(href, allowedOrigins);
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = `${href}${href.includes('?') ? '&' : '?'}v=${encodeURIComponent(instanceId)}`;
      link.dataset.ndsPluginId = manifest.id;
      link.dataset.ndsInstanceId = instanceId;
      created.push(link);
      await new Promise<void>((resolve, reject) => {
        const cleanup=()=>signal?.removeEventListener('abort',abort);
        const abort=()=>{cleanup();reject(new Error('Plugin style authorization revoked'));};
        link.onload = () => {cleanup();resolve();};
        link.onerror = () => {cleanup();reject(new Error(`Failed to load plugin style: ${href}`));};
        signal?.addEventListener('abort',abort,{once:true});
        document.head.appendChild(link);
      });
    }
    return created;
  } catch (error) {
    created.forEach(link => link.remove());
    throw error;
  }
}
