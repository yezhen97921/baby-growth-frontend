/* ============================================================
   PlansPage.tsx  —  学习计划: 任务打卡 + 完成率
   ============================================================ */
import { useState } from 'react'
import { Icon } from '@/components/ui/Icon'
import { Ring, Empty } from '@/components/ui/primitives'
import { useToast } from '@/components/ui/Toast'
import { useAuth } from '@/lib/auth'
import { useCurrentBaby } from '@/lib/baby'
import { usePlans, useToggleTask } from '@/features/plans/api'
import type { Plan, PlanTask, PlanStatus } from '@/lib/types'

type ShowToast = (message: string) => void
type ToggleFn = (planId: string, task: PlanTask) => void

const STATUS_META: Record<PlanStatus, { label: string; cls: string }> = {
  active: { label: '进行中', cls: 'active' },
  done: { label: '已结束', cls: 'done' },
  not_started: { label: '未开始', cls: 'todo' },
}

interface PlanCardProps {
  plan: Plan
  role: string | undefined
  onToggle: ToggleFn
  showToast: ShowToast
}

function PlanCard({ plan, role, onToggle, showToast }: PlanCardProps) {
  const canCheck = role === 'admin' || role === 'editor'
  const [justId, setJustId] = useState<string | null>(null)
  const doneCount = plan.tasks.filter((t) => t.isDone).length
  const pct = plan.tasks.length ? doneCount / plan.tasks.length : 0
  const meta = STATUS_META[plan.status]

  const toggle = (t: PlanTask) => {
    if (!canCheck) {
      showToast('只有管理员/编辑者可管理计划')
      return
    }
    if (!t.isDone) {
      setJustId(t.id)
      setTimeout(() => setJustId(null), 340)
      showToast('打卡成功 · ' + t.title)
    }
    onToggle(plan.id, t)
  }

  return (
    <div className="card plan-card">
      <div className="plan-head">
        <Ring pct={pct} />
        <div className="plan-meta">
          <h3>{plan.title}</h3>
          <div className="sub">
            {plan.sub} · {doneCount}/{plan.tasks.length} 已完成
          </div>
        </div>
        <div className="plan-status">
          <span className={'badge ' + meta.cls}>{meta.label}</span>
        </div>
      </div>
      <div className="tasks">
        {plan.tasks.map((t) => (
          <div className={'task' + (t.isDone ? ' done' : '')} key={t.id}>
            <button
              className={'check' + (t.isDone ? ' on' : '') + (justId === t.id ? ' just' : '')}
              onClick={() => toggle(t)}
              aria-label="打卡"
            >
              <Icon name="check" size={15} />
            </button>
            <span className="task-title">{t.title}</span>
            {t.isDone && t.doneAt && <span className="task-when">{t.doneAt}</span>}
          </div>
        ))}
      </div>
      {plan.status === 'done' && plan.reviewNote && (
        <div className="card-pad" style={{ borderTop: '1px solid var(--line)', background: 'var(--surface-2)' }}>
          <div className="h-eyebrow" style={{ marginBottom: 6 }}>
            复盘笔记
          </div>
          <div className="serif" style={{ fontSize: 15 }}>
            {plan.reviewNote}
          </div>
        </div>
      )}
    </div>
  )
}

interface PlansProps {
  plans: Plan[]
  role: string | undefined
  onToggle: ToggleFn
  showToast: ShowToast
}

function Plans({ plans, role, onToggle, showToast }: PlansProps) {
  const total = plans.reduce((a, p) => a + p.tasks.length, 0)
  const done = plans.reduce((a, p) => a + p.tasks.filter((t) => t.isDone).length, 0)
  return (
    <div>
      <div className="page-head">
        <div className="h-eyebrow">学习计划</div>
        <h1>主动陪他长大</h1>
        <p>把「希望陪他做到的事」拆成阶段计划与任务，打卡即更新完成率。比被动记录多一份主动规划。</p>
      </div>

      <div className="metric-cards" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
        <div className="card metric">
          <div className="k">进行中计划</div>
          <div className="v">{plans.filter((p) => p.status === 'active').length}</div>
        </div>
        <div className="card metric">
          <div className="k">累计任务</div>
          <div className="v">{total}</div>
        </div>
        <div className="card metric">
          <div className="k">总完成率</div>
          <div className="v">
            {total === 0 ? 0 : Math.round((done / total) * 100)}
            <small>%</small>
          </div>
        </div>
      </div>

      {plans.map((p) => (
        <PlanCard key={p.id} plan={p} role={role} onToggle={onToggle} showToast={showToast} />
      ))}
    </div>
  )
}

export function PlansPage() {
  const { user } = useAuth()
  const role = user?.role
  const showToast = useToast()
  const { baby, loading: babyLoading } = useCurrentBaby()
  const { data: plans, isLoading: plansLoading } = usePlans(baby?.id)
  const toggle = useToggleTask(baby?.id)

  if (babyLoading || plansLoading) return <div className="muted">加载中…</div>
  if (!plans || plans.length === 0) return <Empty>还没有学习计划</Empty>

  const onToggle: ToggleFn = (planId, task) => {
    toggle.mutate({ planId, taskId: task.id, done: !task.isDone })
  }

  return <Plans plans={plans} role={role} onToggle={onToggle} showToast={showToast} />
}
