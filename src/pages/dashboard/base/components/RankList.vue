<template>
  <section class="grid grid-cols-1 xl:grid-cols-12 gap-4" data-testid="dashboard-rank-list">
    <!-- Left 6/12: Sales Order Ranking -->
    <t-card class="xl:col-span-6" title="销售订单排名" :bordered="false" data-testid="rank-card-sales">
      <template #actions>
        <t-radio-group v-model="salesPeriod" variant="default-filled" size="small">
          <t-radio-button value="week">本周</t-radio-button>
          <t-radio-button value="quarter">近三月</t-radio-button>
        </t-radio-group>
      </template>
      <t-table :data="salesRows" :columns="salesColumns" row-key="index" size="medium" hover>
        <template #index="{ row }">
          <span
            class="inline-flex items-center justify-center w-6 h-6 rounded-full text-sm font-bold"
            :class="
              row.index <= 3
                ? 'bg-[var(--td-brand-color)] text-white'
                : 'bg-[var(--td-bg-color-secondarycontainer)] text-[var(--td-text-color-secondary)]'
            "
          >
            {{ row.index }}
          </span>
        </template>
        <template #growUp="{ row }">
          <span :class="row.growUp >= 0 ? 'text-[var(--td-success-color)]' : 'text-[var(--td-error-color)]'">
            {{ row.growUp >= 0 ? `↑ ${row.growUp}%` : `↓ ${Math.abs(row.growUp)}%` }}
          </span>
        </template>
        <template #operation="{ row }">
          <t-link theme="primary" hover="color" @click="goDetail(row.index)">详情</t-link>
        </template>
      </t-table>
    </t-card>

    <!-- Right 6/12: Purchase Order Ranking -->
    <t-card class="xl:col-span-6" title="采购订单排名" :bordered="false" data-testid="rank-card-purchase">
      <template #actions>
        <t-radio-group v-model="purchasePeriod" variant="default-filled" size="small">
          <t-radio-button value="week">本周</t-radio-button>
          <t-radio-button value="quarter">近三月</t-radio-button>
        </t-radio-group>
      </template>
      <t-table :data="purchaseRows" :columns="purchaseColumns" row-key="index" size="medium" hover>
        <template #index="{ row }">
          <span
            class="inline-flex items-center justify-center w-6 h-6 rounded-full text-sm font-bold"
            :class="
              row.index <= 3
                ? 'bg-[var(--td-brand-color)] text-white'
                : 'bg-[var(--td-bg-color-secondarycontainer)] text-[var(--td-text-color-secondary)]'
            "
          >
            {{ row.index }}
          </span>
        </template>
        <template #growUp="{ row }">
          <span :class="row.growUp >= 0 ? 'text-[var(--td-success-color)]' : 'text-[var(--td-error-color)]'">
            {{ row.growUp >= 0 ? `↑ ${row.growUp}%` : `↓ ${Math.abs(row.growUp)}%` }}
          </span>
        </template>
        <template #operation="{ row }">
          <t-link theme="primary" hover="color" @click="goDetail(row.index + 10)">详情</t-link>
        </template>
      </t-table>
    </t-card>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';

interface RankRow {
  index: number;
  productName: string;
  growUp: number;
  count: number;
  date: string;
}

const router = useRouter();
const salesPeriod = ref<'week' | 'quarter'>('week');
const purchasePeriod = ref<'week' | 'quarter'>('week');

function buildRankColumns(period: 'week' | 'quarter') {
  return [
    { colKey: 'index', title: '排名', width: 64, align: 'center' as const },
    { colKey: 'productName', title: '客户名称', ellipsis: true },
    { colKey: 'growUp', title: period === 'week' ? '较上周' : '较上季', width: 96 },
    { colKey: 'count', title: '订单量', width: 84 },
    { colKey: 'operation', title: '操作', width: 68 }
  ];
}

const salesColumns = computed(() => buildRankColumns(salesPeriod.value));
const purchaseColumns = computed(() => buildRankColumns(purchasePeriod.value));

const SALES_WEEK: RankRow[] = [
  { index: 1, productName: '国家电网有限公司', growUp: 12, count: 7059, date: '2026-12-18' },
  { index: 2, productName: '深圳燃气集团股份有限公司', growUp: -4, count: 6406, date: '2026-12-17' },
  { index: 3, productName: '腾讯科技（深圳）有限公司', growUp: 8, count: 5238, date: '2026-12-16' },
  { index: 4, productName: '南方航空物流有限公司', growUp: 3, count: 4820, date: '2026-12-15' },
  { index: 5, productName: '招商局港口集团股份有限公司', growUp: -2, count: 3912, date: '2026-12-14' },
  { index: 6, productName: '示例客户 A', growUp: 5, count: 3520, date: '2026-12-13' },
  { index: 7, productName: '示例客户 B', growUp: -3, count: 2980, date: '2026-12-12' }
];

const PURCHASE_WEEK: RankRow[] = [
  { index: 1, productName: '华为技术有限公司', growUp: 15, count: 4120, date: '2026-12-18' },
  { index: 2, productName: '中兴通讯股份有限公司', growUp: 6, count: 3845, date: '2026-12-17' },
  { index: 3, productName: '比亚迪精密制造有限公司', growUp: -3, count: 3190, date: '2026-12-16' },
  { index: 4, productName: '迈瑞生物医疗电子有限公司', growUp: 9, count: 2876, date: '2026-12-15' },
  { index: 5, productName: '大疆创新科技有限公司', growUp: 4, count: 2450, date: '2026-12-14' },
  { index: 6, productName: '示例供应商 A', growUp: -2, count: 2100, date: '2026-12-13' },
  { index: 7, productName: '示例供应商 B', growUp: 6, count: 1920, date: '2026-12-12' }
];

const salesRows = computed(() =>
  salesPeriod.value === 'week' ? SALES_WEEK : SALES_WEEK.map(r => ({ ...r, count: Math.round(r.count * 2.8) }))
);

const purchaseRows = computed(() =>
  purchasePeriod.value === 'week' ? PURCHASE_WEEK : PURCHASE_WEEK.map(r => ({ ...r, count: Math.round(r.count * 2.6) }))
);

function goDetail(id: number) {
  void router.push({ name: 'workspace-detail', params: { id: String(id) } });
}
</script>
