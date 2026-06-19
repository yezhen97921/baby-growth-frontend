/* 宝宝信息头卡（仅时光轴页顶部）。移植自设计稿 app.jsx 的 HeroHeader。
   无宝宝时：editor 及以上看到「创建宝宝档案」引导，其余角色看到说明文案。
   有宝宝时：editor 及以上可在名字旁打开编辑弹窗。 */
import { useState } from 'react'
import { Button } from '@/components/ui'
import { Avatar } from '@/components/ui/primitives'
import { Icon } from '@/components/ui/Icon'
import { useCurrentBaby } from '@/lib/baby'
import { useAuth, hasRole } from '@/lib/auth'
import { ageString, ageMonths, ymd } from '@/lib/format'
import { useDiaries } from '@/features/timeline/api'
import { useMilestones } from '@/features/milestones/api'
import { useGrowth } from '@/features/growth/api'
import { BabyModal } from '@/features/baby/BabyModal'

export function HeroHeader() {
  const { baby, loading } = useCurrentBaby()
  const { user } = useAuth()
  const canEdit = hasRole(user, 'editor')
  const [creating, setCreating] = useState(false)
  const [editing, setEditing] = useState(false)

  const { data: diaries } = useDiaries(baby?.id)
  const { data: milestones } = useMilestones(baby?.id)
  const { data: growth } = useGrowth(baby?.id)

  // 无宝宝：加载中不渲染（避免空态闪烁）；加载完成后给出引导/说明
  if (!baby) {
    if (loading) return null
    return (
      <div className="hero" style={{ alignItems: 'center' }}>
        <Avatar user={{ initial: '一', tone: 'var(--primary)' }} size={76} />
        <div>
          <div className="h-eyebrow" style={{ color: 'var(--primary)' }}>还没有宝宝档案</div>
          <h2>记录从这里开始</h2>
          <div className="age">
            {canEdit
              ? '创建宝宝档案后，日记、里程碑、成长曲线都会围绕 TA 展开。'
              : '管理员还没有创建宝宝档案，创建后这里会显示 TA 的成长信息。'}
          </div>
        </div>
        {canEdit && (
          <div className="hero-stats">
            <Button type="primary" icon={<Icon name="plus" size={16} />} onClick={() => setCreating(true)}>
              创建宝宝档案
            </Button>
          </div>
        )}
        {creating && <BabyModal mode="create" onClose={() => setCreating(false)} />}
      </div>
    )
  }

  const today = new Date().toISOString()
  const diaryCount = (diaries ?? []).filter((d) => !d.unlockAt).length
  const milestoneCount = (milestones ?? []).length
  const heights = (growth ?? []).filter((g) => g.type === 'height')
  const latestHeight = heights.length ? heights[heights.length - 1].value : null
  // 按剩余月数向下取整得到「还有几整年」，并钳制为非负（避免 18+ 时出现「-1 年」）
  const yearsToAdult = Math.max(0, Math.floor((18 * 12 - ageMonths(baby.birthday, today)) / 12))

  return (
    <div className="hero">
      <Avatar user={{ initial: '一', tone: 'var(--primary)' }} size={76} />
      <div>
        <div className="h-eyebrow" style={{ color: 'var(--primary)' }}>
          {ymd(baby.birthday)} 出生
        </div>
        <h2 style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {baby.name}{' '}
          {baby.nickname && (
            <span className="faint" style={{ fontSize: 16, fontWeight: 500 }}>
              小名 {baby.nickname}
            </span>
          )}
          {canEdit && (
            <Button
              type="text"
              shape="circle"
              onClick={() => setEditing(true)}
              aria-label="编辑宝宝档案"
              title="编辑宝宝档案"
              style={{ width: 30, height: 30 }}
              icon={<Icon name="edit" size={15} />}
            />
          )}
        </h2>
        <div className="age">
          {ageString(baby.birthday, today)} · 距 18 岁还有 {yearsToAdult} 年
        </div>
      </div>
      <div className="hero-stats">
        <div className="hero-stat">
          <div className="v">{diaryCount}</div>
          <div className="k">条日记</div>
        </div>
        <div className="hero-stat">
          <div className="v">{milestoneCount}</div>
          <div className="k">里程碑</div>
        </div>
        <div className="hero-stat">
          <div className="v">{latestHeight ?? '—'}</div>
          <div className="k">身高 cm</div>
        </div>
      </div>
      {editing && <BabyModal mode="edit" baby={baby} onClose={() => setEditing(false)} />}
    </div>
  )
}
