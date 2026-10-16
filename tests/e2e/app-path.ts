/** Keep the same contract suite usable at root and generated deployment bases. */
export function appPath(route: string): string {
  const base = new URL(process.env.NDS_TEST_URL ?? 'http://127.0.0.1:9527/').pathname.replace(/\/?$/, '/');
  return base + route.replace(/^\//, '');
}
