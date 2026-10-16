/** 只接受可导航的 HTTP(S) URL；相对 URL 按宿主 origin 解析。 */
export function resolveIframeUrl(value: string, base: string): string | null {
  try {
    const url = new URL(value, base);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) return null;
    return url.href;
  } catch {
    return null;
  }
}
