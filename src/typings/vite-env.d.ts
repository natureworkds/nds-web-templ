declare namespace Env {
  type RouterHistoryMode = 'hash' | 'history' | 'memory';
  interface ImportMeta extends ImportMetaEnv {
    readonly VITE_BASE_URL: string;
    readonly VITE_APP_TITLE: string;
    readonly VITE_APP_DESC: string;
    readonly VITE_ROUTER_HISTORY_MODE?: RouterHistoryMode;
    readonly VITE_ICON_PREFIX: 'icon';
    readonly VITE_ICON_LOCAL_PREFIX: 'icon-local';
    readonly VITE_ROUTE_HOME: import('@elegant-router/types').LastLevelRouteKey;
    readonly VITE_MENU_ICON: string;
    readonly VITE_HTTP_PROXY?: CommonType.YesOrNo;
    readonly VITE_SOURCE_MAP?: CommonType.YesOrNo;
    readonly VITE_STORAGE_PREFIX?: string;
    readonly VITE_ICONIFY_URL?: string;
    readonly VITE_AUTOMATICALLY_DETECT_UPDATE?: CommonType.YesOrNo;
    readonly VITE_WATERMARK?: CommonType.YesOrNo;
    readonly VITE_PROXY_LOG?: CommonType.YesOrNo;
    /** Only development proxy configuration. */
    readonly VITE_SERVICE_BASE_URL: string;
    readonly VITE_OTHER_SERVICE_BASE_URL: string;
    readonly VITE_APP_BASE_API: string;
  }
}
interface ImportMeta {
  readonly env: Env.ImportMeta;
}
