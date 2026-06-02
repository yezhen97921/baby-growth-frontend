/* ============================================================
   MilestonesPage —  里程碑: 按月龄时间线
   里程碑为手动记录（非系统自动统计）；月龄由后端按生日+发生日期自动算。
   ============================================================ */
import { useState } from 'react'
import { Button } from 'antd'
import { Icon } from '@/components/ui/Icon'
import { Photo, Empty } from '@/components/ui/primitives'
import { useToast } from '@/components/ui/Toast'
import { ApiError } from '@/lib/api'
import { useAuth, hasRole } from '@/lib/auth'
import { useCurrentBaby } from '@/lib/baby'
import { fmtDate, fmtYear, ageMonths, ageLabel } from '@/lib/format'
import { useMilestones, useCreateMilestone, useDeleteMilestone, MS_PRESETS } from '@/features/milestones/api'
import { MilestoneModal } from '@/features/milestones/MilestoneModal'
import type { Milestone } from '@/lib/types'

export function MilestonesPage() {
  const { user } = useAuth()
  const { baby, loading } = useCurrentBaby()
  const showToast = useToast()
  const { data: milestones, isLoading } = useMilestones(baby?.id)
  const create = useCreateMilestone(baby?.id)
  const del = useDeleteMilestone(baby?.id)
  const [editing, setEditing] = useState<Milestone | null>(null)
  const [adding, setAdding] = useState(false)

  const canEdit = hasRole(user, 'editor')
  const onMutationError = (e: unknown) => showToast(e instanceof ApiError ? e.message : '操作失败')

  if (loading || isLoading) return <div className="muted">加载中…</div>
  // ⚠️ 不要在「列表为空」时整页 return：否则添加入口（预设/自定义）也会被挡掉，
  // 形成「没有里程碑就永远加不了第一个」的死锁。仅在「没有宝宝档案」时给出专门提示。
  if (!baby) return <Empty>还没有宝宝档案</Empty>

  const birthday = baby.birthday
  const list = milestones ?? []
  const sorted = [...list].sort(
    (a, b) => new Date(b.happenedAt).getTime() - new Date(a.happenedAt).getTime(),
  )

  const addPreset = (name: string) => {
    if (create.isPending) return // 防止连点造成同一预设重复创建
    create.mutate(
      {
        babyId: baby.id,
        title: name,
        happenedAt: new Date().toISOString().slice(0, 10),
        isCustom: false, // 预设里程碑非自定义
      },
      {
        onSuccess: () => showToast('已添加里程碑 · ' + name),
        onError: (e) => showToast(e instanceof Error ? e.message : '添加失败，请重试'),
      },
    )
  }

  const monthsOf = (m: Milestone) => m.ageMonths ?? ageMonths(birthday, m.happenedAt)

  const removeMilestone = (m: Milestone) => {
    if (del.isPending) return // 防止连点重复触发删除
    if (!window.confirm('确定删除这个里程碑？')) return
    del.mutate(m.id, {
      onSuccess: () => showToast('里程碑已删除'),
      onError: onMutationError,
    })
  }

  return (
    <div>
      <div
        className="page-head"
        style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}
      >
        <div>
          <div className="h-eyebrow">里程碑</div>
          <h1>成长大事记</h1>
          <p>
            进一的每一个「第一次」，按月龄排在一条线上。
            {canEdit ? '点「添加」记一条，月龄会按生日自动算。' : '家庭成员与访客可浏览，管理与编辑由管理员/编辑者维护。'}
          </p>
        </div>
        {canEdit && (
          <Button type="primary" icon={<Icon name="plus" size={16} />} onClick={() => setAdding(true)}>
            添加里程碑
          </Button>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 280px', gap: 30, alignItems: 'start' }} className="ms-layout">
        <div className="ms-rail">
          {sorted.length === 0 ? (
            <Empty label="还没有里程碑">
              {canEdit ? '点右上角「添加里程碑」，或用右侧预设记录第一个「第一次」。' : '管理员 / 编辑者添加后，会按月龄排在这条线上。'}
            </Empty>
          ) : (
            sorted.map((m) => {
              const months = monthsOf(m)
              const cover = m.media?.[0] // 后端当前不返回 media，按 undefined 防御
              return (
                <div className={'ms-node done'} key={m.id}>
                  <div className="ms-age">
                    {ageLabel(months)} · {fmtDate(m.happenedAt)} {fmtYear(m.happenedAt)}
                    {m.isCustom ? ' · 自定义' : ''}
                  </div>
                  <div className="ms-card" style={{ position: 'relative' }}>
                    {cover ? (
                      <Photo label={m.title} src={cover.url} />
                    ) : (
                      <div className="ph" style={{ width: 92, height: 72, background: 'var(--surface-2)' }}>
                        <span style={{ background: 'none' }}>
                          <Icon name="star" size={20} />
                        </span>
                      </div>
                    )}
                    <div>
                      <h4>{m.title}</h4>
                      <div className="muted" style={{ fontSize: 13 }}>
                        {cover ? '已关联 1 个媒体证据' : '暂无媒体证据'}
                      </div>
                    </div>
                    {canEdit && (
                      <div style={{ position: 'absolute', top: 8, right: 8, display: 'flex', gap: 4 }}>
                        <Button
                          type="text"
                          shape="circle"
                          onClick={() => setEditing(m)}
                          aria-label="编辑里程碑"
                          title="编辑"
                          icon={<Icon name="edit" size={16} />}
                        />
                        <Button
                          type="text"
                          shape="circle"
                          danger
                          onClick={() => removeMilestone(m)}
                          disabled={del.isPending}
                          aria-label="删除里程碑"
                          title="删除"
                          icon={<Icon name="trash" size={16} />}
                        />
                      </div>
                    )}
                  </div>
                </div>
              )
            })
          )}
        </div>

        <aside className="aside" style={{ position: 'sticky', top: 90 }}>
          <div className="card card-pad">
            <div className="h-eyebrow" style={{ marginBottom: 4 }}>里程碑进度</div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, margin: '6px 0 2px' }}>
              <span className="num" style={{ fontSize: 34, fontWeight: 700 }}>{list.length}</span>
              <span className="muted" style={{ fontSize: 13 }}>个已达成</span>
            </div>
            <div className="muted" style={{ fontSize: 13 }}>最近：{sorted[0]?.title ?? '—'}</div>
          </div>

          {canEdit && (
            <div className="card card-pad">
              <div className="h-eyebrow" style={{ marginBottom: 12 }}>预设 · 点一下添加（记为今天）</div>
              <div className="ms-grid">
                {MS_PRESETS.map((p) => (
                  <button key={p} className="ms-preset" disabled={create.isPending} onClick={() => addPreset(p)}>
                    <span className="ms-emoji"><Icon name="plus" size={22} /></span>
                    {p}
                  </button>
                ))}
              </div>
              <Button
                size="small"
                style={{ width: '100%', marginTop: 12 }}
                onClick={() => setAdding(true)}
                icon={<Icon name="plus" size={14} />}
              >
                自定义里程碑（可填日期）
              </Button>
            </div>
          )}
        </aside>
      </div>

      {adding && <MilestoneModal babyId={baby.id} onClose={() => setAdding(false)} />}
      {editing && <MilestoneModal babyId={baby.id} milestone={editing} onClose={() => setEditing(null)} />}
    </div>
  )
}
