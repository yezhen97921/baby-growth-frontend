/* 编辑个人资料：仅改称呼（name）。PATCH /api/users/me（fastapi-users 非信封端点）。
   ⚠️ 不含 role/status——角色/状态只由管理员审批接口变更（自助更新入参不得越权）。 */
import { useState } from 'react'
import { Modal } from '@/components/ui/Modal'
import { Icon } from '@/components/ui/Icon'
import { useToast } from '@/components/ui/Toast'
import { api, ApiError } from '@/lib/api'
import { useAuth } from '@/lib/auth'

export function ProfileModal({ onClose }: { onClose: () => void }) {
  const { user, refresh } = useAuth()
  const showToast = useToast()
  const [name, setName] = useState(user?.name ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async () => {
    const trimmed = name.trim()
    if (!trimmed) {
      setError('请填写称呼')
      return
    }
    setError(null)
    setBusy(true)
    try {
      await api.patch('/users/me', { name: trimmed })
      await refresh() // 重新拉取 /users/me，刷新顶栏/侧栏显示
      showToast('资料已更新')
      onClose()
    } catch (e) {
      setError(e instanceof ApiError ? e.message : '保存失败，请重试')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      title="编辑资料"
      icon={<Icon name="settings" size={16} />}
      onClose={onClose}
      maxWidth={420}
      foot={
        <>
          <button className="btn btn-ghost" onClick={onClose} disabled={busy}>
            取消
          </button>
          <button className="btn btn-primary" onClick={() => void submit()} disabled={busy}>
            {busy ? '保存中…' : '保存'}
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
          <label>称呼</label>
          <input
            className="input"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="你的称呼（如：奶奶 / 小姨）"
            maxLength={40}
          />
        </div>
        <div className="field" style={{ marginBottom: 0 }}>
          <label>邮箱（不可修改）</label>
          <input className="input" value={user?.email ?? ''} disabled />
        </div>
        <button type="submit" hidden />
      </form>
    </Modal>
  )
}
