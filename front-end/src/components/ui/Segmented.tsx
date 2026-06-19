/* Segmented（From Uiverse.io by srinivasaiml · pill radio tabs）：
   暗色药丸槽 + 底部渐变滑动指示条。原片段以 radio 兄弟选择器硬编码位移，
   此处受控实现：--n（选项数）与 --i（选中下标）驱动指示条宽度与 translateX。
   兼容既有调用面（options/value/onChange/block）。 */
import type { CSSProperties, ReactNode } from 'react'

interface SegmentedOption {
  label: ReactNode
  value: string
}

interface SegmentedProps {
  options: ReadonlyArray<string | SegmentedOption>
  value: string
  onChange: (value: string) => void
  block?: boolean
  style?: CSSProperties
  className?: string
}

function normalize(opt: string | SegmentedOption): SegmentedOption {
  return typeof opt === 'string' ? { label: opt, value: opt } : opt
}

export function Segmented({ options, value, onChange, block, style, className }: SegmentedProps) {
  const opts = options.map(normalize)
  const idx = Math.max(0, opts.findIndex((o) => o.value === value))
  const vars = { '--n': opts.length, '--i': idx } as CSSProperties
  return (
    <div
      className={['seg', block ? 'seg-block' : '', className || ''].filter(Boolean).join(' ')}
      style={{ ...vars, ...style }}
      role="tablist"
    >
      {opts.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={o.value === value}
          className={o.value === value ? 'on' : ''}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
      <span className="pill-indicator" aria-hidden="true" />
    </div>
  )
}
