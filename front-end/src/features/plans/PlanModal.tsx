/* 学习计划表单弹窗：创建 / 编辑双模式。
   字段对齐后端契约：title（必填）/ status（未开始·进行中·已完成）/
   startAgeMonths · endAgeMonths（可选月龄区间，留空发 null）。
   不发送 babyId 之外的越权字段；status 走业务字段而非角色/状态权限。 */
import { useState } from 'react'
import { Modal } from '@/components/ui/Modal'
import { Icon } from '@/components/ui/Icon'
import { useToast } from '@/components/ui/Toast'
import { ApiError } from '@/lib/api'
import type { Plan, PlanStatus } from '@/lib/types'
import { useCreatePlan, useUpdatePlan, type PlanCreateDraft, type PlanUpdatePatch } from './api'

interface PlanModalProps {
  mode: 'create' | 'edit'
  babyId: string
  plan?: Plan
  onClose: () => void
}

const STATUS_OPTIONS: Array<{ value: PlanStatus; label: string }> = [
  { value: 'not_started', label: '未开始' },
  { value: 'active', label: '进行中' },
  { value: 'done', label: '已完成' },
]

/** 把月龄输入框的字符串转为 number|null（留空 / 非法 → null）。 */
function parseMonths(raw: string): number | null {
  const trimmed = raw.trim()
  if (!trimmed) return null
  const n = Number(trimmed)
  return Number.isFinite(n) ? n : null
}

export function PlanModal({ mode, babyId, plan, onClose }: PlanModalProps) {
  const showToast = useToast()
  const createPlan = useCreatePlan(babyId)
  const updatePlan = useUpdatePlan(babyId)

  const [title, setTitle] = useState(plan?.title ?? '')
  const [status, setStatus] = useState<PlanStatus>(plan?.status ?? 'not_started')
  const [startAge, setStartAge] = useState(
    plan?.startAgeMonths != null ? String(plan.startAgeMonths) : '',
  )
  const [endAge, setEndAge] = useState(plan?.endAgeMonths != null ? String(plan.endAgeMonths) : '')
  const [error, setError] = useState<string | null>(null)

  const busy = createPlan.isPending || updatePlan.isPending

  const submit = async () => {
    setError(null)
    const trimmedTitle = title.trim()
    if (!trimmedTitle) {
      setError('请填写计划标题')
      return
    }
    const start = parseMonths(startAge)
    const end = parseMonths(endAge)
    if (start != null && end != null && start > end) {
      setError('起始月龄不能大于结束月龄')
      return
    }

    try {
      if (mode === 'edit' && plan) {
        const patch: PlanUpdatePatch = {
          title: trimmedTitle,
          status,
          startAgeMonths: start,
          endAgeMonths: end,
        }
        await updatePlan.mutateAsync({ id: plan.id, patch })
        showToast('计划已更新')
      } else {
        const draft: PlanCreateDraft = {
          babyId,
          title: trimmedTitle,
          status,
          startAgeMonths: start,
          endAgeMonths: end,
        }
        await createPlan.mutateAsync(draft)
        showToast('计划已创建')
      }
      onClose()
    } catch (e) {
      setError(e instanceof ApiError ? e.message : '保存失败，请重试')
    }
  }

  return (
    <Modal
      title={mode === 'edit' ? '编辑学习计划' : '新建学习计划'}
      onClose={onClose}
      icon={<Icon name="plan" size={16} />}
      maxWidth={460}
      foot={
        <>
          <button className="btn btn-ghost" onClick={onClose} disabled={busy}>
            取消
          </button>
          <button className="btn btn-primary" onClick={() => void submit()} disabled={busy}>
            {busy ? '保存中…' : mode === 'edit' ? '保存修改' : '创建'}
          </button>
        </>
      }
    >
      {error && (
        <div
          className="letter-sealed-note"
          style={{ background: 'color-mix(in oklab, #d14343 12%, var(--surface-2))', color: '#a33', marginBottom: 16 }}
        >
          <Icon name="lock" size={16} style={{ flex: '0 0 auto', marginTop: 1 }} /> {error}
        </div>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault()
          void submit()
        }}
      >
        <div className="field">
          <label>计划标题</label>
          <input
            className="input"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="如：学会自主阅读"
            maxLength={80}
          />
        </div>
        <div className="field">
          <label>状态</label>
          <select className="select" value={status} onChange={(e) => setStatus(e.target.value as PlanStatus)}>
            {STATUS_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label>起始月龄（可选）</label>
          <input
            className="input"
            type="number"
            min={0}
            value={startAge}
            onChange={(e) => setStartAge(e.target.value)}
            placeholder="如：12"
          />
        </div>
        <div className="field">
          <label>结束月龄（可选）</label>
          <input
            className="input"
            type="number"
            min={0}
            value={endAge}
            onChange={(e) => setEndAge(e.target.value)}
            placeholder="如：24"
          />
        </div>
        {/* 隐藏提交按钮：让回车在输入框内也能提交表单 */}
        <button type="submit" hidden />
      </form>
    </Modal>
  )
}
