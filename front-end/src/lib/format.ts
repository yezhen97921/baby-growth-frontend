/* 日期与格式化工具（移植自设计稿 data.js / components.jsx / features.jsx）。 */

export const WEEKDAYS = ['一', '二', '三', '四', '五', '六', '日'] as const
export const MONTH_NAMES = [
  '1 月', '2 月', '3 月', '4 月', '5 月', '6 月',
  '7 月', '8 月', '9 月', '10 月', '11 月', '12 月',
] as const
const WEEKDAY_CN = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'] as const

function parse(d: string): Date {
  return new Date(d + (d.length <= 10 ? 'T00:00:00' : ''))
}

/** from→to 的整月数（不足一月不计）。 */
export function monthsBetween(from: string, to: string): number {
  const a = parse(from)
  const b = parse(to)
  let m = (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth())
  if (b.getDate() < a.getDate()) m -= 1
  return m
}

export function ageMonths(birthday: string, at: string): number {
  return monthsBetween(birthday, at)
}

export function ageString(birthday: string, at: string): string {
  const m = monthsBetween(birthday, at)
  const y = Math.floor(m / 12)
  const mm = m % 12
  if (y <= 0) return `${mm} 个月`
  if (mm === 0) return `${y} 岁`
  return `${y} 岁 ${mm} 个月`
}

/** "m 个月" 或 "y 岁 m 个月"。 */
export function ageLabel(months: number): string {
  if (months < 12) return `${months} 个月`
  const y = Math.floor(months / 12)
  const mm = months % 12
  return `${y} 岁${mm ? ` ${mm} 个月` : ''}`
}

export function fmtDate(iso: string): string {
  const d = new Date(iso)
  return `${d.getMonth() + 1} 月 ${d.getDate()} 日`
}

export function fmtTime(iso: string): string {
  const d = new Date(iso)
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

export function weekdayCN(iso: string): string {
  return WEEKDAY_CN[new Date(iso).getDay()]
}

export function ymd(iso: string): string {
  const d = new Date(iso)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export interface UntilResult {
  open: boolean
  text: string
}

/** "写给未来的信" 倒计时文案。now 默认取当前时间。 */
export function untilLabel(unlockAt: string, now: Date = new Date()): UntilResult {
  const u = new Date(unlockAt)
  const ms = u.getTime() - now.getTime()
  if (ms <= 0) return { open: true, text: '已可开启' }
  const days = Math.ceil(ms / 86400000)
  const years = Math.floor(days / 365)
  if (years >= 1) return { open: false, text: `还有 ${years} 年` }
  if (days >= 30) return { open: false, text: `还有 ${Math.round(days / 30)} 个月` }
  return { open: false, text: `还有 ${days} 天` }
}

export function isLocked(unlockAt: string | null | undefined, now: Date = new Date()): boolean {
  return !!unlockAt && new Date(unlockAt).getTime() > now.getTime()
}
