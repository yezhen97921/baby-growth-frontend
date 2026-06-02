/* ============================================================
   GrowthPage —  成长看板: 身高/体重/头围 + WHO 生长曲线 + 疫苗
   （移植自设计稿 growth.jsx，接入真实数据 hooks）
   ============================================================ */
import { useState } from 'react'
import { Icon } from '@/components/ui/Icon'
import { Empty } from '@/components/ui/primitives'
import { useToast } from '@/components/ui/Toast'
import { useAuth, hasRole } from '@/lib/auth'
import { useCurrentBaby } from '@/lib/baby'
import { ApiError } from '@/lib/api'
import { ageMonthsExact } from '@/lib/format'
import { useGrowth, useVaccines, useDeleteGrowth, useUpdateVaccine } from '@/features/growth/api'
import { GrowthEntryModal } from '@/features/growth/GrowthEntryModal'
import { VaccineModal } from '@/features/growth/VaccineModal'
import { WHO, WHO_AGES, METRIC_META } from '@/features/growth/who'
import type { GrowthMetric, GrowthRecord, Vaccine } from '@/lib/types'

interface SeriesPoint {
  age: number
  v: number
}

const METRIC_KEYS: GrowthMetric[] = ['height', 'weight', 'head']

/** 从 GrowthRecord[] 构建某指标的月龄序列（升序）。 */
function buildSeries(records: GrowthRecord[], metric: GrowthMetric, birthday: string): SeriesPoint[] {
  return records
    .filter((r) => r.type === metric)
    .map((r) => ({ age: ageMonthsExact(birthday, r.measureDate), v: r.value }))
    .sort((a, b) => a.age - b.age)
}

interface GrowthChartProps {
  metric: GrowthMetric
  baby: SeriesPoint[]
}

function GrowthChart({ metric, baby }: GrowthChartProps) {
  const W = 640,
    H = 360,
    padL = 44,
    padR = 18,
    padT = 18,
    padB = 34
  const who = WHO[metric],
    ages = WHO_AGES[metric]
  const m = METRIC_META[metric]

  const allV = [...who.p15, ...who.p85, ...baby.map((d) => d.v)]
  const maxAge = Math.max(...ages, ...baby.map((d) => d.age))
  let yMin = Math.min(...allV),
    yMax = Math.max(...allV)
  const padY = (yMax - yMin) * 0.08
  yMin -= padY
  yMax += padY

  const X = (age: number) => padL + (age / maxAge) * (W - padL - padR)
  const Y = (v: number) => padT + (1 - (v - yMin) / (yMax - yMin)) * (H - padT - padB)

  const line = (arr: number[], xs: number[]) =>
    arr.map((v, i) => (i ? 'L' : 'M') + X(xs[i]) + ' ' + Y(v)).join(' ')
  const band = () => {
    const top = who.p85.map((v, i) => (i ? 'L' : 'M') + X(ages[i]) + ' ' + Y(v)).join(' ')
    const bot = who.p15
      .map((_v, i) => X(ages[ages.length - 1 - i]) + ' ' + Y(who.p15[ages.length - 1 - i]))
      .join(' L')
    return top + ' L' + bot + ' Z'
  }

  const yTicks = 5
  const ticks = Array.from({ length: yTicks + 1 }, (_, i) => yMin + ((yMax - yMin) * i) / yTicks)
  const xTicks = [0, 6, 12, 18, 24].filter((a) => a <= maxAge).concat(maxAge > 24 ? [maxAge] : [])

  return (
    <div className="card chart-wrap">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
        {/* y gridlines + labels */}
        {ticks.map((t, i) => (
          <g key={i}>
            <line x1={padL} y1={Y(t)} x2={W - padR} y2={Y(t)} stroke="var(--line)" strokeWidth="1" />
            <text
              x={padL - 8}
              y={Y(t) + 4}
              textAnchor="end"
              style={{ fontFamily: 'var(--font-num)', fontSize: 11, fill: 'var(--ink-faint)' }}
            >
              {t.toFixed(0)}
            </text>
          </g>
        ))}
        {/* x labels */}
        {xTicks.map((a, i) => (
          <text
            key={i}
            x={X(a)}
            y={H - 10}
            textAnchor="middle"
            style={{ fontFamily: 'var(--font-num)', fontSize: 11, fill: 'var(--ink-faint)' }}
          >
            {Math.round(a)}
            {i === xTicks.length - 1 ? ' 月' : ''}
          </text>
        ))}
        {/* WHO band */}
        <path d={band()} fill="var(--primary-soft)" opacity="0.5" />
        {/* p50 dashed */}
        <path
          d={line(who.p50, ages)}
          fill="none"
          stroke="var(--ink-faint)"
          strokeWidth="1.6"
          strokeDasharray="5 5"
        />
        {/* baby line */}
        <path
          d={line(
            baby.map((d) => d.v),
            baby.map((d) => d.age),
          )}
          fill="none"
          stroke={m.color}
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {baby.map((d, i) => (
          <circle
            key={i}
            cx={X(d.age)}
            cy={Y(d.v)}
            r={i === baby.length - 1 ? 5 : 3.2}
            fill={m.color}
            stroke="var(--surface)"
            strokeWidth="2"
          />
        ))}
      </svg>
      <div className="chart-legend">
        <span>
          <span className="lg-line" style={{ background: m.color }} /> 进一的{m.label}
        </span>
        <span>
          <span className="lg-line" style={{ background: 'var(--ink-faint)', borderTop: '1.6px dashed' }} /> WHO
          中位数 (P50)
        </span>
        <span>
          <span className="lg-line" style={{ background: 'var(--primary-soft)', height: 9, borderRadius: 2 }} />{' '}
          正常区间 (P15–P85 · 参考: 男孩)
        </span>
      </div>
    </div>
  )
}

/** 粗略估计最新值相对最近月龄 p15/p50/p85 的百分位。 */
function percentile(metric: GrowthMetric, baby: SeriesPoint[]): string {
  const who = WHO[metric],
    ages = WHO_AGES[metric]
  const last = baby[baby.length - 1]
  let idx = 0
  ages.forEach((a, i) => {
    if (Math.abs(a - last.age) < Math.abs(ages[idx] - last.age)) idx = i
  })
  const p15 = who.p15[idx],
    p50 = who.p50[idx],
    p85 = who.p85[idx]
  if (last.v >= p85) return '> P85'
  if (last.v <= p15) return '< P15'
  if (last.v >= p50) return 'P' + Math.round(50 + ((last.v - p50) / (p85 - p50)) * 35)
  return 'P' + Math.round(50 - ((p50 - last.v) / (p50 - p15)) * 35)
}

export function GrowthPage() {
  const showToast = useToast()
  const { user } = useAuth()
  const { baby, loading: babyLoading } = useCurrentBaby()
  const [metric, setMetric] = useState<GrowthMetric>('height')
  const [showEntry, setShowEntry] = useState(false)
  const [showVaccine, setShowVaccine] = useState(false)

  const { data: growthData, isLoading: growthLoading } = useGrowth(baby?.id)
  const { data: vaccineData } = useVaccines(baby?.id)
  const deleteGrowth = useDeleteGrowth(baby?.id)
  const updateVaccine = useUpdateVaccine(baby?.id)

  const canEdit = hasRole(user, 'editor')
  const onMutationError = (e: unknown) => showToast(e instanceof ApiError ? e.message : '操作失败')

  if (babyLoading || growthLoading) {
    return <div className="muted">加载中…</div>
  }
  if (!baby) {
    return <Empty>还没有宝宝档案</Empty>
  }

  const removeRecord = (record: GrowthRecord) => {
    if (!window.confirm(`确定删除这条「${METRIC_META[record.type].label}」记录？删除后不可恢复。`)) return
    deleteGrowth.mutate(record.id, {
      onSuccess: () => showToast('已删除'),
      onError: onMutationError,
    })
  }

  const toggleVaccine = (v: Vaccine) => {
    updateVaccine.mutate(
      { id: v.id, patch: { isDone: !v.isDone } },
      { onError: onMutationError },
    )
  }

  const records: GrowthRecord[] = growthData ?? []
  const vaccines: Vaccine[] = vaccineData ?? []

  const seriesByMetric: Record<GrowthMetric, SeriesPoint[]> = {
    height: buildSeries(records, 'height', baby.birthday),
    weight: buildSeries(records, 'weight', baby.birthday),
    head: buildSeries(records, 'head', baby.birthday),
  }

  const last = (k: GrowthMetric): string => {
    const s = seriesByMetric[k]
    return s.length ? String(s[s.length - 1].v) : '—'
  }
  const pct = (k: GrowthMetric): string => {
    const s = seriesByMetric[k]
    if (!s.length) return '暂无记录'
    const p = percentile(k, s)
    const outOfRange = p === '> P85' || p === '< P15'
    return `${p}${outOfRange ? ' · 需关注' : ' · 区间内'}`
  }

  const pendingVax = vaccines.filter((v) => !v.isDone)
  const nextVax = pendingVax[0]

  // 数据明细：按测量日期倒序（最新在前）
  const sortedRecords = [...records].sort((a, b) => b.measureDate.localeCompare(a.measureDate))

  return (
    <div>
      <div
        className="page-head"
        style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 12 }}
      >
        <div>
          <div className="h-eyebrow">成长数据</div>
          <h1>身体里的小曲线</h1>
          <p>身高 / 体重 / 头围叠加 WHO 标准百分位线，一眼看出进一在区间里的位置。WHO 参考线暂按男孩标准。</p>
        </div>
        {canEdit && (
          <button className="btn btn-soft" onClick={() => setShowEntry(true)}>
            <Icon name="plus" size={16} /> 录入测量
          </button>
        )}
      </div>

      <div className="metric-cards">
        {METRIC_KEYS.map((k) => (
          <button
            key={k}
            className="card metric"
            onClick={() => setMetric(k)}
            style={{
              textAlign: 'left',
              cursor: 'pointer',
              border: metric === k ? '1.5px solid var(--primary)' : '1px solid var(--line)',
            }}
          >
            <div className="k">{METRIC_META[k].label}（最新）</div>
            <div className="v">
              {last(k)}
              <small> {METRIC_META[k].unit}</small>
            </div>
            <div className="pct">{pct(k)}</div>
          </button>
        ))}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
        <div className="seg">
          {METRIC_KEYS.map((k) => (
            <button key={k} className={metric === k ? 'on' : ''} onClick={() => setMetric(k)}>
              {METRIC_META[k].label}
            </button>
          ))}
        </div>
        <span className="muted" style={{ fontSize: 13 }}>
          {METRIC_META[metric].label}生长曲线 · 0–28 月
        </span>
      </div>

      <GrowthChart metric={metric} baby={seriesByMetric[metric]} />

      <div className="card card-pad" style={{ marginTop: 22 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
          <span className="entry-type-icon">
            <Icon name="growth" size={16} />
          </span>
          <div className="h-title" style={{ fontSize: 18 }}>
            数据明细
          </div>
        </div>
        {sortedRecords.length === 0 ? (
          <Empty>还没有测量记录</Empty>
        ) : (
          sortedRecords.map((r) => (
            <div className="vaccine-row" key={r.id}>
              <span className="v-date num">{r.measureDate}</span>
              <span className="chip">{METRIC_META[r.type].label}</span>
              <span style={{ flex: 1 }} className="num">
                {r.value}
                <small className="faint"> {METRIC_META[r.type].unit}</small>
              </span>
              {canEdit && (
                <button
                  className="icon-btn"
                  aria-label="删除记录"
                  onClick={() => removeRecord(r)}
                  disabled={deleteGrowth.isPending}
                >
                  <Icon name="trash" size={16} />
                </button>
              )}
            </div>
          ))
        )}
      </div>

      <div className="card card-pad" style={{ marginTop: 22 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
          <span className="entry-type-icon">
            <Icon name="syringe" size={16} />
          </span>
          <div className="h-title" style={{ fontSize: 18 }}>
            疫苗提醒
          </div>
          <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 10 }}>
            {nextVax && (
              <span className="badge todo">
                下一针：{nextVax.name} · {nextVax.dueDate}
              </span>
            )}
            {canEdit && (
              <button className="btn btn-soft btn-sm" onClick={() => setShowVaccine(true)}>
                <Icon name="plus" size={14} /> 新增提醒
              </button>
            )}
          </div>
        </div>
        {vaccines.length === 0 ? (
          <Empty>还没有疫苗提醒</Empty>
        ) : (
          vaccines.map((v) =>
            canEdit ? (
              <button
                type="button"
                className="vaccine-row"
                key={v.id}
                onClick={() => toggleVaccine(v)}
                disabled={updateVaccine.isPending}
                style={{ width: '100%', textAlign: 'left', cursor: 'pointer', background: 'transparent' }}
                title={v.isDone ? '点击标记为待接种' : '点击标记为已接种'}
              >
                <span className="v-date num">{v.dueDate.slice(5)}</span>
                <span
                  style={{
                    flex: 1,
                    color: v.isDone ? 'var(--ink-faint)' : 'var(--ink)',
                    textDecoration: v.isDone ? 'line-through' : 'none',
                  }}
                >
                  {v.name}
                </span>
                {v.isDone ? (
                  <span className="tag" style={{ background: 'var(--surface-2)', color: 'var(--ink-faint)' }}>
                    <Icon name="check" size={13} /> 已接种
                  </span>
                ) : (
                  <span className="badge todo">
                    <Icon name="clock" size={12} /> 待接种
                  </span>
                )}
              </button>
            ) : (
              <div className="vaccine-row" key={v.id}>
                <span className="v-date num">{v.dueDate.slice(5)}</span>
                <span
                  style={{
                    flex: 1,
                    color: v.isDone ? 'var(--ink-faint)' : 'var(--ink)',
                    textDecoration: v.isDone ? 'line-through' : 'none',
                  }}
                >
                  {v.name}
                </span>
                {v.isDone ? (
                  <span className="tag" style={{ background: 'var(--surface-2)', color: 'var(--ink-faint)' }}>
                    <Icon name="check" size={13} /> 已接种
                  </span>
                ) : (
                  <span className="badge todo">
                    <Icon name="clock" size={12} /> 待接种
                  </span>
                )}
              </div>
            ),
          )
        )}
      </div>

      {showEntry && <GrowthEntryModal babyId={baby.id} onClose={() => setShowEntry(false)} />}
      {showVaccine && <VaccineModal babyId={baby.id} onClose={() => setShowVaccine(false)} />}
    </div>
  )
}
