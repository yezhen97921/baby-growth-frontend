/* 日记可见范围的纯展示逻辑（与组件解耦，便于单测）。 */
import type { Diary } from '@/lib/types'

export interface VisibilityBadge {
  icon: 'users' | 'lock'
  label: string
}

/**
 * 受限日记的可见性徽标。
 * - 'all'（默认全员可见）→ null（不显示徽标）。
 * - 'private' → 仅自己可见（锁图标）。
 * - 'specific' → 能拿到名单（visibleTo 非空）时显示人数，否则显示通用文案
 *   （普通可见者后端不下发名单，故只能显示「仅指定成员可见」）。
 */
export function visibilityBadge(
  d: Pick<Diary, 'visibility' | 'visibleTo'>,
): VisibilityBadge | null {
  if (d.visibility === 'private') return { icon: 'lock', label: '仅自己可见' }
  if (d.visibility === 'specific') {
    const n = d.visibleTo.length
    return { icon: 'users', label: n > 0 ? `仅 ${n} 人可见` : '仅指定成员可见' }
  }
  return null
}
