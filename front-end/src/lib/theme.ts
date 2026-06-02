/* ============================================================
   theme.ts — 「净白 · 商店」单一主题 token 编译器（移植自设计稿 theme.js）
   亮白留白 + 绿色主体(#2f9e60) + 橙色高亮(#f1812e)，支持亮/暗双版本。
   把 token 写成 documentElement 上的 CSS 变量，全站以此为准。
   ============================================================ */

type Rgb = [number, number, number]

function clamp(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)))
}

function hexToRgb(hex: string): Rgb {
  let h = hex.replace('#', '')
  if (h.length === 3) {
    h = h
      .split('')
      .map((c) => c + c)
      .join('')
  }
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
  ]
}

function rgbToHex(r: number, g: number, b: number): string {
  return '#' + [r, g, b].map((v) => clamp(v).toString(16).padStart(2, '0')).join('')
}

/** 在两色之间按比例 t 混合。 */
export function mix(a: string, b: string, t: number): string {
  const A = hexToRgb(a)
  const B = hexToRgb(b)
  return rgbToHex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t)
}

function luminance(hex: string): number {
  const c = hexToRgb(hex)
  return (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255
}

/** 在给定背景上选择对比清晰的文字色。 */
function inkOn(hex: string): string {
  return luminance(hex) > 0.62 ? '#1d1d1f' : '#ffffff'
}

interface Surface {
  bg: string
  surface: string
  surface2: string
  ink: string
  inkSoft: string
  inkFaint: string
  line: string
  lineStrong: string
}

interface Preset {
  name: string
  primary: string
  accent: string
  radius: number
  /** density multiplier，设计稿默认 comfy ≈ 1.18。 */
  density: number
  fontDisplay: string
  fontUi: string
  fontNum: string
  light: Surface
  dark: Surface
  shadow: { sm: string; md: string; lg: string }
}

// 系统字体栈（净白·商店 最终定稿：去掉文楷书卷感，改系统无衬线，更清爽）
const FONT_SANS =
  '-apple-system, BlinkMacSystemFont, "SF Pro SC", "PingFang SC", "Noto Sans SC", "Microsoft YaHei", system-ui, sans-serif'

export const PRESET: Preset = {
  name: '净白 · 商店',
  primary: '#2f9e60',
  accent: '#f1812e',
  radius: 16,
  density: 1.18,
  fontDisplay: FONT_SANS,
  fontUi: FONT_SANS,
  fontNum: FONT_SANS,
  light: {
    bg: '#ffffff',
    surface: '#ffffff',
    surface2: '#f4f6f4',
    ink: '#1d1f1d',
    inkSoft: '#6b716b',
    inkFaint: '#8a8f8a',
    line: '#ebeeec',
    lineStrong: '#d4dad5',
  },
  dark: {
    bg: '#000000',
    surface: '#161a17',
    surface2: '#1f251f',
    ink: '#f2f5f2',
    inkSoft: '#a9b0a9',
    inkFaint: '#828a82',
    line: '#222822',
    lineStrong: '#313a31',
  },
  shadow: {
    sm: '0 1px 3px rgba(0,0,0,.04)',
    md: '0 2px 8px rgba(0,0,0,.05), 0 8px 24px rgba(0,0,0,.05)',
    lg: '0 4px 16px rgba(0,0,0,.07), 0 20px 48px rgba(0,0,0,.10)',
  },
}

export interface ThemeOptions {
  dark?: boolean
  /** 用户可在设置里覆盖主色/高亮（仅当保留该功能时）。 */
  primary?: string
  accent?: string
}

/** 编译出一组 CSS 变量。 */
export function buildTheme(opts: ThemeOptions = {}): Record<string, string> {
  const dark = !!opts.dark
  const base = dark ? PRESET.dark : PRESET.light
  const primary = opts.primary || PRESET.primary
  const accent = opts.accent || PRESET.accent

  const primarySoft = dark ? mix(primary, base.surface2, 0.62) : mix(primary, base.bg, 0.82)
  const accentSoft = dark ? mix(accent, base.surface2, 0.62) : mix(accent, base.bg, 0.8)

  const radius = Math.round(PRESET.radius * 1.12) // comfy radiusScale

  return {
    '--bg': base.bg,
    '--surface': base.surface,
    '--surface-2': base.surface2,
    '--ink': base.ink,
    '--ink-soft': base.inkSoft,
    '--ink-faint': base.inkFaint,
    '--line': base.line,
    '--line-strong': base.lineStrong,
    '--primary': primary,
    '--primary-soft': primarySoft,
    '--primary-ink': inkOn(primary),
    '--accent': accent,
    '--accent-soft': accentSoft,
    '--radius': radius + 'px',
    '--radius-sm': Math.round(radius * 0.66) + 'px',
    '--radius-lg': Math.round(radius * 1.45) + 'px',
    '--radius-pill': '999px',
    '--space': String(PRESET.density),
    '--shadow-sm': PRESET.shadow.sm,
    '--shadow': PRESET.shadow.md,
    '--shadow-lg': PRESET.shadow.lg,
    '--font-ui': PRESET.fontUi,
    '--font-display': PRESET.fontDisplay,
    '--font-num': PRESET.fontNum,
    '--paper': 'none',
  }
}

/** 应用主题到目标元素（默认 <html>）。 */
export function applyTheme(opts: ThemeOptions = {}, el: HTMLElement = document.documentElement): void {
  const vars = buildTheme(opts)
  for (const [k, v] of Object.entries(vars)) {
    el.style.setProperty(k, v)
  }
  el.setAttribute('data-preset', 'd')
  el.setAttribute('data-dark', String(!!opts.dark))
}

export const THEME_DEFAULTS = { primary: PRESET.primary, accent: PRESET.accent }
