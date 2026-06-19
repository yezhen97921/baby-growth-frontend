/* 里程碑表单弹窗：创建 / 编辑双模式。
   字段对齐后端契约：title（必填）/ happenedAt（date，必填）。
   月龄由后端按宝宝生日 + happenedAt 自动算，无需填写；编辑改日期后后端会重算。
   自定义创建标记 isCustom:true；仅做部分更新，绝不携带 role/status 等归属字段。 */
import { useState } from 'react'
import dayjs from 'dayjs'
import { Alert, Button, DatePicker, Input } from '@/components/ui'
import { Modal } from '@/components/ui/Modal'
import { Icon } from '@/components/ui/Icon'
import { useToast } from '@/components/ui/Toast'
import { ApiError } from '@/lib/api'
import { ymd } from '@/lib/format'
import type { Milestone } from '@/lib/types'
import { useCreateMilestone, useUpdateMilestone, type MilestonePatch } from './api'

interface MilestoneModalProps {
  babyId: string
  /** 传入则为编辑模式，否则为新建自定义里程碑。 */
  milestone?: Milestone
  onClose: () => void
}

/** 今日 YYYY-MM-DD，用作默认发生日期并限制不晚于今天。 */
function todayYmd(): string {
  return ymd(new Date().toISOString())
}

export function MilestoneModal({ babyId, milestone, onClose }: MilestoneModalProps) {
  const isEdit = !!milestone
  const showToast = useToast()
  const create = useCreateMilestone(babyId)
  const update = useUpdateMilestone(babyId)

  const [title, setTitle] = useState(milestone?.title ?? '')
  const [happenedAt, setHappenedAt] = useState(milestone ? ymd(milestone.happenedAt) : todayYmd())
  const [error, setError] = useState<string | null>(null)

  const busy = create.isPending || update.isPending

  const submit = async () => {
    setError(null)
    const trimmedTitle = title.trim()
    if (!trimmedTitle) {
      setError('请填写里程碑标题')
      return
    }
    if (!happenedAt) {
      setError('请填写发生日期')
      return
    }
    if (happenedAt > todayYmd()) {
      setError('发生日期不能晚于今天')
      return
    }

    try {
      if (isEdit && milestone) {
        const patch: MilestonePatch = { title: trimmedTitle, happenedAt }
        await update.mutateAsync({ id: milestone.id, patch })
        showToast('里程碑已更新')
      } else {
        await create.mutateAsync({ babyId, title: trimmedTitle, happenedAt, isCustom: true })
        showToast('已添加里程碑')
      }
      onClose()
    } catch (e) {
      setError(e instanceof ApiError ? e.message : '保存失败，请重试')
    }
  }

  return (
    <Modal
      title={isEdit ? '编辑里程碑' : '添加里程碑'}
      onClose={onClose}
      icon={<Icon name="milestone" size={16} />}
      maxWidth={460}
      foot={
        <>
          <Button onClick={onClose} disabled={busy}>
            取消
          </Button>
          <Button type="primary" onClick={() => void submit()} loading={busy}>
            {isEdit ? '保存修改' : '添加'}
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
          <label>标题</label>
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="如：第一次叫妈妈"
            maxLength={60}
          />
        </div>
        <div className="field">
          <label>发生日期</label>
          <DatePicker
            value={happenedAt ? dayjs(happenedAt) : null}
            onChange={(_, ds) => setHappenedAt(typeof ds === 'string' ? ds : '')}
            format="YYYY-MM-DD"
            maxDate={dayjs(todayYmd())}
            style={{ width: '100%' }}
            placeholder="选择发生日期"
          />
        </div>
        {/* 隐藏提交按钮：让回车在输入框内也能提交表单 */}
        <button type="submit" hidden />
      </form>
    </Modal>
  )
}
