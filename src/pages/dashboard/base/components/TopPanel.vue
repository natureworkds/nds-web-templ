<template>
  <section class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4" data-testid="dashboard-top-panel">
    <article
      v-for="(item, index) in cards"
      :key="item.id"
      class="metric-card"
      :class="{ 'metric-primary': index === 0 }"
      :data-testid="`kpi-card-${item.id}`"
    >
      <div class="metric-title">{{ item.title }}</div>
      <div class="metric-main">
        <div class="metric-number">{{ item.number }}</div>
        <div v-if="index === 0" :ref="el => (revenueChartRef = el as HTMLElement | null)" class="metric-chart" />
        <div v-else-if="index === 1" :ref="el => (refundChartRef = el as HTMLElement | null)" class="metric-chart" />
        <div v-else class="metric-icon"><component :is="index === 2 ? UsergroupIcon : FileIcon" size="24px" /></div>
      </div>
      <div class="metric-footer">
        <span>
          自从上周以来
          <span class="ml-1" :class="item.up ? 'trend-up' : 'trend-down'">{{ item.up ? '↑' : '↓' }} 20.5%</span>
        </span>
        <ChevronRightIcon size="16px" />
      </div>
    </article>
  </section>
</template>

<script setup lang="ts">
import { ChevronRightIcon, FileIcon, UsergroupIcon } from 'tdesign-icons-vue-next';
import { ref } from 'vue';
import { useDashboardChart } from '../use-dashboard-chart';

const cards = [
  { id: 'revenue', title: '总收入', number: '¥ 28,425.00', up: true },
  { id: 'refund', title: '总退款', number: '¥ 768.00', up: false },
  { id: 'users', title: '活跃用户（个）', number: '1126', up: true },
  { id: 'orders', title: '产生订单（个）', number: '527', up: false }
];

const revenueChartRef = ref<HTMLElement | null>(null);
const refundChartRef = ref<HTMLElement | null>(null);

useDashboardChart(revenueChartRef, () => ({
  grid: { left: 2, right: 2, top: 6, bottom: 2 },
  xAxis: { type: 'category', show: false, data: ['1', '2', '3', '4', '5', '6', '7'] },
  yAxis: { type: 'value', show: false },
  series: [
    {
      type: 'line',
      smooth: true,
      showSymbol: false,
      data: [18, 26, 22, 34, 30, 42, 38],
      lineStyle: { color: '#FFFFFF', width: 2 }
    }
  ]
}));

useDashboardChart(refundChartRef, palette => ({
  grid: { left: 2, right: 2, top: 6, bottom: 2 },
  xAxis: { type: 'category', show: false, data: ['1', '2', '3', '4', '5', '6', '7'] },
  yAxis: { type: 'value', show: false },
  series: [
    {
      type: 'bar',
      barWidth: 6,
      data: [12, 18, 10, 22, 14, 19, 11],
      itemStyle: { color: palette.primary, borderRadius: [2, 2, 0, 0] }
    }
  ]
}));
</script>

<style scoped lang="less">
.metric-card {
  box-sizing: border-box;
  height: 160px;
  min-width: 0;
  padding: 20px 24px;
  border-radius: var(--td-radius-medium);
  background: var(--td-bg-color-container);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 4px;
  container-type: inline-size;
}
.metric-title {
  font: var(--td-font-body-medium);
  color: var(--td-text-color-secondary);
}
.metric-main {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
  min-height: 56px;
}
.metric-number {
  color: var(--td-text-color-primary);
  font-size: clamp(20px, 9cqw, 28px);
  line-height: 36px;
  white-space: nowrap;
}
.metric-chart {
  width: clamp(52px, 30cqw, 120px);
  height: 56px;
  flex-shrink: 0;
}
.metric-icon {
  width: 56px;
  height: 56px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  background: var(--td-brand-color-light);
  color: var(--td-brand-color);
}
.metric-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font: var(--td-font-body-small);
  color: var(--td-text-color-placeholder);
  gap: 2px;
}
.trend-up {
  color: var(--td-success-color);
}
.trend-down {
  color: var(--td-error-color);
}
.metric-primary {
  background: var(--td-brand-color);
}
.metric-primary .metric-title,
.metric-primary .metric-number,
.metric-primary .metric-footer,
.metric-primary .trend-up {
  color: var(--td-text-color-anti);
}
</style>
