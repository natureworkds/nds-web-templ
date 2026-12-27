<template>
  <ScreenShellView :mode="shellState.screenMode" :mode-switch-enabled="auth.canCapability('ui:settings')" :on-command="auth.canCapability('ai:open')?openCommand:undefined" :on-return="supportsAdmin && auth.routeAllowed(router.resolve({name:'dashboard-base'})) ? returnAdmin : undefined" @update:mode="setMode">
    <slot />
  </ScreenShellView>
</template>
<script setup lang="ts">
import { useAuthStore } from '../../stores/auth';
import { useRouter } from 'vue-router';
import { ScreenShell as ScreenShellView } from '@nds/shell/screen';
import '@nds/shell/screen.css';
import { openAiAssistant } from '../../ai/entry';
import { supportsAdmin } from '../../config/product';
import { useShellStateStore } from '../../stores/shell';
const router=useRouter(),shellState=useShellStateStore();
const auth=useAuthStore();
const setMode=(mode:Parameters<typeof shellState.setScreenMode>[0])=>{if(auth.canCapability('ui:settings'))shellState.setScreenMode(mode);};
const openCommand=()=>openAiAssistant('大屏态势分析');
const returnAdmin=()=>{void router.push({name:'dashboard-base'});};
</script>
