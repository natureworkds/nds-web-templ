import dayjs from 'dayjs';
import type { DateRangeValue } from 'tdesign-vue-next';

export const DEMO_WEEK: [string, string] = ['2026-12-14', '2026-12-20'];
export const DEMO_MONTH: [string, string] = ['2026-12-01', '2026-12-31'];
export const DEMO_PRESETS = { '最近 7 天（示例）': DEMO_WEEK, '12 月（示例）': DEMO_MONTH };
export const DEMO_DATE_LIMIT = { before: '2026-12-01', after: '2026-12-31' };

/** Fixed synthetic demo fixture, not a real sales or stock data feed. */
export function demoDays(range: DateRangeValue): string[] {
  const start = dayjs(range[0]);
  const end = dayjs(range[1]);
  if (
    range.length !== 2 ||
    !start.isValid() ||
    !end.isValid() ||
    end.isBefore(start) ||
    start.isBefore(DEMO_MONTH[0]) ||
    end.isAfter(DEMO_MONTH[1])
  )
    return [];
  const count = Math.min(end.diff(start, 'day') + 1, 31);
  return Array.from({ length: count }, (_, index) => start.add(index, 'day').format('MM-DD'));
}

export function demoValue(day: string, base: number, amplitude: number): number {
  const offset = Number(day.slice(-2));
  return Math.round(base + (((offset * 17) % 23) * amplitude) / 23);
}
