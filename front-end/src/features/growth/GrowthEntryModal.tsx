/* 录入测量弹窗：身高 / 体重 / 头围。字段对齐后端契约：
   type（必填）/ value（必填，>0）/ measureDate（必填，date，默认今天）。 */
import { useState } from 'react'
import dayjs from 'dayjs'
import { Alert, Button, DatePicker, InputNumber, Select } from '@/components/ui'
import { Modal } from '@/components/ui/Modal'
import { Icon } from '@/components/ui/Icon'
import { useToast } from '@/components/ui/Toast'
import { ApiError } from '@/lib/api'
import { ymd } from '@/lib/format'
import type { GrowthMetric } from '@/lib/types'
import { METRIC_META } from '@/features/growth/who'
import { useCreateGrowth, type GrowthDraft } from './api'

interface GrowthEntryModalProps {
  babyId: string
  onClose: () => void
}

const METRIC_OPTIONS: GrowthMetric[] = ['height', 'weight', 'head']

/** 今日 YYYY-MM-DD，用于默认测量日期与限制不晚于今天。 */
function todayYmd(): string {
  return ymd(new Date().toISOString())
}

export function GrowthEntryModal({ babyId, onClose }: GrowthEntryModalProps) {
  const showToast = useToast()
  const createGrowth = useCreateGrowth(babyId)

  const [type, setType] = useState<GrowthMetric>('height')
  const [value, setValue] = useState<number | null>(null)
  const [measureDate, setMeasureDate] = useState(todayYmd())
  const [error, setError] = useState<string | null>(null)

  const busy = createGrowth.isPending

  const submit = async () => {
    setError(null)
    if (!measureDate) {
      setError('请选择测量日期')
      return
    }
    if (value == null || value <= 0) {
      setError('请填写大于 0 的测量数值')
      return
    }

    const draft: GrowthDraft = {
      babyId,
      type,
      value,
      measureDate,
    }

    try {
      await createGrowth.mutateAsync(draft)
      showToast('已录入')
      onClose()
    } catch (e) {
      setError(e instanceof ApiError ? e.message : '保存失败，请重试')
    }
  }

  return (
    <Modal
      title="录入测量"
      onClose={onClose}
      icon={<Icon name="growth" size={16} />}
      maxWidth={460}
      foot={
        <>
          <Button onClick={onClose} disabled={busy}>
            取消
          </Button>
          <Button type="primary" onClick={() => void submit()} loading={busy}>
            录入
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
          <label>测量日期</label>
          <DatePicker
            value={measureDate ? dayjs(measureDate) : null}
            onChange={(_, ds) => setMeasureDate(typeof ds === 'string' ? ds : '')}
            format="YYYY-MM-DD"
            maxDate={dayjs(todayYmd())}
            style={{ width: '100%' }}
            placeholder="选择测量日期"
          />
        </div>
        <div className="field">
          <label>测量项目</label>
          <Select
            value={type}
            onChange={(v) => setType(v)}
            options={METRIC_OPTIONS.map((k) => ({ value: k, label: METRIC_META[k].label }))}
            style={{ width: '100%' }}
          />
        </div>
        <div className="field">
          <label>测量数值（{METRIC_META[type].unit}）</label>
          <InputNumber
            value={value}
            onChange={(v) => setValue(typeof v === 'number' ? v : null)}
            min={0}
            step={0.1}
            style={{ width: '100%' }}
            placeholder={`单位：${METRIC_META[type].unit}`}
          />
        </div>
        {/* 隐藏提交按钮：让回车在输入框内也能提交表单 */}
        <button type="submit" hidden />
      </form>
    </Modal>
  )
}
