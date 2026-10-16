<script lang="ts" setup>
import { useBoolean } from '@nds/hooks';
import { defineAsyncComponent } from 'vue';
import { $t } from '@/locales';
const SearchModal = defineAsyncComponent(() => import('./components/search-modal.vue'));

defineOptions({ name: 'GlobalSearch' });

const { bool: show, toggle } = useBoolean();
</script>

<template>
  <ButtonIcon :aria-label="$t('common.search')" :tooltip-content="$t('common.search')" @click="toggle">
    <icon-uil-search />
  </ButtonIcon>
  <SearchModal v-if="show" v-model:show="show" />
</template>

<style lang="scss" scoped></style>
