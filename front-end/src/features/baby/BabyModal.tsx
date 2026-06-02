/* 宝宝档案表单弹窗：创建 / 编辑双模式。
   字段对齐后端契约：name（必填）/ nickname（可选）/ birthday（必填，date）。
   头像暂不在此维护——上传管线（upload.ts）需要已存在的 babyId 且 ownerType 不含 'baby'，
   且当前 HeroHeader 未渲染 avatarUrl；待后端补 baby 头像直传后再加，避免上线无效字段。 */
import { useState } from 'react'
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
          <label>名字</label>
          <input
            className="input"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="宝宝的名字"
            maxLength={40}
          />
        </div>
        <div className="field">
          <label>小名（可选）</label>
          <input
            className="input"
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            placeholder="如：进进"
            maxLength={40}
          />
        </div>
        <div className="field">
          <label>出生日期</label>
          <input
            className="input"
            type="date"
            required
            value={birthday}
            max={todayYmd()}
            onChange={(e) => setBirthday(e.target.value)}
          />
        </div>
        {/* 隐藏提交按钮：让回车在输入框内也能提交表单 */}
        <button type="submit" hidden />
      </form>
    </Modal>
  )
}
