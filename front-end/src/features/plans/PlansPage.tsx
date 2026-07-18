/* ============================================================
   PlansPage.tsx  —  学习计划: 任务打卡 + 完成率
   ============================================================ */
import { useState } from 'react'
import { Button, Input, Loading } from '@/components/ui'
import { Icon } from '@/components/ui/Icon'
import { Ring, Empty } from '@/components/ui/primitives'
import { useToast } from '@/components/ui/Toast'
import { useAuth, hasRole } from '@/lib/auth'
import { ApiError } from '@/lib/api'
import { useCurrentBaby } from '@/lib/baby'
import { fmtDate } from '@/lib/format'
import { usePlans, useToggleTask, useAddTask, useDeletePlan, useDeleteTask } from '@/features/plans/api'
import { PlanModal } from '@/features/plans/PlanModal'
import type { Plan, PlanTask, PlanStatus } from '@/lib/types'

type ShowToast = (message: string) => void
type OnMutationError = (e: unknown) => void
interface ToggleCallbacks {
  onSuccess?: () => void
  onError?: () => void
}
type ToggleFn = (planId: string, task: PlanTask, cb?: ToggleCallbacks) => void
interface AddTaskCallbacks {
  onSuccess?: () => void
  onError?: (e: unknown) => void
}
type AddTaskFn = (planId: string, title: string, cb?: AddTaskCallbacks) => void
type DeletePlanFn = (plan: Plan) => void
type DeleteTaskFn = (planId: string, task: PlanTask) => void

const STATUS_META: Record<PlanStatus, { label: string; cls: string }> = {
  active: { label: '进行中', cls: 'active' },
  done: { label: '已结束', cls: 'done' },
  not_started: { label: '未开始', cls: 'todo' },
}

interface PlanCardProps {
  plan: Plan
  role: string | undefined
  canEdit: boolean
  onToggle: ToggleFn
  onAddTask: AddTaskFn
  onEdit: (plan: Plan) => void
  onDeletePlan: DeletePlanFn
  onDeleteTask: DeleteTaskFn
  showToast: ShowToast
  onMutationError: OnMutationError
}

function PlanCard({ plan, role, canEdit, onToggle, onAddTask, onEdit, onDeletePlan, onDeleteTask, showToast, onMutationError }: PlanCardProps) {
  const canCheck = role === 'admin'
  const [justId, setJustId] = useState<string | null>(null)
  const [taskTitle, setTaskTitle] = useState('')
  const [adding, setAdding] = useState(false)
  const doneCount = plan.tasks.filter((t) => t.isDone).length
  const pct = plan.tasks.length ? doneCount / plan.tasks.length : 0
  const meta = STATUS_META[plan.status]

  const addTask = () => {
    const title = taskTitle.trim()
    if (!title || adding) return
    setAdding(true)
    onAddTask(plan.id, title, {
      onSuccess: () => {
        setTaskTitle('')
        setAdding(false)
        showToast('任务已添加')
      },
      onError: (e) => {
        setAdding(false)
        onMutationError(e)
      },
    })
  }

  const toggle = (t: PlanTask) => {
    if (!canCheck) {
      showToast('只有管理员/编辑者可管理计划')
      return
    }
    const markingDone = !t.isDone
    // 成功后才显示打卡动画与 toast；失败时给出错误提示（避免「假成功」）
    onToggle(plan.id, t, {
      onSuccess: () => {
        if (markingDone) {
          setJustId(t.id)
          setTimeout(() => setJustId(null), 340)
          showToast('打卡成功 · ' + t.title)
        }
      },
      onError: () => showToast('打卡失败，请重试'),
    })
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
        <div className="plan-status" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span className={'badge ' + meta.cls}>{meta.label}</span>
          {canEdit && (
            <>
              <Button
                type="text"
                shape="circle"
                onClick={() => onEdit(plan)}
                aria-label="编辑计划"
                title="编辑"
                icon={<Icon name="edit" size={16} />}
              />
              <Button
                type="text"
                shape="circle"
                danger
                onClick={() => onDeletePlan(plan)}
                aria-label="移除计划"
                title="移除"
                icon={<Icon name="trash" size={16} />}
              />
            </>
          )}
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
            {t.isDone && t.doneAt && <span className="task-when">{fmtDate(t.doneAt)}</span>}
            {canEdit && (
              <Button
                type="text"
                shape="circle"
                size="small"
                danger
                onClick={() => onDeleteTask(plan.id, t)}
                aria-label="移除任务"
                title="移除"
                icon={<Icon name="trash" size={14} />}
              />
            )}
          </div>
        ))}
      </div>
      {canEdit && (
        <form
          className="card-pad"
          style={{ display: 'flex', gap: 8, borderTop: '1px solid var(--line)' }}
          onSubmit={(e) => {
            e.preventDefault()
            addTask()
          }}
        >
          <Input
            style={{ flex: 1 }}
            value={taskTitle}
            onChange={(e) => setTaskTitle(e.target.value)}
            placeholder="添加任务…"
            maxLength={80}
            disabled={adding}
          />
          <Button size="small" htmlType="submit" disabled={adding || !taskTitle.trim()}>
            <Icon name="plus" size={15} /> 添加任务
          </Button>
        </form>
      )}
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
  canEdit: boolean
  onToggle: ToggleFn
  onAddTask: AddTaskFn
  onCreate: () => void
  onEdit: (plan: Plan) => void
  onDeletePlan: DeletePlanFn
  onDeleteTask: DeleteTaskFn
  showToast: ShowToast
  onMutationError: OnMutationError
}

function Plans({
  plans,
  role,
  canEdit,
  onToggle,
  onAddTask,
  onCreate,
  onEdit,
  onDeletePlan,
  onDeleteTask,
  showToast,
  onMutationError,
}: PlansProps) {
  const total = plans.reduce((a, p) => a + p.tasks.length, 0)
  const done = plans.reduce((a, p) => a + p.tasks.filter((t) => t.isDone).length, 0)
  return (
    <div>
      <div className="page-head">
        <div className="h-eyebrow">学习计划</div>
        <h1>主动陪他长大</h1>
        <p>把「希望陪他做到的事」拆成阶段计划与任务，打卡即更新完成率。比被动记录多一份主动规划。</p>
        {canEdit && (
          <Button type="primary" onClick={onCreate} style={{ marginTop: 12 }} icon={<Icon name="plus" size={16} />}>
            新建计划
          </Button>
        )}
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

      {plans.length === 0 ? (
        <Empty>还没有学习计划</Empty>
      ) : (
        plans.map((p) => (
          <PlanCard
            key={p.id}
            plan={p}
            role={role}
            canEdit={canEdit}
            onToggle={onToggle}
            onAddTask={onAddTask}
            onEdit={onEdit}
            onDeletePlan={onDeletePlan}
            onDeleteTask={onDeleteTask}
            showToast={showToast}
            onMutationError={onMutationError}
          />
        ))
      )}
    </div>
  )
}

type ModalState = { mode: 'create' } | { mode: 'edit'; plan: Plan } | null

export function PlansPage() {
  const { user } = useAuth()
  const role = user?.role
  const canEdit = hasRole(user, 'admin')
  const showToast = useToast()
  const [modal, setModal] = useState<ModalState>(null)
  const { baby, loading: babyLoading } = useCurrentBaby()
  const { data: plans, isLoading: plansLoading } = usePlans(baby?.id)
  const toggle = useToggleTask(baby?.id)
  const addTask = useAddTask(baby?.id)
  const deletePlan = useDeletePlan(baby?.id)
  const deleteTask = useDeleteTask(baby?.id)

  if (babyLoading || plansLoading) return <Loading />
  if (!baby) return <Empty>请先创建宝宝档案</Empty>

  const onMutationError: OnMutationError = (e) =>
    showToast(e instanceof ApiError ? e.message : '操作失败')

  const onToggle: ToggleFn = (planId, task, cb) => {
    toggle.mutate(
      { planId, taskId: task.id, done: !task.isDone },
      { onSuccess: () => cb?.onSuccess?.(), onError: () => cb?.onError?.() },
    )
  }

  const onAddTask: AddTaskFn = (planId, title, cb) => {
    addTask.mutate(
      { planId, title },
      { onSuccess: () => cb?.onSuccess?.(), onError: (e) => cb?.onError?.(e) },
    )
  }

  const onDeletePlan: DeletePlanFn = (plan) => {
    if (deletePlan.isPending) return // 防止连点重复触发删除
    if (!window.confirm('确定移除这个学习计划？其下所有任务将一并移除。')) return
    deletePlan.mutate(plan.id, {
      onSuccess: () => showToast('计划已移除'),
      onError: onMutationError,
    })
  }

  const onDeleteTask: DeleteTaskFn = (planId, task) => {
    if (deleteTask.isPending) return // 防止连点重复触发删除
    if (!window.confirm('确定移除这个任务？')) return
    deleteTask.mutate(
      { planId, taskId: task.id },
      {
        onSuccess: () => showToast('任务已移除'),
        onError: onMutationError,
      },
    )
  }

  return (
    <>
      <Plans
        plans={plans ?? []}
        role={role}
        canEdit={canEdit}
        onToggle={onToggle}
        onAddTask={onAddTask}
        onCreate={() => setModal({ mode: 'create' })}
        onEdit={(plan) => setModal({ mode: 'edit', plan })}
        onDeletePlan={onDeletePlan}
        onDeleteTask={onDeleteTask}
        showToast={showToast}
        onMutationError={onMutationError}
      />
      {modal && (
        <PlanModal
          mode={modal.mode}
          babyId={baby.id}
          plan={modal.mode === 'edit' ? modal.plan : undefined}
          onClose={() => setModal(null)}
        />
      )}
    </>
  )
}
