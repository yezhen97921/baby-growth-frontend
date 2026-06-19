/* AI 月报（移植自设计稿 features.jsx ReportModal）。 */
import { Button } from '@/components/ui'
import { Modal } from '@/components/ui/Modal'
import { Icon } from '@/components/ui/Icon'
import { Photo } from '@/components/ui/primitives'
import { useToast } from '@/components/ui/Toast'
import { ApiError } from '@/lib/api'
import { useAuth, hasRole } from '@/lib/auth'
import { useCurrentBaby } from '@/lib/baby'
import { useReport, useRegenerateReport } from '@/features/report/api'

function currentPeriod(now: Date = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

export function ReportModal({ onClose }: { onClose: () => void }) {
  const showToast = useToast()
  const { user } = useAuth()
  const canEdit = hasRole(user, 'editor')
  const { baby } = useCurrentBaby()
  const period = currentPeriod()
  const { data: report, isLoading, isError, refetch } = useReport(baby?.id, 'monthly', period)
  const regenerate = useRegenerateReport()

  const gen = isLoading || report?.status === 'pending'
  const failed = report?.status === 'failed'
  const content = report?.content ?? null

  // 重新生成：先软删缓存（POST），成功后 refetch 触发后端重新生成。
  // report.id 仅在报告加载后存在；加载中 / 生成中 / 重新生成中均禁用。
  const reportId = report?.id
  const regenerating = regenerate.isPending
  const canRegenerate = canEdit && !!reportId && !gen && !regenerating

  const onRegenerate = async () => {
    if (!reportId) return
    try {
      await regenerate.mutateAsync(reportId)
      await refetch()
    } catch (e) {
      showToast(e instanceof ApiError ? e.message : '操作失败')
    }
  }

  const narrative = content?.narrative ?? ''
  const babyAge = content?.babyAge ?? ''
  const stats = content?.stats ?? []
  const highlights = content?.highlights ?? []
  const milestones = content?.milestones ?? []
  const words = content?.words ?? []
  const coverUrl = content?.coverUrl

  return (
    <Modal
      title="AI 月报"
      icon={<Icon name="sparkle" size={17} />}
      onClose={onClose}
      maxWidth={680}
      foot={
        <>
          <span className="muted" style={{ fontSize: 12, marginRight: 'auto' }}>
            由 AI 基于本月记录生成 · 结果已缓存
          </span>
          {canEdit && (
            <Button
              onClick={() => void onRegenerate()}
              disabled={!canRegenerate}
              loading={regenerating}
              icon={<Icon name="sparkle" size={15} />}
            >
              重新生成
            </Button>
          )}
        </>
      }
    >
      <div className="report-head">
        <div>
          <div className="h-eyebrow">月度小结 · {babyAge}</div>
          <div className="h-title" style={{ fontSize: 24, marginTop: 2 }}>
            进一 · {period}
          </div>
        </div>
        <span className="tag" style={{ marginLeft: 'auto' }}>
          <Icon name="sparkle" size={13} /> AI 生成
        </span>
      </div>

      {gen ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 16 }}>
          <div className="shimmer" style={{ height: 120 }} />
          <div className="shimmer" style={{ height: 16, width: '90%' }} />
          <div className="shimmer" style={{ height: 16, width: '96%' }} />
          <div className="shimmer" style={{ height: 16, width: '70%' }} />
          <div style={{ display: 'flex', gap: 10 }}>
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="shimmer" style={{ height: 64, flex: 1 }} />
            ))}
          </div>
          <div className="muted" style={{ fontSize: 13, textAlign: 'center', marginTop: 4 }}>
            <Icon name="sparkle" size={14} /> 正在阅读本月 5 条记录、11 张照片,生成小结…
          </div>
        </div>
      ) : isError || failed ? (
        // 重试入口复用底栏的「重新生成」按钮（编辑及以上角色可见、gen=false 时可用），此处仅给出错误说明，避免双按钮
        <div className="muted" style={{ textAlign: 'center', padding: '32px 8px' }}>
          <Icon name="sparkle" size={20} />
          <div style={{ marginTop: 10 }}>
            {failed ? '月报生成失败' : '月报加载失败'}
            {canRegenerate ? '，请点下方「重新生成」重试' : '，请稍后重试'}
          </div>
        </div>
      ) : (
        <div>
          <div className="report-cover ph">
            <Photo src={coverUrl} label="本月封面" style={{ position: 'absolute', inset: 0 }} />
            <div className="rc-label">
              <div className="serif" style={{ fontSize: 18, fontWeight: 700 }}>
                本月封面{highlights[0] ? ' · ' + highlights[0].date : ''}
              </div>
            </div>
          </div>
          <div className="report-narrative">{narrative}</div>

          <div className="stat-tiles">
            {stats.map((s) => (
              <div className="stat-tile" key={s.k}>
                <div className="st-v">
                  {s.v}
                  <small> {s.unit}</small>
                </div>
                <div className="st-k">{s.k}</div>
              </div>
            ))}
          </div>

          <div className="h-title" style={{ fontSize: 17, margin: '20px 0 12px' }}>
            本月高光
          </div>
          <div className="hl-grid">
            {highlights.map((h, i) => (
              <div className="hl-card" key={i}>
                <Photo src={h.mediaUrl} label={h.caption} />
                <div className="hl-cap">{h.caption}</div>
                <div className="hl-date">{h.date}</div>
              </div>
            ))}
          </div>

          <div className="h-title" style={{ fontSize: 17, margin: '22px 0 10px' }}>
            本月达成
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {milestones.map((m) => (
              <span key={m} className="chip on">
                <Icon name="star" size={13} /> {m}
              </span>
            ))}
          </div>

          <div className="h-title" style={{ fontSize: 17, margin: '22px 0 10px' }}>
            AI 听见的新词
          </div>
          <div className="word-cloud">
            {words.map((w) => (
              <span key={w} className="word-chip">
                {w}
              </span>
            ))}
          </div>
        </div>
      )}
    </Modal>
  )
}
