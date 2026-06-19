/* 自研 Select（Halo）：单选 + 多选（含搜索），自绘下拉面板。
   兼容既有 antd Select 调用面：value/onChange/options/mode="multiple"/
   placeholder/disabled/loading/notFoundContent。
   键盘：Enter/Space/↓ 打开，↑↓ 移动高亮，Enter 选中，Esc 关闭。 */
import { useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties, KeyboardEvent, ReactNode } from 'react'
import { Icon } from './Icon'

export interface SelectOption<V> {
  value: V
  label: ReactNode
}

interface SelectBaseProps<V> {
  options?: ReadonlyArray<SelectOption<V>>
  placeholder?: string
  disabled?: boolean
  loading?: boolean
  style?: CSSProperties
  className?: string
  /** 兼容保留：多选面板始终按 label 文本过滤。 */
  optionFilterProp?: string
  notFoundContent?: ReactNode
}

interface SingleSelectProps<V> extends SelectBaseProps<V> {
  mode?: undefined
  value?: V | null
  onChange?: (value: V) => void
}

interface MultiSelectProps<V> extends SelectBaseProps<V> {
  mode: 'multiple'
  value?: V[]
  onChange?: (value: V[]) => void
}

/** 单选回调收 V、多选回调收 V[]（由 mode 判别），调用点获得精确类型。 */
type SelectProps<V> = SingleSelectProps<V> | MultiSelectProps<V>

function textOf(label: ReactNode): string {
  return typeof label === 'string' || typeof label === 'number' ? String(label) : ''
}

export function Select<V extends string | number = string>({
  value,
  onChange,
  options = [],
  mode,
  placeholder,
  disabled,
  loading,
  style,
  className,
  notFoundContent,
}: SelectProps<V>) {
  const multiple = mode === 'multiple'
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [hi, setHi] = useState(0)
  const rootRef = useRef<HTMLDivElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)

  const selected: V[] = useMemo(() => {
    if (multiple) return Array.isArray(value) ? value : []
    return value == null ? [] : [value as V]
  }, [value, multiple])

  const visible = useMemo(() => {
    if (!multiple || !query.trim()) return [...options]
    const q = query.trim().toLowerCase()
    return options.filter((o) => textOf(o.label).toLowerCase().includes(q))
  }, [options, query, multiple])

  // 点击外部关闭
  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [open])

  // 打开多选面板时聚焦搜索框
  useEffect(() => {
    if (open && multiple) searchRef.current?.focus()
  }, [open, multiple])

  // 内部按需发射 V 或 V[]；唯一的类型收口点（外部回调类型由 mode 精确判别）。
  const emit = (next: V | V[]) => {
    ;(onChange as ((value: V | V[]) => void) | undefined)?.(next)
  }

  const pick = (v: V) => {
    if (multiple) {
      const next = selected.includes(v) ? selected.filter((x) => x !== v) : [...selected, v]
      emit(next)
    } else {
      emit(v)
      setOpen(false)
    }
  }

  const openPanel = () => {
    if (disabled) return
    setQuery('')
    setHi(0)
    setOpen(true)
  }

  const onKey = (e: KeyboardEvent) => {
    if (!open) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
        e.preventDefault()
        openPanel()
      }
      return
    }
    if (e.key === 'Escape') {
      setOpen(false)
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      setHi((i) => Math.min(i + 1, visible.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setHi((i) => Math.max(i - 1, 0))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      const o = visible[hi]
      if (o) pick(o.value)
    }
  }

  const labelOf = (v: V): ReactNode => options.find((o) => o.value === v)?.label ?? String(v)

  return (
    <div ref={rootRef} className={'sel ' + (className || '')} style={style} onKeyDown={onKey}>
      <button
        type="button"
        className={'select sel-trigger' + (open ? ' open' : '')}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => (open ? setOpen(false) : openPanel())}
      >
        {selected.length === 0 ? (
          <span className="sel-placeholder">{loading ? '加载中…' : placeholder || '请选择'}</span>
        ) : multiple ? (
          <span className="sel-chips">
            {selected.map((v) => (
              <span key={String(v)} className="sel-chip">
                {labelOf(v)}
                <span
                  role="button"
                  tabIndex={-1}
                  className="sel-chip-x"
                  aria-label="移除"
                  onClick={(e) => {
                    e.stopPropagation()
                    emit(selected.filter((x) => x !== v))
                  }}
                >
                  <Icon name="x" size={11} />
                </span>
              </span>
            ))}
          </span>
        ) : (
          <span className="sel-value">{labelOf(selected[0])}</span>
        )}
      </button>

      {open && (
        <div className="sel-menu" role="listbox" aria-multiselectable={multiple || undefined}>
          {multiple && (
            <input
              ref={searchRef}
              className="sel-search"
              value={query}
              placeholder="输入以筛选…"
              onChange={(e) => {
                setQuery(e.target.value)
                setHi(0)
              }}
            />
          )}
          {visible.length === 0 ? (
            <div className="sel-empty">{notFoundContent ?? '无匹配项'}</div>
          ) : (
            visible.map((o, i) => {
              const on = selected.includes(o.value)
              return (
                <button
                  key={String(o.value)}
                  type="button"
                  role="option"
                  aria-selected={on}
                  className={'sel-opt' + (on ? ' on' : '') + (i === hi ? ' hi' : '')}
                  onMouseEnter={() => setHi(i)}
                  onClick={() => pick(o.value)}
                >
                  <span className="sel-opt-label">{o.label}</span>
                  {on && <Icon name="check" size={14} />}
                </button>
              )
            })
          )}
        </div>
      )}
    </div>
  )
}
