/* 自研 DatePicker：原生 <input type="date"> 美化（暗色经 color-scheme 适配）。
   兼容既有 antd DatePicker 调用面：value 为 dayjs，onChange(date, dateString)。 */
import dayjs, { Dayjs } from 'dayjs'
import type { CSSProperties } from 'react'

const YMD = 'YYYY-MM-DD'

interface DatePickerProps {
  value?: Dayjs | null
  onChange?: (date: Dayjs | null, dateString: string) => void
  /** 原生控件固定 YYYY-MM-DD，仅为兼容保留。 */
  format?: string
  minDate?: Dayjs
  maxDate?: Dayjs
  placeholder?: string
  disabled?: boolean
  style?: CSSProperties
  className?: string
}

export function DatePicker({
  value,
  onChange,
  minDate,
  maxDate,
  placeholder,
  disabled,
  style,
  className,
}: DatePickerProps) {
  return (
    <input
      type="date"
      className={'input ' + (className || '')}
      style={style}
      value={value ? value.format(YMD) : ''}
      min={minDate?.format(YMD)}
      max={maxDate?.format(YMD)}
      placeholder={placeholder}
      disabled={disabled}
      onChange={(e) => {
        const ds = e.target.value
        onChange?.(ds ? dayjs(ds) : null, ds)
      }}
    />
  )
}
