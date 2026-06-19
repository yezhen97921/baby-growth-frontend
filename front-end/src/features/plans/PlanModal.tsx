/* 学习计划表单弹窗：创建 / 编辑双模式。
   字段对齐后端契约：title（必填）/ status（未开始·进行中·已完成）/
   startAgeMonths · endAgeMonths（可选月龄区间，留空发 null）。
   不发送 babyId 之外的越权字段；status 走业务字段而非角色/状态权限。 */
import { useState } from 'react'
import { Alert, Button, Input, InputNumber, Select } from '@/components/ui'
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

export function PlanModal({ mode, babyId, plan, onClose }: PlanModalProps) {
  const showToast = useToast()
  const createPlan = useCreatePlan(babyId)
  const updatePlan = useUpdatePlan(babyId)

  const [title, setTitle] = useState(plan?.title ?? '')
  const [status, setStatus] = useState<PlanStatus>(plan?.status ?? 'not_started')
  const [startAge, setStartAge] = useState<number | null>(plan?.startAgeMonths ?? null)
  const [endAge, setEndAge] = useState<number | null>(plan?.endAgeMonths ?? null)
  const [error, setError] = useState<string | null>(null)

  const busy = createPlan.isPending || updatePlan.isPending

  const submit = async () => {
    setError(null)
    const trimmedTitle = title.trim()
    if (!trimmedTitle) {
      setError('请填写计划标题')
      return
    }
    const start = startAge
    const end = endAge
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
          <Button onClick={onClose} disabled={busy}>
            取消
          </Button>
          <Button type="primary" onClick={() => void submit()} loading={busy}>
            {mode === 'edit' ? '保存修改' : '创建'}
          </Button>
        </>
      }
    >
      {error && <Alert type="error" showIcon message={error} style={{ marginBottom: 16 }} />}
      <form
        onSubmit={(e) => {
          e.preventDefault()
          void submit()
        }}
      >
        <div className="field">
          <label>计划标题</label>
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="如：学会自主阅读"
            maxLength={80}
          />
        </div>
        <div className="field">
          <label>状态</label>
          <Select
            value={status}
            onChange={(v) => setStatus(v)}
            options={STATUS_OPTIONS}
            style={{ width: '100%' }}
          />
        </div>
        <div className="field">
          <label>起始月龄（可选）</label>
          <InputNumber
            value={startAge}
            onChange={(v) => setStartAge(typeof v === 'number' ? v : null)}
            min={0}
            placeholder="如：12"
            style={{ width: '100%' }}
          />
        </div>
        <div className="field">
          <label>结束月龄（可选）</label>
          <InputNumber
            value={endAge}
            onChange={(v) => setEndAge(typeof v === 'number' ? v : null)}
            min={0}
            placeholder="如：24"
            style={{ width: '100%' }}
          />
        </div>
        {/* 隐藏提交按钮：让回车在输入框内也能提交表单 */}
        <button type="submit" hidden />
      </form>
    </Modal>
  )
}
