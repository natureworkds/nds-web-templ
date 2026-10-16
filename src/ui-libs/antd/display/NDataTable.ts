import { defineComponent, createVNode } from 'vue';
import type { PropType } from 'vue';
import Table from 'ant-design-vue/es/table';
import theme from 'ant-design-vue/es/theme';
import type { Column } from './shared';
export const NDataTable = /*#__PURE__*/ defineComponent({
  inheritAttrs: false,
  props: {
    data: Array as PropType<Record<string, unknown>[]>,
    columns: Array as PropType<Column[]>,
    bordered: Boolean,
    bottomBordered: { type: Boolean, default: undefined },
    singleColumn: Boolean,
    singleLine: { type: Boolean, default: true },
    striped: Boolean,
    size: String,
    rowKey: [String, Function] as PropType<string | ((row: Record<string, unknown>) => string | number)>
  },
  setup(p, { attrs }) {
    const { token } = theme.useToken();
    return () =>
      createVNode(Table, {
        pagination: false,
        ...attrs,
        class: [
          attrs.class,
          'nds-data-table',
          {
            'nds-table-bordered': p.bordered,
            'nds-table-single-line': p.singleLine
          }
        ],
        style: [attrs.style, { '--nds-table-border': token.value.colorBorderSecondary }],
        dataSource: p.data,
        rowKey: p.rowKey,
        bordered: false,
        size: p.size === 'large' ? 'large' : p.size === 'small' ? 'small' : 'middle',
        columns: p.columns?.map((column, columnIndex) => ({
          ...column,
          dataIndex: column.key,
          customCell: (_record: unknown, rowIndex?: number) => ({
            style: {
              borderRight:
                !p.singleLine && columnIndex < (p.columns?.length ?? 0) - 1 ? '1px solid var(--nds-table-border)' : '0',
              borderBottom:
                rowIndex === (p.data?.length ?? 0) - 1
                  ? !p.bordered && (p.bottomBordered ?? true)
                    ? '1px solid var(--nds-table-border)'
                    : '0'
                  : p.singleColumn
                    ? '0'
                    : '1px solid var(--nds-table-border)'
            }
          }),
          customHeaderCell: () => ({
            style: {
              borderRight:
                !p.singleLine && columnIndex < (p.columns?.length ?? 0) - 1 ? '1px solid var(--nds-table-border)' : '0'
            }
          }),
          customRender: column.render
            ? ({ record, index }: { record: Record<string, unknown>; index: number }) => column.render!(record, index)
            : undefined
        })),
        rowClassName: p.striped
          ? (_: unknown, index: number) => (index % 2 ? 'bg-gray-50 dark:bg-dark' : '')
          : undefined
      });
  }
});
