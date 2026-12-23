<template>
  <section class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4" data-testid="dashboard-top-panel">
    <!-- Card 1: Primary brand highlighted card -->
    <div
      class="rounded-md p-5 flex flex-col justify-between min-h-[160px] text-white transition-colors"
      style="background-color: var(--td-brand-color)"
      data-testid="kpi-card-revenue"
    >
      <div class="flex items-center justify-between text-sm opacity-90">
        <span>总收入</span>
        <ChevronRightIcon />
      </div>
      <div class="flex items-end justify-between gap-2 my-3">
        <div class="text-2xl font-semibold tracking-tight">¥ 28,425.00</div>
        <div ref="revenueChartRef" class="w-24 h-12 shrink-0" />
      </div>
      <div class="flex items-center justify-between text-xs opacity-90">
        <span>自从上周以来</span>
        <span class="font-medium">↑ 20.5%</span>
      </div>
    </div>

    <!-- Card 2: Total refund -->
    <div
      class="rounded-md p-5 flex flex-col justify-between min-h-[160px] bg-[var(--td-bg-color-container)] border border-[var(--td-component-stroke)]"
      data-testid="kpi-card-refund"
    >
      <div class="flex items-center justify-between text-sm text-[var(--td-text-color-secondary)]">
        <span>总退款</span>
        <ChevronRightIcon />
      </div>
      <div class="flex items-end justify-between gap-2 my-3">
        <div class="text-2xl font-semibold tracking-tight text-[var(--td-text-color-primary)]">¥ 768.00</div>
        <div ref="refundChartRef" class="w-24 h-12 shrink-0" />
      </div>
      <div class="flex items-center justify-between text-xs text-[var(--td-text-color-secondary)]">
        <span>自从上周以来</span>
        <span class="text-[#D54941] font-medium">↓ 20.5%</span>
      </div>
    </div>

    <!-- Card 3: Active users -->
    <div
      class="rounded-md p-5 flex flex-col justify-between min-h-[160px] bg-[var(--td-bg-color-container)] border border-[var(--td-component-stroke)]"
      data-testid="kpi-card-users"
    >
      <div class="flex items-center justify-between text-sm text-[var(--td-text-color-secondary)]">
        <span>活跃用户（个）</span>
        <ChevronRightIcon />
      </div>
      <div class="flex items-end justify-between gap-2 my-3">
        <div class="text-2xl font-semibold tracking-tight text-[var(--td-text-color-primary)]">1,126</div>
        <div class="w-11 h-11 rounded-full flex items-center justify-center bg-[var(--td-brand-color-light)] text-[var(--td-brand-color)]">
          <UsergroupIcon size="20px" />
        </div>
      </div>
      <div class="flex items-center justify-between text-xs text-[var(--td-text-color-secondary)]">
        <span>自从上周以来</span>
        <span class="text-[#2BA471] font-medium">↑ 20.5%</span>
      </div>
    </div>

    <!-- Card 4: Generated orders -->
    <div
      class="rounded-md p-5 flex flex-col justify-between min-h-[160px] bg-[var(--td-bg-color-container)] border border-[var(--td-component-stroke)]"
      data-testid="kpi-card-orders"
    >
      <div class="flex items-center justify-between text-sm text-[var(--td-text-color-secondary)]">
        <span>产生订单（个）</span>
        <ChevronRightIcon />
      </div>
      <div class="flex items-end justify-between gap-2 my-3">
        <div class="text-2xl font-semibold tracking-tight text-[var(--td-text-color-primary)]">527</div>
        <div class="w-11 h-11 rounded-full flex items-center justify-center bg-[var(--td-brand-color-light)] text-[var(--td-brand-color)]">
          <FileIcon size="20px" />
        </div>
      </div>
      <div class="flex items-center justify-between text-xs text-[var(--td-text-color-secondary)]">
        <span>自从上周以来</span>
        <span class="text-[#D54941] font-medium">↓ 20.5%</span>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ChevronRightIcon, FileIcon, UsergroupIcon } from 'tdesign-icons-vue-next';
import { ref } from 'vue';
import { useDashboardChart } from '../use-dashboard-chart';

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
