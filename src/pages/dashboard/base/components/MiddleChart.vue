<template>
  <section class="grid grid-cols-1 xl:grid-cols-12 gap-4 chart-row" data-testid="dashboard-middle-chart">
    <!-- Left 9/12: Statistical line/area chart -->
    <t-card class="xl:col-span-9 chart-card" title="统计数据" subtitle="（万元）" :bordered="false">
      <template #actions>
        <t-date-range-picker
          v-model="range"
          size="medium"
          :presets="DEMO_PRESETS"
          :disable-date="DEMO_DATE_LIMIT"
          data-testid="dashboard-stat-range"
        />
      </template>
      <div ref="trendChartRef" class="w-full chart-container" />
    </t-card>

    <!-- Right 3/12: Sales channel donut chart -->
    <t-card class="xl:col-span-3 chart-card" title="销售渠道" subtitle="2026-12" :bordered="false">
      <div ref="channelChartRef" class="w-full chart-container" />
    </t-card>
  </section>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import type { DateRangeValue } from 'tdesign-vue-next';
import { DEMO_DATE_LIMIT, DEMO_PRESETS, DEMO_WEEK, demoDays, demoValue } from '../demo-date-range';
import { useDashboardChart } from '../use-dashboard-chart';

const range = ref<DateRangeValue>([...DEMO_WEEK]);
const trendChartRef = ref<HTMLElement | null>(null);
const channelChartRef = ref<HTMLElement | null>(null);

useDashboardChart(
  trendChartRef,
  palette => {
    const labels = demoDays(range.value);
    const currentData = labels.map(day => demoValue(day, 120, 220));
    const prevData = labels.map(day => demoValue(day, 90, 180));

    return {
      color: palette.series,
      tooltip: {
        trigger: 'axis',
        backgroundColor: palette.tooltipBg,
        borderColor: palette.tooltipBorder,
        textStyle: { color: palette.textPrimary }
      },
      legend: {
        bottom: 0,
        textStyle: { color: palette.textSecondary }
      },
      grid: { left: 16, right: 20, top: 20, bottom: 36, containLabel: true },
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: labels,
        axisLabel: { color: palette.textSecondary }
      },
      yAxis: {
        type: 'value',
        axisLabel: { color: palette.textSecondary },
        splitLine: { lineStyle: { color: palette.splitLine, type: 'dashed' } }
      },
      series: [
        {
          name: '当前时段',
          type: 'line',
          smooth: true,
          data: currentData,
          areaStyle: { opacity: 0.14 }
        },
        {
          name: '上一时段',
          type: 'line',
          smooth: true,
          data: prevData,
          lineStyle: { type: 'dashed' }
        }
      ]
    };
  },
  [() => range.value]
);

useDashboardChart(channelChartRef, palette => ({
  color: palette.series,
  tooltip: {
    trigger: 'item',
    backgroundColor: palette.tooltipBg,
    borderColor: palette.tooltipBorder,
    textStyle: { color: palette.textPrimary }
  },
  legend: {
    bottom: 0,
    textStyle: { color: palette.textSecondary }
  },
  series: [
    {
      name: '销售渠道',
      type: 'pie',
      radius: ['52%', '74%'],
      center: ['50%', '44%'],
      label: { show: false },
      data: [
        { value: 1048, name: '线上渠道' },
        { value: 735, name: '门店自营' },
        { value: 420, name: '企业大客户' }
      ]
    }
  ]
}));
</script>

<style scoped lang="less">
.chart-row {
  grid-auto-rows: clamp(363px, calc(21cqw + 119px), 464px);
}
.chart-container {
  height: clamp(253px, calc(21cqw + 9px), 354px);
}
</style>
