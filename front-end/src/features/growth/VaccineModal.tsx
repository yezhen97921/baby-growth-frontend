/* 新增疫苗提醒弹窗。字段对齐后端契约：name（必填）/ dueDate（必填，date）。 */
import { useState } from 'react'
import dayjs from 'dayjs'
import { Alert, Button, DatePicker, Input } from '@/components/ui'
import { Modal } from '@/components/ui/Modal'
import { Icon } from '@/components/ui/Icon'
import { useToast } from '@/components/ui/Toast'
import { ApiError } from '@/lib/api'
import { ymd } from '@/lib/format'
import { useCreateVaccine, type VaccineDraft } from './api'

interface VaccineModalProps {
  babyId: string
  onClose: () => void
}

/** 今日 YYYY-MM-DD，作为提醒日期默认值。 */
function todayYmd(): string {
  return ymd(new Date().toISOString())
}

export function VaccineModal({ babyId, onClose }: VaccineModalProps) {
  const showToast = useToast()
  const createVaccine = useCreateVaccine(babyId)

  const [name, setName] = useState('')
  const [dueDate, setDueDate] = useState(todayYmd())
  const [error, setError] = useState<string | null>(null)

  const busy = createVaccine.isPending

  const submit = async () => {
    setError(null)
    const trimmedName = name.trim()
    if (!trimmedName) {
      setError('请填写疫苗名称')
      return
    }
    if (!dueDate) {
      setError('请选择接种日期')
      return
    }

    const draft: VaccineDraft = {
      babyId,
      name: trimmedName,
      dueDate,
    }

    try {
      await createVaccine.mutateAsync(draft)
      showToast('提醒已添加')
      onClose()
    } catch (e) {
      setError(e instanceof ApiError ? e.message : '保存失败，请重试')
    }
  }

  return (
    <Modal
      title="新增疫苗提醒"
      onClose={onClose}
      icon={<Icon name="syringe" size={16} />}
      maxWidth={460}
      foot={
        <>
          <Button onClick={onClose} disabled={busy}>
            取消
          </Button>
          <Button type="primary" onClick={() => void submit()} loading={busy}>
            添加提醒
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
          <label>疫苗名称</label>
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="如：百白破第一针"
            maxLength={60}
          />
        </div>
        <div className="field">
          <label>接种日期</label>
          <DatePicker
            value={dueDate ? dayjs(dueDate) : null}
            onChange={(_, ds) => setDueDate(typeof ds === 'string' ? ds : '')}
            format="YYYY-MM-DD"
            style={{ width: '100%' }}
            placeholder="选择接种日期"
          />
        </div>
        {/* 隐藏提交按钮：让回车在输入框内也能提交表单 */}
        <button type="submit" hidden />
      </form>
    </Modal>
  )
}
