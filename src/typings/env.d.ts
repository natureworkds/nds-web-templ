/// <reference types="vite/client" />

declare namespace Env {
  interface ImportMeta {
    readonly VITE_BASE_URL?: string;
    readonly VITE_APP_TITLE?: string;
    readonly VITE_ROUTER_HISTORY_MODE?: 'history' | 'hash';
    readonly VITE_HTTP_PROXY?: 'Y' | 'N';
    readonly VITE_SERVICE_BASE_URL?: string;
    readonly VITE_OTHER_SERVICE_BASE_URL?: string;
  }
}

declare const BUILD_TIME: string;
