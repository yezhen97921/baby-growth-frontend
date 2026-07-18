/* 编辑个人资料：仅改称呼（name）。PATCH /api/users/me（fastapi-users 非信封端点）。
   ⚠️ 不含 role/status——角色/状态只由管理员审批接口变更（自助更新入参不得越权）。 */
import { useState } from 'react'
import { Alert, Button, Input } from '@/components/ui'
import { Modal } from '@/components/ui/Modal'
import { Icon } from '@/components/ui/Icon'
import { useToast } from '@/components/ui/Toast'
import { api, ApiError } from '@/lib/api'
import { useAuth } from '@/lib/auth'

export function ProfileModal({ onClose }: { onClose: () => void }) {
  const { user, refresh } = useAuth()
  const showToast = useToast()
  const [name, setName] = useState(user?.name ?? '')
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async () => {
    const trimmed = name.trim()
    if (!trimmed) {
      setError('请填写称呼')
      return
    }

    // 三个密码框任一非空即视为「想改密码」，统一前端校验后再提交。
    const wantPasswordChange = Boolean(currentPassword || newPassword || confirmPassword)
    if (wantPasswordChange) {
      if (!currentPassword) {
        setError('请输入当前密码')
        return
      }
      if (newPassword.length < 8) {
        setError('新密码至少 8 位')
        return
      }
      if (newPassword !== confirmPassword) {
        setError('两次输入的新密码不一致')
        return
      }
    }

    setError(null)
    setBusy(true)
    try {
      const nameChanged = trimmed !== (user?.name ?? '')
      if (nameChanged) {
        await api.patch('/users/me', { name: trimmed })
      }
      if (wantPasswordChange) {
        await api.post('/users/me/change-password', { currentPassword, newPassword })
      }
      if (nameChanged) {
        await refresh() // 重新拉取 /users/me，刷新顶栏/侧栏显示
      }
      showToast(wantPasswordChange ? '资料与密码已更新' : '资料已更新')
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
          <Button onClick={onClose} disabled={busy}>
            取消
          </Button>
          <Button type="primary" onClick={() => void submit()} loading={busy}>
            保存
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
          <label>称呼</label>
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="你的称呼（如：奶奶 / 小姨）"
            maxLength={40}
          />
        </div>
        {user?.email && (
          <div className="field">
            <label>邮箱（不可修改）</label>
            <Input value={user.email} disabled />
          </div>
        )}
        {user?.phone && (
          <div className="field">
            <label>手机号（不可修改）</label>
            <Input value={user.phone} disabled />
          </div>
        )}

        <div className="field" style={{ marginBottom: 8 }}>
          <label style={{ color: 'var(--muted)' }}>修改密码（可选，不改请留空）</label>
        </div>
        <div className="field">
          <label>当前密码</label>
          <Input.Password
            autoComplete="current-password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder="输入当前密码以验证身份"
          />
        </div>
        <div className="field">
          <label>新密码</label>
          <Input.Password
            autoComplete="new-password"
            minLength={8}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="至少 8 位"
          />
        </div>
        <div className="field" style={{ marginBottom: 0 }}>
          <label>确认新密码</label>
          <Input.Password
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="再次输入新密码"
          />
        </div>
        <button type="submit" hidden />
      </form>
    </Modal>
  )
}
