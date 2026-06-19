import { describe, it, expect } from 'vitest'
import { buildTheme, mix, THEME_DEFAULTS } from './theme'

describe('theme · Halo token', () => {
  it('默认靛蓝主色 + 青色高亮', () => {
    expect(THEME_DEFAULTS.primary).toBe('#5B6BFF')
    expect(THEME_DEFAULTS.accent).toBe('#3DD7E5')
  })

  it('暗色为默认（不传 dark 即近黑底）', () => {
    const v = buildTheme({})
    expect(v['--bg']).toBe('#0A0B0F')
    expect(v['--surface']).toBe('#14151C')
    expect(v['--line']).toBe('#2A2D38')
  })

  it('暗色版本为近黑三层表面', () => {
    const v = buildTheme({ dark: true })
    expect(v['--bg']).toBe('#0A0B0F')
    expect(v['--surface-2']).toBe('#1E2029')
    expect(v['--primary']).toBe('#5B6BFF')
    expect(v['--primary-ink']).toBe('#ffffff') // 靛蓝底配白字
  })

  it('亮色变体为浅底', () => {
    const v = buildTheme({ dark: false })
    expect(v['--bg']).toBe('#F6F7FA')
    expect(v['--surface']).toBe('#FFFFFF')
  })

  it('信号色四件套齐全', () => {
    const v = buildTheme({})
    expect(v['--success']).toBe('#2BE08C')
    expect(v['--warning']).toBe('#F5D547')
    expect(v['--info']).toBe('#3DD7E5')
    expect(v['--danger']).toBe('#FF3A5C')
    expect(v['--success-soft']).toBeTruthy()
    expect(v['--danger-soft']).toBeTruthy()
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
