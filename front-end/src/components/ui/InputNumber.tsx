/* 自研 InputNumber：原生 number 输入，兼容既有 antd InputNumber 调用面
   （value: number|null，onChange(number|null)）。 */
import type { CSSProperties } from 'react'

interface InputNumberProps {
  value?: number | null
  onChange?: (v: number | null) => void
  min?: number
  max?: number
  step?: number
  placeholder?: string
  disabled?: boolean
  style?: CSSProperties
  className?: string
}

export function InputNumber({
  value,
  onChange,
  min,
  max,
  step,
  placeholder,
  disabled,
  style,
  className,
}: InputNumberProps) {
  // 提交值钳制到 [min, max]；编辑期自由输入，失焦时纠正越界（对齐 antd 行为）。
  const clamp = (n: number): number => {
    let c = n
    if (min != null && c < min) c = min
    if (max != null && c > max) c = max
    return c
  }
  return (
    <input
      type="number"
      className={'input ' + (className || '')}
      style={style}
      value={value ?? ''}
      min={min}
      max={max}
      step={step}
      placeholder={placeholder}
      disabled={disabled}
      onChange={(e) => {
        const s = e.target.value
        if (s === '') {
          onChange?.(null)
          return
        }
        const n = Number(s)
        if (!Number.isNaN(n)) onChange?.(n)
      }}
      onBlur={() => {
        if (value == null) return
        const c = clamp(value)
        if (c !== value) onChange?.(c)
      }}
    />
  )
}
