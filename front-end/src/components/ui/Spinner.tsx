/* 环形 spinner：走 currentColor（黑底 loader 内为白色，按钮内随文字色）。 */
import type { CSSProperties } from 'react'

interface SpinnerProps {
  size?: number
  style?: CSSProperties
}

export function Spinner({ size = 14, style }: SpinnerProps) {
  return <span className="spin" aria-hidden="true" style={{ width: size, height: size, ...style }} />
}
