<template>
  <section class="grid grid-cols-1 xl:grid-cols-12 gap-4" data-testid="dashboard-middle-chart">
    <!-- Left 9/12: Statistical line/area chart -->
    <t-card
      class="xl:col-span-9"
      title="统计数据"
      subtitle="（万元）"
      :bordered="false"
    >
      <template #actions>
        <t-radio-group v-model="range" variant="default-filled" size="small">
          <t-radio-button value="week">近 7 天</t-radio-button>
          <t-radio-button value="month">近 30 天</t-radio-button>
        </t-radio-group>
      </template>
      <div ref="trendChartRef" class="w-full h-[260px]" />
    </t-card>

    <!-- Right 3/12: Sales channel donut chart -->
    <t-card
      class="xl:col-span-3"
      title="销售渠道"
      subtitle="2026-12"
      :bordered="false"
    >
      <div ref="channelChartRef" class="w-full h-[260px]" />
    </t-card>
  </section>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useDashboardChart } from '../use-dashboard-chart';

const range = ref<'week' | 'month'>('week');
const trendChartRef = ref<HTMLElement | null>(null);
const channelChartRef = ref<HTMLElement | null>(null);

useDashboardChart(
  trendChartRef,
  palette => {
    const isWeek = range.value === 'week';
    const labels = isWeek
      ? ['周一', '周二', '周三', '周四', '周五', '周六', '周日']
      : ['第 1 周', '第 2 周', '第 3 周', '第 4 周'];
    const currentData = isWeek ? [120, 182, 191, 234, 290, 330, 310] : [680, 790, 920, 1080];
    const prevData = isWeek ? [90, 142, 165, 198, 240, 270, 260] : [540, 620, 710, 840];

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
          name: '本月',
          type: 'line',
          smooth: true,
          data: currentData,
          areaStyle: { opacity: 0.14 }
        },
        {
          name: '上月',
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
