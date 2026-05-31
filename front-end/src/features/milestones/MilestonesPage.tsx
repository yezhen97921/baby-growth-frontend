/* ============================================================
   MilestonesPage —  里程碑: 按月龄时间线
   ============================================================ */
import { Icon } from '@/components/ui/Icon'
import { Photo, Empty } from '@/components/ui/primitives'
import { useToast } from '@/components/ui/Toast'
import { useAuth } from '@/lib/auth'
import { useCurrentBaby } from '@/lib/baby'
import { fmtDate, ageMonths, ageLabel } from '@/lib/format'
import { useMilestones, useCreateMilestone, MS_PRESETS } from '@/features/milestones/api'
import type { Milestone } from '@/lib/types'

export function MilestonesPage() {
  const { user } = useAuth()
  const role = user?.role
  const { baby, loading } = useCurrentBaby()
  const showToast = useToast()
  const { data: milestones, isLoading } = useMilestones(baby?.id)
  const create = useCreateMilestone(baby?.id)

  const canEdit = role === 'admin' || role === 'editor'

  if (loading || isLoading) return <div className="muted">加载中…</div>
  if (!baby || !milestones || milestones.length === 0) return <Empty>还没有里程碑</Empty>

  const birthday = baby.birthday
  const sorted = [...milestones].sort(
    (a, b) => new Date(b.happenedAt).getTime() - new Date(a.happenedAt).getTime(),
  )

  const addPreset = (name: string) => {
    create.mutate({
      babyId: baby.id,
      title: name,
      happenedAt: new Date().toISOString().slice(0, 10),
      isCustom: true,
    })
    showToast('已添加里程碑 · ' + name)
  }

  const monthsOf = (m: Milestone) => m.ageMonths ?? ageMonths(birthday, m.happenedAt)

  return (
    <div>
      <div className="page-head">
        <div className="h-eyebrow">里程碑</div>
        <h1>成长大事记</h1>
        <p>进一的每一个「第一次」，按月龄排在一条线上。{canEdit ? '' : '家庭成员与访客可浏览，管理与编辑由管理员/编辑者维护。'}</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 280px', gap: 30, alignItems: 'start' }} className="ms-layout">
        <div className="ms-rail">
          {sorted.map(m => {
            const months = monthsOf(m)
            return (
              <div className={'ms-node done'} key={m.id}>
                <div className="ms-age">{ageLabel(months)} · {fmtDate(m.happenedAt)} {new Date(m.happenedAt).getFullYear()}{m.isCustom ? ' · 自定义' : ''}</div>
                <div className="ms-card">
                  {m.media.length > 0 ? <Photo label={m.title} src={m.media[0].url} /> : (
                    <div className="ph" style={{ width: 92, height: 72, background: 'var(--surface-2)' }}><span style={{ background: 'none' }}><Icon name="star" size={20} /></span></div>
                  )}
                  <div>
                    <h4>{m.title}</h4>
                    <div className="muted" style={{ fontSize: 13 }}>{m.media.length > 0 ? '已关联 1 个媒体证据' : '暂无媒体证据'}</div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        <aside className="aside" style={{ position: 'sticky', top: 90 }}>
          <div className="card card-pad">
            <div className="h-eyebrow" style={{ marginBottom: 4 }}>里程碑进度</div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, margin: '6px 0 2px' }}>
              <span className="num" style={{ fontSize: 34, fontWeight: 700 }}>{milestones.length}</span>
              <span className="muted" style={{ fontSize: 13 }}>个已达成</span>
            </div>
            <div className="muted" style={{ fontSize: 13 }}>最近：{sorted[0]?.title}</div>
          </div>

          {canEdit && (
            <div className="card card-pad">
              <div className="h-eyebrow" style={{ marginBottom: 12 }}>预设 · 点一下添加</div>
              <div className="ms-grid">
                {MS_PRESETS.map(p => (
                  <button key={p} className="ms-preset" onClick={() => addPreset(p)}>
                    <span className="ms-emoji"><Icon name="plus" size={22} /></span>{p}
                  </button>
                ))}
              </div>
              <div className="faint" style={{ fontSize: 12, marginTop: 12, textAlign: 'center' }}>也可自定义任意事件</div>
            </div>
          )}
        </aside>
      </div>
    </div>
  )
}
