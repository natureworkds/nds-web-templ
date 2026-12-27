/** Only stable frontend-owned identifiers cross the authorization boundary. */
export type RouteGrant =
  | { readonly kind: 'page'; readonly pageKey: string }
  | { readonly kind: 'iframe'; readonly resourceId: string }
  | { readonly kind: 'external'; readonly linkId: string };

interface MenuMeta {
  readonly key: string;
  readonly label: string;
  readonly icon?: string;
}
export type MenuNode =
  | (MenuMeta & { readonly kind: 'group'; readonly children: readonly MenuNode[] })
  | (MenuMeta & { readonly kind: 'leaf'; readonly target: RouteGrant });

export interface AccessSnapshot {
  readonly userId: string;
  readonly tenantId?: string;
  readonly permissions: readonly string[];
  readonly menus: readonly MenuNode[];
  readonly routeGrants: readonly RouteGrant[];
  readonly revision: string;
}

export interface AuthAdapter {
  load(signal: AbortSignal): Promise<AccessSnapshot>;
  logout(): Promise<void>;
}

export type TrustedTarget =
  | (Extract<RouteGrant, { kind: 'page' }> & { readonly routeName: string; readonly pluginId?: string })
  | Exclude<RouteGrant, { kind: 'page' }>;

export interface TrustedPageRegistry {
  resolve(grant: RouteGrant): TrustedTarget | undefined;
  pageKeyForRoute(routeName: string): string | undefined;
}

export type AccessState =
  | { readonly status: 'idle' | 'loading' | 'anonymous' | 'error'; readonly epoch: number; readonly snapshot: null }
  | { readonly status: 'ready'; readonly epoch: number; readonly snapshot: AccessSnapshot };
