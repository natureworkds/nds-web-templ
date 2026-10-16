<script setup lang="ts">
import { createTextVNode, defineComponent, onUnmounted } from 'vue';
import { useDialog, useLoadingBar, useMessage, useNotification } from 'virtual:ui-adapter';
import useContentLoading from '@/hooks/common/loading';

defineOptions({
  name: 'AppProvider'
});

const contentLoading = useContentLoading();

const ContextHolder = defineComponent({
  name: 'ContextHolder',
  setup() {
    function register() {
      const loadingBar = useLoadingBar();
      const dialog = useDialog();
      const message = useMessage();
      const notification = useNotification();
      window.$loadingBar = loadingBar;
      window.$dialog = dialog;
      window.$message = message;
      window.$notification = notification;
      window.$loading = contentLoading;
      onUnmounted(() => {
        if (window.$loadingBar === loadingBar) delete window.$loadingBar;
        if (window.$dialog === dialog) delete window.$dialog;
        if (window.$message === message) delete window.$message;
        if (window.$notification === notification) delete window.$notification;
        if (window.$loading === contentLoading) delete window.$loading;
      });
    }

    register();

    return () => createTextVNode();
  }
});
</script>

<template>
  <NSpin
    class="h-full"
    :size="52"
    content-class="h-full"
    :show="contentLoading.loading.value"
    :description="contentLoading.description.value"
  >
    <NLoadingBarProvider>
      <NDialogProvider>
        <NNotificationProvider>
          <NMessageProvider>
            <ContextHolder />
            <slot></slot>
          </NMessageProvider>
        </NNotificationProvider>
      </NDialogProvider>
    </NLoadingBarProvider>
  </NSpin>
</template>

<style scoped>
:deep(.n-spin-description) {
  margin-top: 24px;
  font-size: 16px;
}
</style>
