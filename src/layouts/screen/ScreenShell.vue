<template>
  <ScreenShellView :mode="shellState.screenMode" :on-command="openCommand" :on-return="supportsAdmin ? returnAdmin : undefined" @update:mode="shellState.setScreenMode">
    <slot />
  </ScreenShellView>
</template>
<script setup lang="ts">
import { useRouter } from 'vue-router';
import { ScreenShell as ScreenShellView } from '@nds/shell/screen';
import '@nds/shell/screen.css';
import { openAiAssistant } from '../../ai/entry';
import { supportsAdmin } from '../../config/product';
import { useShellStateStore } from '../../stores/shell';
const router=useRouter(),shellState=useShellStateStore();
const openCommand=()=>openAiAssistant('大屏态势分析');
const returnAdmin=()=>{void router.push({name:'dashboard-base'});};
</script>
