import { parseRuntimeConfig } from 'quasar-app-extension-nds-request-api';
import type { NdsRequestConfig } from 'quasar-app-extension-nds-request-api';
declare global {
  interface Window {
    __NDS_CFG__?: unknown;
  }
}
let config: NdsRequestConfig | undefined;
export function getRuntimeConfig(): NdsRequestConfig {
  if (!config) throw new Error('Runtime configuration has not been validated');
  return config;
}
export async function loadRuntimeConfig(): Promise<void> {
  // publicPath is build-time; config.js follows it even under a deployment subpath.
  const url = new URL('config.js', new URL(import.meta.env.BASE_URL, window.location.origin));
  await new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = url.href;
    script.addEventListener(
      'load',
      () => {
        script.remove();
        resolve();
      },
      { once: true }
    );
    script.addEventListener(
      'error',
      () => {
        script.remove();
        reject(new Error('Unable to load config.js'));
      },
      { once: true }
    );
    document.head.append(script);
  });
  config = parseRuntimeConfig(window['__NDS_CFG__']);
}
export function showConfigurationError(error: unknown): void {
  const panel = document.createElement('main');
  panel.setAttribute('role', 'alert');
  panel.dataset.testid = 'configuration-error';
  panel.style.cssText = 'max-width:48rem;margin:10vh auto;padding:2rem;font:16px/1.6 sans-serif';
  const title = document.createElement('h1');
  title.textContent = '应用配置错误';
  const message = document.createElement('p');
  message.textContent = error instanceof Error ? error.message : 'Invalid runtime configuration';
  const hint = document.createElement('p');
  hint.textContent = '请检查部署目录的 config.js 后刷新页面。';
  panel.append(title, message, hint);
  document.body.replaceChildren(panel);
}
