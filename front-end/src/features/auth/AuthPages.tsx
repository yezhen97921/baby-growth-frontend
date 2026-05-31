/* 登录 / 注册 / 等待审批 / 已停用 —— 设计稿未含，按净白主题新建。 */
import { useState } from 'react'
import type { ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Icon } from '@/components/ui/Icon'
import { useAuth } from '@/lib/auth'
import { ApiError } from '@/lib/api'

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
  return (
    <div
      className="letter-sealed-note"
      style={{ background: 'color-mix(in oklab, #d14343 12%, var(--surface-2))', color: '#a33', marginBottom: 16 }}
    >
      <Icon name="lock" size={16} style={{ flex: '0 0 auto', marginTop: 1 }} /> {msg}
    </div>
  )
}

export function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const from = (location.state as { from?: { pathname: string } } | null)?.from?.pathname || '/'

  const submit = async () => {
    setError(null)
    setBusy(true)
    try {
      await login(email, password)
      navigate(from, { replace: true })
    } catch (err) {
      setError(err instanceof ApiError ? err.message : '登录失败，请重试')
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthShell title="登录" subtitle="用邮箱与密码登录，继续记录进一的每一天。">
      {error && <ErrorNote msg={error} />}
      <form
        onSubmit={(e) => {
          e.preventDefault()
          void submit()
        }}
      >
        <div className="field">
          <label>邮箱</label>
          <input
            className="input"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
        </div>
        <div className="field">
          <label>密码</label>
          <input
            className="input"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
          />
        </div>
        <button className="btn btn-primary" type="submit" disabled={busy} style={{ width: '100%' }}>
          {busy ? '登录中…' : '登录'}
        </button>
      </form>
      <p className="muted" style={{ fontSize: 13.5, textAlign: 'center', marginTop: 18, marginBottom: 0 }}>
        还没有账号？<Link to="/register" style={{ color: 'var(--primary)', fontWeight: 600 }}>注册申请</Link>
      </p>
    </AuthShell>
  )
}

export function RegisterPage() {
  const { register } = useAuth()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)

  const submit = async () => {
    setError(null)
    setBusy(true)
    try {
      await register(email, password, name)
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
    <AuthShell title="注册申请" subtitle="任何人都可注册；新账号需管理员审批赋角色后才可使用。">
      {error && <ErrorNote msg={error} />}
      <form
        onSubmit={(e) => {
          e.preventDefault()
          void submit()
        }}
      >
        <div className="field">
          <label>称呼（如：奶奶 / 小姨）</label>
          <input className="input" required value={name} onChange={(e) => setName(e.target.value)} placeholder="你的称呼" />
        </div>
        <div className="field">
          <label>邮箱</label>
          <input
            className="input"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
        </div>
        <div className="field">
          <label>密码</label>
          <input
            className="input"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="至少 8 位"
          />
        </div>
        <button className="btn btn-primary" type="submit" disabled={busy} style={{ width: '100%' }}>
          {busy ? '提交中…' : '提交注册申请'}
        </button>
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
        <button className="btn btn-soft" style={{ flex: 1 }} onClick={() => void refresh()}>
          刷新状态
        </button>
        <button className="btn btn-ghost" style={{ flex: 1 }} onClick={() => void logout()}>
          退出登录
        </button>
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
