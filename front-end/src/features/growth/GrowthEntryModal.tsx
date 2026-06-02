/* 录入测量弹窗：身高 / 体重 / 头围。字段对齐后端契约：
   type（必填）/ value（必填，>0）/ measureDate（必填，date，默认今天）。 */
import { useState } from 'react'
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
  const [value, setValue] = useState('')
  const [measureDate, setMeasureDate] = useState(todayYmd())
  const [error, setError] = useState<string | null>(null)

  const busy = createGrowth.isPending

  const submit = async () => {
    setError(null)
    if (!measureDate) {
      setError('请选择测量日期')
      return
    }
    const num = Number(value)
    if (!value.trim() || !Number.isFinite(num) || num <= 0) {
      setError('请填写大于 0 的测量数值')
      return
    }

    const draft: GrowthDraft = {
      babyId,
      type,
      value: num,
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
          <button className="btn btn-ghost" onClick={onClose} disabled={busy}>
            取消
          </button>
          <button className="btn btn-primary" onClick={() => void submit()} disabled={busy}>
            {busy ? '保存中…' : '录入'}
          </button>
        </>
      }
    >
      {error && (
        <div
          className="letter-sealed-note"
          style={{ background: 'color-mix(in oklab, #d14343 12%, var(--surface-2))', color: '#a33', marginBottom: 16 }}
        >
          <Icon name="x" size={16} style={{ flex: '0 0 auto', marginTop: 1 }} /> {error}
        </div>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault()
          void submit()
        }}
      >
        <div className="field">
          <label>测量日期</label>
          <input
            className="input"
            type="date"
            required
            value={measureDate}
            max={todayYmd()}
            onChange={(e) => setMeasureDate(e.target.value)}
          />
        </div>
        <div className="field">
          <label>测量项目</label>
          <select className="select" value={type} onChange={(e) => setType(e.target.value as GrowthMetric)}>
            {METRIC_OPTIONS.map((k) => (
              <option key={k} value={k}>
                {METRIC_META[k].label}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label>测量数值（{METRIC_META[type].unit}）</label>
          <input
            className="input"
            type="number"
            step={0.1}
            min={0}
            required
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder={`单位：${METRIC_META[type].unit}`}
          />
        </div>
        {/* 隐藏提交按钮：让回车在输入框内也能提交表单 */}
        <button type="submit" hidden />
      </form>
    </Modal>
  )
}
