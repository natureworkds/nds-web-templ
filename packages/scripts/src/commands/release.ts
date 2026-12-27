/** Keep the legacy CLI command fail-closed while package release is migrated. */
export async function release(_execute?: string, _push?: boolean): Promise<never> {
  throw new Error('Legacy monorepo-wide release is disabled. Use the reviewed package-specific release plan.');
}
