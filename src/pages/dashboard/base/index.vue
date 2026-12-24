<template>
  <div class="flex flex-col gap-4 dashboard-base" data-testid="dashboard-base-page">
    <TopPanel />
    <MiddleChart />
    <RankList />
    <OutputOverview />
  </div>
</template>

<script setup lang="ts">
import MiddleChart from './components/MiddleChart.vue';
import OutputOverview from './components/OutputOverview.vue';
import RankList from './components/RankList.vue';
import TopPanel from './components/TopPanel.vue';
</script>

<style scoped lang="less">
.dashboard-base {
  container-type: inline-size;
}
</style>
