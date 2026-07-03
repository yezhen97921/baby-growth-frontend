import { lazy, Suspense, type ReactNode } from 'react'
import { Loading } from '@/components/ui'
import { Navigate, Route, Routes } from 'react-router-dom'
import { Shell } from '@/components/layout/Shell'
import { ChunkErrorBoundary } from '@/components/ChunkErrorBoundary'
import { RedirectIfAuthed, RequireActive, RequireRole, RequireStatus } from '@/lib/auth'
import {
  LoginPage,
  RegisterPage,
  PendingPage,
  DisabledPage,
  ForgotPasswordPage,
  ResetPasswordPage,
} from '@/features/auth/AuthPages'

// 路由级代码分割：每页（含 Tiptap/图表等重依赖）单独成 chunk
const TimelinePage = lazy(() => import('@/features/timeline/TimelinePage').then((m) => ({ default: m.TimelinePage })))
const MilestonesPage = lazy(() => import('@/features/milestones/MilestonesPage').then((m) => ({ default: m.MilestonesPage })))
const PlansPage = lazy(() => import('@/features/plans/PlansPage').then((m) => ({ default: m.PlansPage })))
const GrowthPage = lazy(() => import('@/features/growth/GrowthPage').then((m) => ({ default: m.GrowthPage })))
const UsersPage = lazy(() => import('@/features/users/UsersPage').then((m) => ({ default: m.UsersPage })))
const InviteAcceptPage = lazy(() =>
  import('@/features/invite/InviteAcceptPage').then((m) => ({ default: m.InviteAcceptPage })),
)

function PageFallback() {
  return (
    <Loading />
  )
}

/** lazy 路由统一包裹：chunk 失败错误边界 + Suspense 加载态。 */
function lazyEl(node: ReactNode) {
  return (
    <ChunkErrorBoundary>
      <Suspense fallback={<PageFallback />}>{node}</Suspense>
    </ChunkErrorBoundary>
  )
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<RedirectIfAuthed><LoginPage /></RedirectIfAuthed>} />
      <Route path="/register" element={<RedirectIfAuthed><RegisterPage /></RedirectIfAuthed>} />
      <Route path="/forgot-password" element={<RedirectIfAuthed><ForgotPasswordPage /></RedirectIfAuthed>} />
      <Route path="/reset-password" element={<RedirectIfAuthed><ResetPasswordPage /></RedirectIfAuthed>} />
      <Route path="/invite/:token" element={<RedirectIfAuthed>{lazyEl(<InviteAcceptPage />)}</RedirectIfAuthed>} />
      <Route path="/pending" element={<RequireStatus expect="pending"><PendingPage /></RequireStatus>} />
      <Route path="/disabled" element={<RequireStatus expect="disabled"><DisabledPage /></RequireStatus>} />

      <Route
        element={
          <RequireActive>
            <Shell />
          </RequireActive>
        }
      >
        <Route index element={<Navigate to="/timeline" replace />} />
        <Route path="/timeline" element={lazyEl(<TimelinePage />)} />
        <Route path="/milestones" element={lazyEl(<MilestonesPage />)} />
        <Route path="/plans" element={lazyEl(<PlansPage />)} />
        <Route path="/growth" element={lazyEl(<GrowthPage />)} />
        <Route
          path="/users"
          element={<RequireRole min="admin">{lazyEl(<UsersPage />)}</RequireRole>}
        />
      </Route>

      <Route path="*" element={<Navigate to="/timeline" replace />} />
    </Routes>
  )
}
