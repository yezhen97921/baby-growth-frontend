/* 登录 / 注册 / 等待审批 / 已停用 —— 设计稿未含，按净白主题新建。 */
import { useState } from 'react'
import type { ReactNode } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { Alert, Button, Input } from '@/components/ui'
import { Icon } from '@/components/ui/Icon'
import { useAuth } from '@/lib/auth'
import { api, ApiError } from '@/lib/api'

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
        <h1 className="h-title" style={{ fontSize: 24, margin: '0 0 4px' }}>{title}</h1>
        <p className="muted" style={{ fontSize: 14, marginTop: 0, marginBottom: 22 }}>{subtitle}</p>
        {children}
      </div>
    </div>
  )
}

function ErrorNote({ msg }: { msg: string }) {
  return <Alert type="error" showIcon message={msg} style={{ marginBottom: 16 }} />
}

export function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const from = (location.state as { from?: { pathname: string } } | null)?.from?.pathname || '/'

  const submit = async () => {
    setError(null)
    setBusy(true)
    try {
      await login(identifier, password)
      navigate(from, { replace: true })
    } catch (err) {
      setError(err instanceof ApiError ? err.message : '登录失败，请重试')
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthShell title="登录" subtitle="用手机号或邮箱与密码登录，继续记录进一的每一天。">
      {error && <ErrorNote msg={error} />}
      <form
        onSubmit={(e) => {
          e.preventDefault()
          void submit()
        }}
      >
        <div className="field">
          <label>手机号或邮箱</label>
          <Input
            type="text"
            autoComplete="username"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder="手机号 或 you@example.com"
          />
        </div>
        <div className="field">
          <label>密码</label>
          <Input.Password
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
          />
        </div>
        <Button type="primary" htmlType="submit" block loading={busy}>
          登录
        </Button>
      </form>
      <p style={{ fontSize: 13.5, textAlign: 'center', marginTop: 14, marginBottom: 0 }}>
        <Link to="/forgot-password" style={{ color: 'var(--muted)', fontWeight: 500 }}>忘记密码？</Link>
      </p>
      <p className="muted" style={{ fontSize: 13.5, textAlign: 'center', marginTop: 8, marginBottom: 0 }}>
        还没有账号？<Link to="/register" style={{ color: 'var(--primary)', fontWeight: 600 }}>注册申请</Link>
      </p>
    </AuthShell>
  )
}

/** 忘记密码：输入邮箱 → 触发后端发重置邮件。无论账号是否存在都给同一成功提示，不泄露账号存在性。 */
export function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)

  const submit = async () => {
    setError(null)
    setBusy(true)
    try {
      await api.post('/auth/forgot-password', { email })
      setDone(true)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : '提交失败，请重试')
    } finally {
      setBusy(false)
    }
  }

  if (done) {
    return (
      <AuthShell title="邮件已发送" subtitle="若该邮箱已注册，我们已向其发送密码重置链接。">
        <div className="letter-sealed-note" style={{ marginBottom: 18 }}>
          <Icon name="clock" size={16} style={{ flex: '0 0 auto', marginTop: 1 }} />
          <span>请查收邮件并点击其中链接设置新密码（链接 <b>1 小时内</b> 有效）。如未收到，请检查垃圾邮件。</span>
        </div>
        <Link className="btn btn-primary" to="/login" style={{ width: '100%' }}>
          返回登录
        </Link>
      </AuthShell>
    )
  }

  return (
    <AuthShell title="找回密码" subtitle="输入注册邮箱，我们会发送重置链接（仅支持邮箱找回）。">
      {error && <ErrorNote msg={error} />}
      <form
        onSubmit={(e) => {
          e.preventDefault()
          void submit()
        }}
      >
        <div className="field">
          <label>邮箱</label>
          <Input
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
        </div>
        <Button type="primary" htmlType="submit" block loading={busy}>
          发送重置邮件
        </Button>
      </form>
      <p className="muted" style={{ fontSize: 13.5, textAlign: 'center', marginTop: 18, marginBottom: 0 }}>
        想起来了？<Link to="/login" style={{ color: 'var(--primary)', fontWeight: 600 }}>去登录</Link>
      </p>
    </AuthShell>
  )
}

/** 重置密码：从 URL ?token= 读取令牌，设置新密码。成功后跳登录。 */
export function ResetPasswordPage() {
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)

  const submit = async () => {
    if (password.length < 8) {
      setError('新密码至少 8 位')
      return
    }
    if (password !== confirm) {
      setError('两次输入的新密码不一致')
      return
    }
    setError(null)
    setBusy(true)
    try {
      await api.post('/auth/reset-password', { token, password })
      setDone(true)
    } catch (err) {
      // fastapi-users 失效/过期 token 返回 RESET_PASSWORD_BAD_TOKEN，密码太弱返回 INVALID_PASSWORD
      const code = err instanceof ApiError ? err.code : ''
      if (code === 'RESET_PASSWORD_BAD_TOKEN') {
        setError('链接无效或已过期，请重新发起找回密码')
      } else if (err instanceof ApiError) {
        setError(err.message)
      } else {
        setError('重置失败，请重试')
      }
    } finally {
      setBusy(false)
    }
  }

  if (done) {
    return (
      <AuthShell title="密码已重置" subtitle="你的密码已更新，请用新密码登录。">
        <Link className="btn btn-primary" to="/login" style={{ width: '100%' }}>
          去登录
        </Link>
      </AuthShell>
    )
  }

  if (!token) {
    return (
      <AuthShell title="链接无效" subtitle="缺少重置令牌，请重新发起找回密码。">
        <Link className="btn btn-primary" to="/forgot-password" style={{ width: '100%' }}>
          重新找回密码
        </Link>
      </AuthShell>
    )
  }

  return (
    <AuthShell title="设置新密码" subtitle="为你的账号设置一个新密码。">
      {error && <ErrorNote msg={error} />}
      <form
        onSubmit={(e) => {
          e.preventDefault()
          void submit()
        }}
      >
        <div className="field">
          <label>新密码</label>
          <Input.Password
            autoComplete="new-password"
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="至少 8 位"
          />
        </div>
        <div className="field">
          <label>确认新密码</label>
          <Input.Password
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            placeholder="再次输入新密码"
          />
        </div>
        <Button type="primary" htmlType="submit" block loading={busy}>
          重置密码
        </Button>
      </form>
      <p className="muted" style={{ fontSize: 13.5, textAlign: 'center', marginTop: 18, marginBottom: 0 }}>
        <Link to="/login" style={{ color: 'var(--primary)', fontWeight: 600 }}>返回登录</Link>
      </p>
    </AuthShell>
  )
}

export function RegisterPage() {
  const { register } = useAuth()
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)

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
      await register({
        email: trimmedEmail || undefined,
        phone: trimmedPhone || undefined,
        password,
        name,
      })
      setDone(true)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : '注册失败，请重试')
    } finally {
      setBusy(false)
    }
  }

  if (done) {
    return (
      <AuthShell title="申请已提交" subtitle="你的账号正在等待管理员审批。">
        <div className="letter-sealed-note" style={{ marginBottom: 18 }}>
          <Icon name="clock" size={16} style={{ flex: '0 0 auto', marginTop: 1 }} />
          <span>新账号默认为 <b>待审批</b> 状态。管理员通过并赋角色后即可登录访问。</span>
        </div>
        <Link className="btn btn-primary" to="/login" style={{ width: '100%' }}>
          返回登录
        </Link>
      </AuthShell>
    )
  }

  return (
    <AuthShell title="注册申请" subtitle="手机号或邮箱二选一即可注册；新账号需管理员审批赋角色后才可使用。">
      {error && <ErrorNote msg={error} />}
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
        <Button type="primary" htmlType="submit" block loading={busy}>
          提交注册申请
        </Button>
      </form>
      <p className="muted" style={{ fontSize: 13.5, textAlign: 'center', marginTop: 18, marginBottom: 0 }}>
        已有账号？<Link to="/login" style={{ color: 'var(--primary)', fontWeight: 600 }}>去登录</Link>
      </p>
    </AuthShell>
  )
}

function StatusPage({ title, subtitle, note }: { title: string; subtitle: string; note: string }) {
  const { logout, refresh } = useAuth()
  return (
    <AuthShell title={title} subtitle={subtitle}>
      <div className="letter-sealed-note" style={{ marginBottom: 18 }}>
        <Icon name="lock" size={16} style={{ flex: '0 0 auto', marginTop: 1 }} /> {note}
      </div>
      <div style={{ display: 'flex', gap: 10 }}>
        <Button block onClick={() => void refresh()}>
          刷新状态
        </Button>
        <Button block onClick={() => void logout()}>
          退出登录
        </Button>
      </div>
    </AuthShell>
  )
}

export function PendingPage() {
  return (
    <StatusPage
      title="等待审批"
      subtitle="你的账号已创建，正在等待管理员审批。"
      note="审批通过并赋角色前，你看不到任何家庭记录数据。审批通过后点「刷新状态」即可进入。"
    />
  )
}

export function DisabledPage() {
  return (
    <StatusPage
      title="账号已停用"
      subtitle="你的账号当前已被停用。"
      note="如需恢复访问，请联系管理员重新启用账号。"
    />
  )
}
