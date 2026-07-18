/* 邀请接受页（公开，路由 /invite/:token）。
   进入时预览邀请：无效/过期/已用 → 友好失败态；有效 → 展示「你被邀请加入为 {角色}」+ 注册表单，
   提交后创建已激活账号（无需管理员审批），成功跳登录。视觉沿用 auth 页净白卡片。 */
import { useState } from 'react'
import type { ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Alert, Button, Input, Loading } from '@/components/ui'
import { Icon } from '@/components/ui/Icon'
import { useToast } from '@/components/ui/Toast'
import {
  acceptInvite,
  acceptInviteErrorMessage,
  fetchInvitePreview,
  inviteRoleLabel,
  isInvitePreviewInvalid,
} from './api'

function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24, background: 'var(--bg)' }}>
      <div className="card card-pad" style={{ width: '100%', maxWidth: 420, padding: 32 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 22 }}>
          <div className="brand-mark">一</div>
          <div>
            <div className="brand-name">进一 · 成长记录</div>
            <div className="brand-sub">私有的家庭育儿记录</div>
          </div>
        </div>
        <h1 className="h-title" style={{ fontSize: 24, margin: '0 0 4px' }}>
          {title}
        </h1>
        <p className="muted" style={{ fontSize: 14, marginTop: 0, marginBottom: 22 }}>
          {subtitle}
        </p>
        {children}
      </div>
    </div>
  )
}

export function InviteAcceptPage() {
  const { token = '' } = useParams()
  const navigate = useNavigate()
  const showToast = useToast()

  const preview = useQuery({
    queryKey: ['invite', token],
    queryFn: () => fetchInvitePreview(token),
    enabled: !!token,
    retry: false,
  })

  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async () => {
    const trimmedPhone = phone.trim()
    const trimmedEmail = email.trim()
    if (!trimmedPhone && !trimmedEmail) {
      setError('请至少填写手机号或邮箱')
      return
    }
    if (trimmedPhone && !/^1[3-9]\d{9}$/.test(trimmedPhone)) {
      setError('手机号格式不正确')
      return
    }
    setError(null)
    setBusy(true)
    try {
      await acceptInvite(token, {
        email: trimmedEmail || undefined,
        phone: trimmedPhone || undefined,
        password,
        name,
      })
      showToast('账号已创建，请登录')
      navigate('/login', { replace: true })
    } catch (err) {
      setError(acceptInviteErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  if (!token) {
    return (
      <AuthShell title="链接无效" subtitle="缺少邀请令牌，请向邀请你的家人索取完整链接。">
        <Link className="btn btn-primary" to="/login" style={{ width: '100%' }}>
          去登录
        </Link>
      </AuthShell>
    )
  }

  if (preview.isLoading) {
    return (
      <AuthShell title="正在校验邀请" subtitle="稍候，正在确认这枚邀请链接是否有效。">
        <Loading />
      </AuthShell>
    )
  }

  // 预览失败（404）或后端标记 valid=false：一律走失败态。
  const invalid = preview.isError ? isInvitePreviewInvalid(preview.error) : preview.data?.valid === false
  if (preview.isError && !invalid) {
    return (
      <AuthShell title="暂时无法校验" subtitle="连接后端失败，请稍后重试。">
        <Button block onClick={() => void preview.refetch()}>
          重试
        </Button>
      </AuthShell>
    )
  }
  if (invalid || !preview.data) {
    return (
      <AuthShell title="邀请链接无效或已过期" subtitle="这枚邀请可能已被使用、已过期或被撤销。">
        <div className="letter-sealed-note" style={{ marginBottom: 18 }}>
          <Icon name="lock" size={16} style={{ flex: '0 0 auto', marginTop: 1 }} />
          <span>请联系邀请你的家人重新生成一枚邀请链接。</span>
        </div>
        <Link className="btn btn-primary" to="/login" style={{ width: '100%' }}>
          返回登录
        </Link>
      </AuthShell>
    )
  }

  const roleName = inviteRoleLabel(preview.data.role)

  return (
    <AuthShell title="接受邀请" subtitle="手机号或邮箱二选一即可完成注册，账号将立即可用，无需审批。">
      <div className="letter-sealed-note" style={{ marginBottom: 18 }}>
        <Icon name="check" size={16} style={{ flex: '0 0 auto', marginTop: 1 }} />
        <span>
          你被邀请加入为 <b>{roleName}</b>。
        </span>
      </div>
      {error && <Alert type="error" showIcon message={error} style={{ marginBottom: 16 }} />}
      <form
        onSubmit={(e) => {
          e.preventDefault()
          void submit()
        }}
      >
        <div className="field">
          <label>称呼（如：奶奶 / 小姨）</label>
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="你的称呼" />
        </div>
        <div className="field">
          <label>手机号（与邮箱二选一）</label>
          <Input
            type="tel"
            autoComplete="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="11 位手机号"
          />
        </div>
        <div className="field">
          <label>邮箱（与手机号二选一）</label>
          <Input
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
        </div>
        <div className="field">
          <label>密码</label>
          <Input.Password
            autoComplete="new-password"
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="至少 8 位"
          />
        </div>
        <Button
          type="primary"
          htmlType="submit"
          block
          loading={busy}
          disabled={(!email && !phone) || !password}
        >
          接受邀请并注册
        </Button>
      </form>
      <p className="muted" style={{ fontSize: 13.5, textAlign: 'center', marginTop: 18, marginBottom: 0 }}>
        已有账号？
        <Link to="/login" style={{ color: 'var(--primary)', fontWeight: 600 }}>
          去登录
        </Link>
      </p>
    </AuthShell>
  )
}
