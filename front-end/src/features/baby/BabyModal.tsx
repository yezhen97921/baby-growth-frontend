/* 宝宝档案表单弹窗：创建 / 编辑双模式。控件用 antd（Input/DatePicker/Button/Alert）。
   字段对齐后端契约：name（必填）/ nickname（可选）/ birthday（必填，date）。
   头像暂不在此维护（上传管线需已存在 babyId 且 ownerType 不含 'baby'）。
   ⚠️ 不含 role/status——权限只走 admin 审批接口。 */
import { useState } from 'react'
import dayjs from 'dayjs'
import { Alert, Button, DatePicker, Input } from '@/components/ui'
import { Modal } from '@/components/ui/Modal'
import { Icon } from '@/components/ui/Icon'
import { useToast } from '@/components/ui/Toast'
import { ApiError } from '@/lib/api'
import { ymd } from '@/lib/format'
import type { Baby } from '@/lib/types'
import { useCreateBaby, useUpdateBaby, type BabyDraft } from './api'

interface BabyModalProps {
  mode: 'create' | 'edit'
  baby?: Baby
  onClose: () => void
}

/** 今日 YYYY-MM-DD，用于限制生日不晚于今天。 */
function todayYmd(): string {
  return ymd(new Date().toISOString())
}

export function BabyModal({ mode, baby, onClose }: BabyModalProps) {
  const showToast = useToast()
  const createBaby = useCreateBaby()
  const updateBaby = useUpdateBaby()

  const [name, setName] = useState(baby?.name ?? '')
  const [nickname, setNickname] = useState(baby?.nickname ?? '')
  const [birthday, setBirthday] = useState(baby?.birthday ? ymd(baby.birthday) : '')
  const [error, setError] = useState<string | null>(null)

  const busy = createBaby.isPending || updateBaby.isPending

  const submit = async () => {
    setError(null)
    const trimmedName = name.trim()
    if (!trimmedName) {
      setError('请填写宝宝的名字')
      return
    }
    if (!birthday) {
      setError('请填写出生日期')
      return
    }
    if (birthday > todayYmd()) {
      setError('出生日期不能晚于今天')
      return
    }

    const draft: BabyDraft = {
      name: trimmedName,
      nickname: nickname.trim() || null,
      birthday,
    }

    try {
      if (mode === 'edit' && baby) {
        await updateBaby.mutateAsync({ id: baby.id, patch: draft })
        showToast('宝宝档案已更新')
      } else {
        await createBaby.mutateAsync(draft)
        showToast('宝宝档案已创建')
      }
      onClose()
    } catch (e) {
      setError(e instanceof ApiError ? e.message : '保存失败，请重试')
    }
  }

  return (
    <Modal
      title={mode === 'edit' ? '编辑宝宝档案' : '创建宝宝档案'}
      onClose={onClose}
      icon={<Icon name="star" size={16} />}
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
          <label>名字</label>
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="宝宝的名字" maxLength={40} />
        </div>
        <div className="field">
          <label>小名（可选）</label>
          <Input value={nickname} onChange={(e) => setNickname(e.target.value)} placeholder="如：进进" maxLength={40} />
        </div>
        <div className="field">
          <label>出生日期</label>
          <DatePicker
            value={birthday ? dayjs(birthday) : null}
            onChange={(_, ds) => setBirthday(typeof ds === 'string' ? ds : '')}
            format="YYYY-MM-DD"
            maxDate={dayjs(todayYmd())}
            style={{ width: '100%' }}
            placeholder="选择出生日期"
          />
        </div>
        {/* 隐藏提交按钮：让回车在输入框内也能提交表单 */}
        <button type="submit" hidden />
      </form>
    </Modal>
  )
}
