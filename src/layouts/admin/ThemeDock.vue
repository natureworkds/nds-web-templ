<template>
  <ThemeDock :editor-open="editorOpen" @open="emit('open')" @preview="emit('preview')" @settings="emit('settings')" @preset="emit('preset', $event)" />
</template>
<script setup lang="ts">
import { ThemeDock } from '@nds/theme-studio/dock';
import '@nds/theme-studio/dock.css';
import type { AdminThemeProfile } from '@nds/theme-core';
defineProps<{ editorOpen: boolean }>();
const emit = defineEmits<{ open: []; preview: []; settings: []; preset: [id: AdminThemeProfile['presetId']] }>();
</script>
