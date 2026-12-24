<template>
  <!-- Official 0.14.0 single outer card with left chart & right summary split -->
  <t-card :bordered="false" data-testid="dashboard-output-overview">
    <div class="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch pt-4 pb-8">
      <!-- Left 9/12: In/Out grouped bar chart -->
      <div class="xl:col-span-9 flex flex-col gap-3">
        <div class="flex items-center justify-between flex-wrap gap-2">
          <div>
            <div class="text-base font-semibold text-[var(--td-text-color-primary)]">出入库概览 (件)</div>
            <div class="text-xs text-[var(--td-text-color-secondary)] mt-0.5" data-testid="output-overview-period">
              {{ periodLabel }}
            </div>
          </div>
          <t-date-range-picker
            v-model="range"
            size="medium"
            :presets="DEMO_PRESETS"
            :disable-date="DEMO_DATE_LIMIT"
            data-testid="dashboard-stock-range"
          />
        </div>
        <div ref="overviewChartRef" class="w-full h-[351px]" />
      </div>

      <!-- Right 3/12: Monthly summary metrics & export action -->
      <div
        class="xl:col-span-3 xl:border-l xl:border-[var(--td-component-stroke)] xl:pl-6 flex flex-col justify-between gap-4"
        data-testid="output-overview-summary"
      >
        <div class="flex items-center justify-between">
          <span class="text-sm font-medium text-[var(--td-text-color-primary)]">月度总览</span>
          <t-button
            theme="primary"
            size="small"
            variant="outline"
            data-testid="export-overview-btn"
            @click="exportOverviewCsv"
          >
            导出数据
          </t-button>
        </div>

        <div class="flex flex-col gap-5">
          <div class="flex flex-col gap-1">
            <span class="text-xs text-[var(--td-text-color-secondary)]">本月入库总计（件）</span>
            <span class="text-2xl font-semibold text-[var(--td-text-color-primary)]">{{ monthlyInbound }}</span>
            <span class="text-xs text-[var(--td-success-color)]">12 月模拟样本</span>
          </div>

          <div class="h-px bg-[var(--td-component-stroke)]" />

          <div class="flex flex-col gap-1">
            <span class="text-xs text-[var(--td-text-color-secondary)]">本月出库总计（件）</span>
            <span class="text-2xl font-semibold text-[var(--td-text-color-primary)]">{{ monthlyOutbound }}</span>
            <span class="text-xs text-[var(--td-error-color)]">12 月模拟样本</span>
          </div>
        </div>

        <div v-if="exportNotice" class="text-xs text-[var(--td-brand-color)]">{{ exportNotice }}</div>
      </div>
    </div>
  </t-card>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import type { DateRangeValue } from 'tdesign-vue-next';
import { DEMO_DATE_LIMIT, DEMO_PRESETS, DEMO_WEEK, DEMO_MONTH, demoDays, demoValue } from '../demo-date-range';
import { useDashboardChart } from '../use-dashboard-chart';

const range = ref<DateRangeValue>([...DEMO_WEEK]);
const exportNotice = ref('');
const overviewChartRef = ref<HTMLElement | null>(null);

const periodLabel = computed(() =>
  range.value.length === 2 ? `${range.value[0]} 至 ${range.value[1]}（示例）` : '请选择日期范围'
);
function getSeriesDataset(dates = range.value) {
  const labels = demoDays(dates);
  return {
    labels,
    inbound: labels.map(day => demoValue(day, 190, 200)),
    outbound: labels.map(day => demoValue(day, 20, 40))
  };
}
const monthly = getSeriesDataset(DEMO_MONTH);
const monthlyInbound = monthly.inbound.reduce((sum, v) => sum + v, 0).toLocaleString('zh-CN');
const monthlyOutbound = monthly.outbound.reduce((sum, v) => sum + v, 0).toLocaleString('zh-CN');

function exportOverviewCsv() {
  const { labels, inbound, outbound } = getSeriesDataset();
  const rows = [
    ['周期', '入库(件)', '出库(件)'].join(','),
    ...labels.map((label, idx) => [label, inbound[idx], outbound[idx]].join(','))
  ];
  const blob = new Blob([`\uFEFF${rows.join('\n')}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `nds-output-overview-${String(range.value[0] ?? 'empty')}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  exportNotice.value = `已导出 ${link.download}（${labels.length} 条记录）`;
}

useDashboardChart(
  overviewChartRef,
  palette => {
    const { labels, inbound, outbound } = getSeriesDataset();

    return {
      color: palette.series.slice(0, 2),
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        backgroundColor: palette.tooltipBg,
        borderColor: palette.tooltipBorder,
        textStyle: { color: palette.textPrimary }
      },
      legend: {
        bottom: 0,
        textStyle: { color: palette.textSecondary }
      },
      grid: { left: 16, right: 16, top: 16, bottom: 36, containLabel: true },
      xAxis: {
        type: 'category',
        data: labels,
        axisLabel: { color: palette.textSecondary }
      },
      yAxis: {
        type: 'value',
        axisLabel: { color: palette.textSecondary },
        splitLine: { lineStyle: { color: palette.splitLine, type: 'dashed' } }
      },
      series: [
        { name: '区间入库', type: 'bar', barMaxWidth: 20, data: inbound, itemStyle: { borderRadius: [3, 3, 0, 0] } },
        { name: '区间出库', type: 'bar', barMaxWidth: 20, data: outbound, itemStyle: { borderRadius: [3, 3, 0, 0] } }
      ]
    };
  },
  [() => range.value.join('|')]
);
</script>
