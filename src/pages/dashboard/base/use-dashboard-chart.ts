import type { ECharts, EChartsCoreOption } from 'echarts';
import { nextTick, onBeforeUnmount, onMounted, type Ref, watch } from 'vue';
import { useLayoutStore } from '../../../stores/layout';
import { getDashboardChartPalette, type DashboardChartPalette } from '../../../theme/color';

type EChartsModule = typeof import('echarts');
let echartsPromise: Promise<EChartsModule> | null = null;

function loadECharts(): Promise<EChartsModule> {
  if (!echartsPromise) {
    echartsPromise = import('echarts');
  }
  return echartsPromise;
}

function adjustMetric(field: 'activeDashboardCharts' | 'activeDashboardObservers', delta: number) {
  if (typeof window === 'undefined') return;
  if (!window.__NDS_THEME_METRICS__) {
    window.__NDS_THEME_METRICS__ = {
      autoMediaListeners: 0,
      activeDashboardCharts: 0,
      activeDashboardObservers: 0
    };
  }
  window.__NDS_THEME_METRICS__[field] = Math.max(0, window.__NDS_THEME_METRICS__[field] + delta);
}

export function useDashboardChart(
  containerRef: Ref<HTMLElement | null>,
  buildOption: (palette: DashboardChartPalette) => EChartsCoreOption,
  extraSources: Array<() => unknown> = []
) {
  const layoutStore = useLayoutStore();
  let chart: ECharts | null = null;
  let initializing = false;
  let dirty = false;
  let observer: ResizeObserver | null = null;
  let resizeRaf: number | null = null;
  let disposed = false;

  async function renderOrUpdate() {
    if (disposed) return;
    const el = containerRef.value;
    if (!el || el.clientWidth <= 0 || el.clientHeight <= 0) return;

    if (!chart) {
      if (initializing) {
        dirty = true;
        return;
      }
      initializing = true;
      try {
        const echarts = await loadECharts();
        if (disposed || !containerRef.value || chart) return;
        if (containerRef.value.clientWidth <= 0 || containerRef.value.clientHeight <= 0) return;
        chart = echarts.init(containerRef.value);
        adjustMetric('activeDashboardCharts', 1);
      } finally {
        initializing = false;
      }
    }
    if (disposed || !chart) return;
    // 在 setOption 前读取最新主题色板，避免异步初始化期间换肤被跳过
    const latestPalette = getDashboardChartPalette(
      layoutStore.adminTheme.effective.brandInput,
      layoutStore.resolvedMode,
      layoutStore.adminTheme.effective
    );
    const option = buildOption(latestPalette);

    chart.setOption(
      {
        ...option,
        textStyle: {
          ...option.textStyle,
          fontSize: latestPalette.fontSize,
          fontFamily: latestPalette.fontFamily
        }
      },
      true
    );
    if (dirty && !disposed) {
      dirty = false;
      void renderOrUpdate();
    }
  }

  function scheduleResize() {
    if (disposed || resizeRaf !== null) return;
    resizeRaf = window.requestAnimationFrame(() => {
      resizeRaf = null;
      if (disposed) return;
      if (!chart) {
        void renderOrUpdate();
      } else if (containerRef.value && containerRef.value.clientWidth > 0 && containerRef.value.clientHeight > 0) {
        chart.resize();
      }
    });
  }

  onMounted(async () => {
    await nextTick();
    if (disposed) return;
    if (containerRef.value && typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(scheduleResize);
      observer.observe(containerRef.value);
      adjustMetric('activeDashboardObservers', 1);
    }
    void renderOrUpdate();
  });

  watch([() => layoutStore.adminTheme.effective, () => layoutStore.resolvedMode, ...extraSources], () => {
    void renderOrUpdate();
  });

  onBeforeUnmount(() => {
    disposed = true;
    if (resizeRaf !== null) {
      window.cancelAnimationFrame(resizeRaf);
      resizeRaf = null;
    }
    if (observer) {
      observer.disconnect();
      observer = null;
      adjustMetric('activeDashboardObservers', -1);
    }
    if (chart) {
      chart.dispose();
      chart = null;
      adjustMetric('activeDashboardCharts', -1);
    }
  });
}
