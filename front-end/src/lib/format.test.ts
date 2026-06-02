import { describe, it, expect } from 'vitest'
import { ageString, ageLabel, ageMonths, untilLabel, isLocked, ymd, fmtDate, fmtYear } from './format'

describe('format · 月龄与年龄', () => {
  it('ageMonths 计算整月数（不足一月不计）', () => {
    expect(ageMonths('2024-01-15', '2026-05-30')).toBe(28)
    expect(ageMonths('2024-01-15', '2024-02-14')).toBe(0)
    expect(ageMonths('2024-01-15', '2024-02-15')).toBe(1)
  })

  it('ageString 输出中文年龄', () => {
    expect(ageString('2024-01-15', '2026-05-30')).toBe('2 岁 4 个月')
    expect(ageString('2026-01-15', '2026-07-15')).toBe('6 个月')
    expect(ageString('2024-01-15', '2026-01-15')).toBe('2 岁')
  })

  it('ageLabel 月龄转可读', () => {
    expect(ageLabel(6)).toBe('6 个月')
    expect(ageLabel(24)).toBe('2 岁')
    expect(ageLabel(28)).toBe('2 岁 4 个月')
  })

  it('ageLabel 对负月龄做 0 钳制（happenedAt 早于生日）', () => {
    expect(ageLabel(-3)).toBe('0 个月')
    expect(ageLabel(-13)).toBe('0 个月')
  })
})

describe('format · 写给未来的信倒计时', () => {
  const now = new Date('2026-05-30T00:00:00')

  it('未到期显示剩余年/月/天', () => {
    expect(untilLabel('2042-01-15T00:00:00', now)).toEqual({ open: false, text: '还有 15 年' })
    expect(untilLabel('2026-08-30T00:00:00', now).open).toBe(false)
    expect(untilLabel('2026-06-05T00:00:00', now)).toEqual({ open: false, text: '还有 6 天' })
  })

  it('已到期可开启', () => {
    expect(untilLabel('2026-01-15T00:00:00', now)).toEqual({ open: true, text: '已可开启' })
  })

  it('isLocked 判定加锁', () => {
    expect(isLocked('2042-01-15T00:00:00', now)).toBe(true)
    expect(isLocked('2020-01-01T00:00:00', now)).toBe(false)
    expect(isLocked(null, now)).toBe(false)
  })
})

describe('format · ymd', () => {
  it('格式化为 YYYY-MM-DD', () => {
    expect(ymd('2024-01-15T22:00:00')).toBe('2024-01-15')
  })

  // 纯日期串须按本地午夜解析（经 parse()），否则在负时区会差一天/一年。
  // 修复后无论运行时区如何均应保持原日期。
  it('纯日期串不发生时区漂移', () => {
    expect(ymd('2024-01-01')).toBe('2024-01-01')
    expect(ymd('2026-01-15')).toBe('2026-01-15')
    expect(fmtDate('2026-01-01')).toBe('1 月 1 日')
    expect(fmtYear('2026-01-01')).toBe('2026')
  })
})
