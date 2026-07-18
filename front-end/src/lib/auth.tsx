/* 鉴权 context + 路由守卫。
   ⚠️ 仅作 UX：真正的权限裁决在后端依赖层，前端守卫挡不住直接调 API。
   fastapi-users：登录用 form 编码(username/password)，其路由返回非信封 JSON。 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { api, ApiError, setUnauthorizedHandler } from './api'
import type { Role, User } from './types'
import { Loading } from '@/components/ui'

const ROLE_RANK: Record<Role, number> = { visitor: 0, guest: 1, admin: 2 }

interface RegisterInput {
  email?: string
  phone?: string
  password: string
  name: string
}

interface AuthState {
  user: User | null
  loading: boolean
  login: (identifier: string, password: string) => Promise<void>
  register: (input: RegisterInput) => Promise<void>
  logout: () => Promise<void>
  refresh: () => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)

/** fastapi-users /me 返回 snake_case 原始用户，映射到前端 User。 */
function mapMe(raw: Record<string, unknown>): User {
  return {
    id: String(raw.id),
    email: (raw.email as string | null) ?? null,
    phone: (raw.phone as string | null) ?? null,
    name: (raw.name as string | null) ?? null,
    role: (raw.role as Role) ?? 'visitor',
    status: (raw.status as User['status']) ?? 'pending',
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  const refresh = useCallback(async () => {
    try {
      const raw = await api.get<Record<string, unknown>>('/users/me')
      setUser(raw ? mapMe(raw) : null)
    } catch {
      setUser(null)
    }
  }, [])

  useEffect(() => {
    setUnauthorizedHandler(() => setUser(null))
    // 应用启动时拉取当前用户（异步，setState 发生在 await 之后），属合理的引导副作用
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refresh().finally(() => setLoading(false))
    return () => setUnauthorizedHandler(null)
  }, [refresh])

  const login = useCallback(
    async (identifier: string, password: string) => {
      // fastapi-users 登录端点要求 x-www-form-urlencoded；username 可为手机号或邮箱
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ username: identifier, password }).toString(),
      })
      if (!res.ok) {
        if (res.status === 400) throw new ApiError('LOGIN_BAD_CREDENTIALS', '手机号/邮箱或密码不正确', 400)
        throw new ApiError('INTERNAL', `登录失败（${res.status}）`, res.status)
      }
      await refresh()
    },
    [refresh],
  )

  const register = useCallback(async (input: RegisterInput) => {
    // 仅传非空标识：手机号/邮箱二选一（后端校验至少一个）
    const payload: Record<string, string> = { password: input.password, name: input.name }
    if (input.email) payload.email = input.email
    if (input.phone) payload.phone = input.phone
    await api.post('/auth/register', payload)
  }, [])

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout')
    } finally {
      setUser(null)
    }
  }, [])

  const value = useMemo<AuthState>(
    () => ({ user, loading, login, register, logout, refresh }),
    [user, loading, login, register, logout, refresh],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// 上下文文件刻意把 hook 与 Provider 同文件维护（非组件导出会触发 fast-refresh 警告）
// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthState {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth 必须在 AuthProvider 内使用')
  return ctx
}

// eslint-disable-next-line react-refresh/only-export-components
export function hasRole(user: User | null, min: Role): boolean {
  if (!user || user.status !== 'active') return false
  return ROLE_RANK[user.role] >= ROLE_RANK[min]
}

function FullPageLoader() {
  return (
    <Loading fullPage />
  )
}

/** 已登录 + 状态分流：pending→等待审批、disabled→已停用、active→放行。 */
export function RequireActive({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) return <FullPageLoader />
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />
  if (user.status === 'pending') return <Navigate to="/pending" replace />
  if (user.status === 'disabled') return <Navigate to="/disabled" replace />
  return <>{children}</>
}

/** 状态页（/pending、/disabled）守卫：仅放行状态匹配的用户。
   active → 跳首页（审批通过后点「刷新状态」即自动进入）；未登录 → 跳登录；状态不符 → 跳对应页。 */
export function RequireStatus({ expect, children }: { expect: 'pending' | 'disabled'; children: ReactNode }) {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) return <FullPageLoader />
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />
  if (user.status === 'active') return <Navigate to="/" replace />
  if (user.status !== expect) return <Navigate to={user.status === 'pending' ? '/pending' : '/disabled'} replace />
  return <>{children}</>
}

/** 仅放行达到最低角色的用户（UX 用，后端仍二次校验）。 */
export function RequireRole({ min, children }: { min: Role; children: ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) return <FullPageLoader />
  if (!hasRole(user, min)) return <Navigate to="/" replace />
  return <>{children}</>
}

/** 已登录用户不应再看到登录/注册页。 */
export function RedirectIfAuthed({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) return <FullPageLoader />
  if (user) {
    if (user.status === 'pending') return <Navigate to="/pending" replace />
    if (user.status === 'disabled') return <Navigate to="/disabled" replace />
    return <Navigate to="/" replace />
  }
  return <>{children}</>
}
