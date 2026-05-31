import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { Shell } from '@/components/layout/Shell'
import { RedirectIfAuthed, RequireActive, RequireRole } from '@/lib/auth'
import { LoginPage, RegisterPage, PendingPage, DisabledPage } from '@/features/auth/AuthPages'

// 路由级代码分割：每页（含 Tiptap/图表等重依赖）单独成 chunk
const TimelinePage = lazy(() => import('@/features/timeline/TimelinePage').then((m) => ({ default: m.TimelinePage })))
const MilestonesPage = lazy(() => import('@/features/milestones/MilestonesPage').then((m) => ({ default: m.MilestonesPage })))
const PlansPage = lazy(() => import('@/features/plans/PlansPage').then((m) => ({ default: m.PlansPage })))
const GrowthPage = lazy(() => import('@/features/growth/GrowthPage').then((m) => ({ default: m.GrowthPage })))
const UsersPage = lazy(() => import('@/features/users/UsersPage').then((m) => ({ default: m.UsersPage })))

function PageFallback() {
  return (
    <div className="muted" style={{ padding: '40px 0', textAlign: 'center' }}>
      加载中…
    </div>
  )
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<RedirectIfAuthed><LoginPage /></RedirectIfAuthed>} />
      <Route path="/register" element={<RedirectIfAuthed><RegisterPage /></RedirectIfAuthed>} />
      <Route path="/pending" element={<PendingPage />} />
      <Route path="/disabled" element={<DisabledPage />} />

      <Route
        element={
          <RequireActive>
            <Shell />
          </RequireActive>
        }
      >
        <Route index element={<Navigate to="/timeline" replace />} />
        <Route path="/timeline" element={<Suspense fallback={<PageFallback />}><TimelinePage /></Suspense>} />
        <Route path="/milestones" element={<Suspense fallback={<PageFallback />}><MilestonesPage /></Suspense>} />
        <Route path="/plans" element={<Suspense fallback={<PageFallback />}><PlansPage /></Suspense>} />
        <Route path="/growth" element={<Suspense fallback={<PageFallback />}><GrowthPage /></Suspense>} />
        <Route
          path="/users"
          element={
            <RequireRole min="admin">
              <Suspense fallback={<PageFallback />}>
                <UsersPage />
              </Suspense>
            </RequireRole>
          }
        />
      </Route>

      <Route path="*" element={<Navigate to="/timeline" replace />} />
    </Routes>
  )
}
