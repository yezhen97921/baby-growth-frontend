/* 应用外壳：桌面侧边导航 / 移动底部 Tab / 顶栏 / FAB / 暗色切换。
   角色来自登录用户（不再有「以此身份预览」下拉）。移植自设计稿 app.jsx 布局。 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui'
import { Icon, type IconName } from '@/components/ui/Icon'
import { useAuth, hasRole } from '@/lib/auth'
import { useDarkMode } from '@/components/ThemeProvider'
import { ComposeContext } from '@/lib/compose'
import { usePendingCount } from '@/features/users/api'
import { ProfileModal } from '@/features/profile/ProfileModal'

interface NavEntry {
  to: string
  label: string
  icon: IconName
  minRole?: 'admin'
}

const NAV: NavEntry[] = [
  { to: '/timeline', label: '时光轴', icon: 'timeline' },
  { to: '/milestones', label: '里程碑', icon: 'milestone' },
  { to: '/plans', label: '学习计划', icon: 'plan' },
  { to: '/growth', label: '成长看板', icon: 'growth' },
  { to: '/users', label: '用户管理', icon: 'users' },
]

export function Shell() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const { dark, setDark } = useDarkMode()
  const [composeSignal, setComposeSignal] = useState(0)
  const [profileOpen, setProfileOpen] = useState(false)

  const isAdmin = hasRole(user, 'admin')
  const canWrite = !!user && user.status === 'active' && user.role !== 'visitor'
  const { data: pendingCount = 0 } = usePendingCount(isAdmin)

  const bump = useCallback(() => {
    navigate('/timeline')
    setComposeSignal((s) => s + 1)
  }, [navigate])

  // 快捷键 C / P → 写日记
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (e.isComposing) return // IME 组词中不触发
      const el = e.target as HTMLElement | null
      const tag = el?.tagName?.toLowerCase()
      // 含 Tiptap 的 contenteditable 编辑区（ProseMirror 渲染为 div，非 textarea）
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || el?.isContentEditable) return
      if (!canWrite) return
      if (e.key === 'c' || e.key === 'C' || e.key === 'p' || e.key === 'P') bump()
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [bump, canWrite])

  const composeValue = useMemo(() => ({ signal: composeSignal, bump }), [composeSignal, bump])
  const activeLabel = NAV.find((n) => location.pathname.startsWith(n.to))?.label ?? ''

  return (
    <ComposeContext.Provider value={composeValue}>
      <div className="app">
        <div className="shell">
          {/* 桌面侧栏 */}
          <nav className="sidebar">
            <div className="brand">
              <div className="brand-mark">一</div>
              <div>
                <div className="brand-name">进一</div>
                <div className="brand-sub">成长记录 · SINCE 2026</div>
              </div>
            </div>
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} className={({ isActive }) => 'nav-item' + (isActive ? ' active' : '')}>
                <Icon name={n.icon} size={20} className="nav-ico" /> {n.label}
                {n.to === '/users' && isAdmin && pendingCount > 0 && <span className="nav-badge">{pendingCount}</span>}
              </NavLink>
            ))}
            <div className="sidebar-foot">
              <button className="logout-btn" onClick={() => void logout()} aria-label="退出登录" title="退出登录">
                <span className="lo-sign"><Icon name="logout" size={18} /></span>
                <span className="lo-text">退出登录</span>
              </button>
              <div style={{ padding: '10px 12px 2px' }} className="faint">
                {user?.name || user?.email} · {roleLabel(user?.role)}
              </div>
            </div>
          </nav>

          {/* 主区 */}
          <main className="main">
            <header className="topbar">
              <div className="brand-mark only-mobile">一</div>
              <div className="topbar-title only-mobile">{activeLabel}</div>
              <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 10 }}>
                <Button
                  type="text"
                  shape="circle"
                  title="编辑资料"
                  onClick={() => setProfileOpen(true)}
                  aria-label="编辑资料"
                  icon={<Icon name="settings" size={18} />}
                />
                <Button
                  type="text"
                  shape="circle"
                  title={dark ? '切到亮色' : '切到暗色'}
                  onClick={() => setDark((d) => !d)}
                  aria-label="切换明暗"
                  icon={<Icon name={dark ? 'sun' : 'moon'} size={18} />}
                />
              </div>
            </header>
            <div className="main-inner">
              <Outlet />
            </div>
          </main>
        </div>

        {/* 移动底部 Tab */}
        <nav className="tabbar">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} className={({ isActive }) => 'tab' + (isActive ? ' active' : '')}>
              <Icon name={n.icon} size={23} className="nav-ico" /> {n.label}
              {n.to === '/users' && isAdmin && pendingCount > 0 && (
                <span className="nav-badge" style={{ position: 'absolute', top: 0, right: '50%', marginRight: -26 }}>
                  {pendingCount}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        {/* 移动 FAB 写日记（visitor 隐藏） */}
        {canWrite && (
          <button className="fab" onClick={bump} aria-label="写日记">
            <Icon name="feather" size={24} />
          </button>
        )}

        {profileOpen && <ProfileModal onClose={() => setProfileOpen(false)} />}
      </div>
    </ComposeContext.Provider>
  )
}

function roleLabel(role?: string): string {
  return { admin: '管理员', editor: '编辑者', family: '家庭成员', visitor: '访客' }[role || ''] ?? ''
}
