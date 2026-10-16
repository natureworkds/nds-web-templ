export {};

declare global {
  export interface Window {
    /** NProgress instance */
    NProgress?: import('nprogress').NProgress;
    /** Loading bar instance */
    $loadingBar?: import('../ui-libs/types').UiLoadingBarApi;
    /** Dialog instance */
    $dialog?: import('../ui-libs/types').UiDialogApi;
    /** Message instance */
    $message?: import('../ui-libs/types').UiMessageApi;
    /** Notification instance */
    $notification?: import('../ui-libs/types').UiNotificationApi;
    /** Content loading */
    $loading?: {
      loading: import('vue').Ref<boolean>;
      description: import('vue').Ref<string>;
      startLoading: (description?: string) => void;
      endLoading: () => void;
    };
  }

  /** Build time of the project */
  export const BUILD_TIME: string;
}
