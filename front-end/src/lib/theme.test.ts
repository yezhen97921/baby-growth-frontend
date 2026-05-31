import { describe, it, expect } from 'vitest'
import { buildTheme, mix, THEME_DEFAULTS } from './theme'

describe('theme · 净白·商店 token', () => {
  it('默认绿主色 + 橙高亮', () => {
    expect(THEME_DEFAULTS.primary).toBe('#2f9e60')
    expect(THEME_DEFAULTS.accent).toBe('#f1812e')
  })

  it('亮色版本为白底', () => {
    const v = buildTheme({ dark: false })
    expect(v['--bg']).toBe('#ffffff')
    expect(v['--primary']).toBe('#2f9e60')
    expect(v['--primary-ink']).toBe('#ffffff') // 绿底配白字
  })

  it('暗色版本为黑底', () => {
    const v = buildTheme({ dark: true })
    expect(v['--bg']).toBe('#000000')
  })

  it('mix 在两色间插值', () => {
    expect(mix('#000000', '#ffffff', 0.5)).toBe('#808080')
    expect(mix('#000000', '#ffffff', 0)).toBe('#000000')
  })

  it('允许覆盖主色', () => {
    const v = buildTheme({ primary: '#1f8a4c' })
    expect(v['--primary']).toBe('#1f8a4c')
  })
})
