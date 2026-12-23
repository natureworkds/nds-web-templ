<template>
  <!-- Official 0.14.0 single outer card with left chart & right summary split -->
  <t-card :bordered="false" data-testid="dashboard-output-overview">
    <div class="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
      <!-- Left 9/12: In/Out grouped bar chart -->
      <div class="xl:col-span-9 flex flex-col gap-3">
        <div class="flex items-center justify-between flex-wrap gap-2">
          <div>
            <div class="text-base font-semibold text-[var(--td-text-color-primary)]">出入库概览 (件)</div>
            <div class="text-xs text-[var(--td-text-color-secondary)] mt-0.5" data-testid="output-overview-period">
              {{ periodLabel }}
            </div>
          </div>
          <t-radio-group v-model="granularity" variant="default-filled" size="small">
            <t-radio-button value="week">按周</t-radio-button>
            <t-radio-button value="month">按月</t-radio-button>
          </t-radio-group>
        </div>
        <div ref="overviewChartRef" class="w-full h-[280px]" />
      </div>

      <!-- Right 3/12: Monthly summary metrics & export action -->
      <div
        class="xl:col-span-3 xl:border-l xl:border-[var(--td-component-stroke)] xl:pl-6 flex flex-col justify-between gap-4"
        data-testid="output-overview-summary"
      >
        <div class="flex items-center justify-between">
          <span class="text-sm font-medium text-[var(--td-text-color-primary)]">月度总览</span>
          <t-button theme="primary" size="small" variant="outline" data-testid="export-overview-btn" @click="exportOverviewCsv">
            导出数据
          </t-button>
        </div>

        <div class="flex flex-col gap-5">
          <div class="flex flex-col gap-1">
            <span class="text-xs text-[var(--td-text-color-secondary)]">本月入库总计（件）</span>
            <span class="text-2xl font-semibold text-[var(--td-text-color-primary)]">1,726</span>
            <span class="text-xs text-[#2BA471]">自从上周以来 ↑ 20.3%</span>
          </div>

          <div class="h-px bg-[var(--td-component-stroke)]" />

          <div class="flex flex-col gap-1">
            <span class="text-xs text-[var(--td-text-color-secondary)]">本月出库总计（件）</span>
            <span class="text-2xl font-semibold text-[var(--td-text-color-primary)]">226</span>
            <span class="text-xs text-[#D54941]">自从上周以来 ↓ 11.2%</span>
          </div>
        </div>

        <div v-if="exportNotice" class="text-xs text-[var(--td-brand-color)]">{{ exportNotice }}</div>
      </div>
    </div>
  </t-card>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useDashboardChart } from '../use-dashboard-chart';

const granularity = ref<'week' | 'month'>('week');
const exportNotice = ref('');
const overviewChartRef = ref<HTMLElement | null>(null);

const periodLabel = computed(() =>
  granularity.value === 'week' ? '2026-12-14 至 2026-12-20（近 7 天）' : '2026-07 至 2026-12（近 6 个月）'
);

function getSeriesDataset() {
  const isWeek = granularity.value === 'week';
  return {
    labels: isWeek
      ? ['周一', '周二', '周三', '周四', '周五', '周六', '周日']
      : ['7 月', '8 月', '9 月', '10 月', '11 月', '12 月'],
    inbound: isWeek ? [260, 310, 290, 340, 380, 210, 196] : [1120, 1340, 1280, 1510, 1620, 1726],
    outbound: isWeek ? [42, 38, 51, 46, 55, 29, 25] : [180, 210, 195, 240, 218, 226]
  };
}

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
  link.download = `nds-output-overview-${granularity.value}.csv`;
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
      color: [palette.primary, '#2BA471'],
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
        { name: '本月入库', type: 'bar', barMaxWidth: 20, data: inbound, itemStyle: { borderRadius: [3, 3, 0, 0] } },
        { name: '本月出库', type: 'bar', barMaxWidth: 20, data: outbound, itemStyle: { borderRadius: [3, 3, 0, 0] } }
      ]
    };
  },
  [() => granularity.value]
);
</script>
