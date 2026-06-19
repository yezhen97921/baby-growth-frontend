/* ============================================================
   theme.ts — 「Halo」暗色设计系统 token 编译器
   近黑三层表面 + 1px 发丝边框 + 森野绿(#2f9e60)行动色 + 深绿(#1b6b43)强调，
   四个信号色（lime/amber/cyan/magenta）各对应一种确定语义。
   暗色为默认；亮色为派生变体（保留明暗切换）。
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
  return luminance(hex) > 0.62 ? '#14151C' : '#ffffff'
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
  /** Halo 信号色：success=lime / warning=amber / info=cyan / danger=magenta */
  success: string
  warning: string
  info: string
  danger: string
  radius: number
  /** density multiplier。 */
  density: number
  fontDisplay: string
  fontUi: string
  fontNum: string
  light: Surface
  dark: Surface
  shadow: { sm: string; md: string; lg: string }
}

// Inter 不含 CJK，与苹方/思源黑组成字体栈；数字与代码走 JetBrains Mono。
const FONT_SANS =
  '"Inter Variable", Inter, -apple-system, BlinkMacSystemFont, "SF Pro SC", "PingFang SC", "Noto Sans SC", "Microsoft YaHei", system-ui, sans-serif'
const FONT_MONO =
  '"JetBrains Mono Variable", "JetBrains Mono", ui-monospace, "SF Mono", Menlo, "PingFang SC", monospace'

export const PRESET: Preset = {
  name: 'Halo',
  primary: '#2f9e60',
  accent: '#1b6b43',
  success: '#2BE08C',
  warning: '#F5D547',
  info: '#3DD7E5',
  danger: '#FF3A5C',
  radius: 10,
  density: 1.05,
  fontDisplay: FONT_SANS,
  fontUi: FONT_SANS,
  fontNum: FONT_MONO,
  light: {
    bg: '#F6F7FA',
    surface: '#FFFFFF',
    surface2: '#ECEEF4',
    ink: '#14151C',
    inkSoft: '#565C70',
    inkFaint: '#8A90A4',
    line: '#E2E4EC',
    lineStrong: '#C9CDDA',
  },
  dark: {
    bg: '#0A0B0F',
    surface: '#14151C',
    surface2: '#1E2029',
    ink: '#F2F4F8',
    inkSoft: '#A3A9BC',
    inkFaint: '#6E7488',
    line: '#2A2D38',
    lineStrong: '#3A3E4D',
  },
  shadow: {
    sm: '0 1px 2px rgba(0,0,0,.25)',
    md: '0 2px 8px rgba(0,0,0,.28), 0 8px 24px rgba(0,0,0,.22)',
    lg: '0 4px 16px rgba(0,0,0,.32), 0 24px 64px rgba(0,0,0,.38)',
  },
}

export interface ThemeOptions {
  dark?: boolean
  /** 用户可在设置里覆盖主色/高亮（仅当保留该功能时）。 */
  primary?: string
  accent?: string
}

/** 在当前表面上派生信号色的弱底（soft background）。 */
function soft(color: string, base: Surface, dark: boolean): string {
  return dark ? mix(color, base.surface2, 0.8) : mix(color, base.bg, 0.86)
}

/** 编译出一组 CSS 变量。 */
export function buildTheme(opts: ThemeOptions = {}): Record<string, string> {
  const dark = opts.dark !== false
  const base = dark ? PRESET.dark : PRESET.light
  const primary = opts.primary || PRESET.primary
  const accent = opts.accent || PRESET.accent

  const radius = PRESET.radius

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
    '--primary-soft': soft(primary, base, dark),
    '--primary-ink': inkOn(primary),
    '--accent': accent,
    '--accent-soft': soft(accent, base, dark),
    '--accent-ink': inkOn(accent),
    '--success': PRESET.success,
    '--success-soft': soft(PRESET.success, base, dark),
    '--warning': PRESET.warning,
    '--warning-soft': soft(PRESET.warning, base, dark),
    '--info': PRESET.info,
    '--info-soft': soft(PRESET.info, base, dark),
    '--danger': PRESET.danger,
    '--danger-soft': soft(PRESET.danger, base, dark),
    '--radius': radius + 'px',
    '--radius-sm': Math.round(radius * 0.7) + 'px',
    '--radius-lg': Math.round(radius * 1.4) + 'px',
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
  el.setAttribute('data-preset', 'halo')
  el.setAttribute('data-dark', String(opts.dark !== false))
}

export const THEME_DEFAULTS = { primary: PRESET.primary, accent: PRESET.accent }
