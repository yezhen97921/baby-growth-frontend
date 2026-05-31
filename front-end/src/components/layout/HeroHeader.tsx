/* 宝宝信息头卡（仅时光轴页顶部）。移植自设计稿 app.jsx 的 HeroHeader。 */
import { Avatar } from '@/components/ui/primitives'
import { useCurrentBaby } from '@/lib/baby'
import { ageString, ageMonths, ymd } from '@/lib/format'
import { useDiaries } from '@/features/timeline/api'
import { useMilestones } from '@/features/milestones/api'
import { useGrowth } from '@/features/growth/api'

export function HeroHeader() {
  const { baby } = useCurrentBaby()
  const { data: diaries } = useDiaries(baby?.id)
  const { data: milestones } = useMilestones(baby?.id)
  const { data: growth } = useGrowth(baby?.id)

  if (!baby) return null

  const today = new Date().toISOString()
  const diaryCount = (diaries ?? []).filter((d) => !d.unlockAt).length
  const milestoneCount = (milestones ?? []).length
  const heights = (growth ?? []).filter((g) => g.type === 'height')
  const latestHeight = heights.length ? heights[heights.length - 1].value : null
  const yearsToAdult = 18 - Math.floor(ageMonths(baby.birthday, today) / 12)

  return (
    <div className="hero">
      <Avatar user={{ initial: '一', tone: 'var(--primary)' }} size={76} />
      <div>
        <div className="h-eyebrow" style={{ color: 'var(--primary)' }}>
          {ymd(baby.birthday)} 出生
        </div>
        <h2>
          {baby.name}{' '}
          {baby.nickname && (
            <span className="faint" style={{ fontSize: 16, fontWeight: 500 }}>
              小名 {baby.nickname}
            </span>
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
    </div>
  )
}
