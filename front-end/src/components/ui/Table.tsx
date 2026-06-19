/* 自研 Table（Halo：发丝分隔的语义化表格）。
   兼容既有 antd Table 调用面的使用子集：columns(render)/dataSource/rowKey/pagination=false。 */
import type { CSSProperties, ReactNode } from 'react'

export interface ColumnType<T> {
  title?: ReactNode
  key?: string
  dataIndex?: keyof T & string
  render?: (value: unknown, record: T, index: number) => ReactNode
  width?: number | string
}

interface TableProps<T> {
  columns: ColumnType<T>[]
  dataSource?: T[]
  rowKey: (keyof T & string) | ((record: T) => string)
  /** 仅支持 false（全量渲染），与现有调用一致。 */
  pagination?: false
  locale?: { emptyText?: ReactNode }
  style?: CSSProperties
  className?: string
}

function keyOf<T>(record: T, rowKey: TableProps<T>['rowKey'], index: number): string {
  if (typeof rowKey === 'function') return rowKey(record)
  const v = (record as Record<string, unknown>)[rowKey]
  return v == null ? String(index) : String(v)
}

function cellOf<T>(col: ColumnType<T>, record: T, index: number): ReactNode {
  const raw = col.dataIndex ? (record as Record<string, unknown>)[col.dataIndex] : undefined
  if (col.render) return col.render(raw, record, index)
  return raw as ReactNode
}

export function Table<T>({ columns, dataSource = [], rowKey, locale, style, className }: TableProps<T>) {
  return (
    <div className={'tbl-wrap ' + (className || '')} style={style}>
      <table className="tbl">
        <thead>
          <tr>
            {columns.map((c, i) => (
              <th key={c.key ?? c.dataIndex ?? i} style={c.width ? { width: c.width } : undefined}>
                {c.title}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {dataSource.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="tbl-empty">
                {locale?.emptyText ?? '暂无数据'}
              </td>
            </tr>
          ) : (
            dataSource.map((r, ri) => (
              <tr key={keyOf(r, rowKey, ri)}>
                {columns.map((c, ci) => (
                  <td key={c.key ?? c.dataIndex ?? ci}>{cellOf(c, r, ri)}</td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  )
}
