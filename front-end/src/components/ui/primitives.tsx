/* 基础可复用组件（移植自设计稿 components.jsx）。 */
import type { CSSProperties, KeyboardEvent, ReactNode } from 'react'
import type { Tag } from '@/lib/types'

interface AvatarUser {
  name?: string | null
  initial?: string
  tone?: string
}

interface AvatarProps {
  user: AvatarUser
  size?: number
  ring?: boolean
}

/** 取显示名首字作为占位 initial。 */
function initialOf(user: AvatarUser): string {
  if (user.initial) return user.initial
  const n = (user.name || '').trim()
  return n ? n[0] : '·'
}

export function Avatar({ user, size = 40, ring }: AvatarProps) {
  const style: CSSProperties = {
    width: size,
    height: size,
    background: user.tone || 'var(--primary)',
    fontSize: size * 0.42,
  }
  if (ring) {
    style.boxShadow = `0 0 0 3px var(--surface), 0 0 0 4px ${user.tone || 'var(--primary)'}`
  }
  return (
    <div className="avatar" style={style} title={user.name || undefined}>
      {initialOf(user)}
    </div>
  )
}

interface PhotoProps {
  label: string
  /** 真实签名 URL；缺省时显示条纹占位。 */
  src?: string | null
  style?: CSSProperties
  className?: string
  /** 传入则整块可点击（用于打开全屏预览）。 */
  onClick?: () => void
}

/** 媒体占位/真实图：有 src 时显示图片，否则条纹占位 + 文案。 */
export function Photo({ label, src, style, className, onClick }: PhotoProps) {
  const clickable = onClick
    ? {
        onClick,
        role: 'button' as const,
        tabIndex: 0,
        onKeyDown: (e: KeyboardEvent) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            onClick()
          }
        },
        style: { ...style, cursor: 'pointer' },
      }
    : { style }
  if (src) {
    return (
      <div className={'ph ' + (className || '')} {...clickable}>
        <img
          src={src}
          alt={label}
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          loading="lazy"
        />
      </div>
    )
  }
  return (
    <div className={'ph ' + (className || '')} {...clickable}>
      <span>{label}</span>
    </div>
  )
}

interface TagPillProps {
  tag?: Tag | null
  onClick?: () => void
  active?: boolean
}

export function TagPill({ tag, onClick, active }: TagPillProps) {
  if (!tag) return null
  const inner = (
    <>
      {tag.color && <span className="chip-dot" style={{ background: tag.color }} />}
      {tag.name}
    </>
  )
  // 可点击 = 筛选/选择（chip，选中态走 Halo 靛蓝）；否则纯展示（tag）
  if (onClick) {
    return (
      <button type="button" className={'chip' + (active ? ' on' : '')} aria-pressed={!!active} onClick={onClick}>
        {inner}
      </button>
    )
  }
  return <span className="tag">{inner}</span>
}

interface RingProps {
  pct: number
  size?: number
  stroke?: number
  color?: string
}

/** 完成率环形进度。 */
export function Ring({ pct, size = 52, stroke = 6, color = 'var(--primary)' }: RingProps) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  return (
    <svg width={size} height={size} className="plan-ring" style={{ transform: 'rotate(-90deg)' }}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--surface-2)" strokeWidth={stroke} />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth={stroke}
        strokeDasharray={c}
        strokeDashoffset={c * (1 - pct)}
        strokeLinecap="round"
        style={{ transition: 'stroke-dashoffset .5s cubic-bezier(.2,.8,.3,1)' }}
      />
      <text
        x="50%"
        y="50%"
        textAnchor="middle"
        dominantBaseline="central"
        transform={`rotate(90 ${size / 2} ${size / 2})`}
        style={{ fontFamily: 'var(--font-num)', fontSize: size * 0.27, fontWeight: 700, fill: 'var(--ink)' }}
      >
        {Math.round(pct * 100)}
      </text>
    </svg>
  )
}

interface EmptyProps {
  label?: string
  children?: ReactNode
}

export function Empty({ label = '暂无记录', children }: EmptyProps) {
  return (
    <div className="empty">
      <Photo label={label} style={{ width: 120, height: 90 }} />
      <div style={{ marginTop: 14 }}>{children || '这里还没有内容'}</div>
    </div>
  )
}
