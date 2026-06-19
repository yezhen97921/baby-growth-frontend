/* 自研 Alert（Halo 信号色）：兼容既有 antd Alert 调用面（type/message/showIcon）。 */
import type { CSSProperties, ReactNode } from 'react'
import { Icon, type IconName } from './Icon'

type AlertType = 'success' | 'info' | 'warning' | 'error'

const ICON_OF: Record<AlertType, IconName> = {
  success: 'check',
  info: 'info',
  warning: 'warn',
  error: 'warn',
}

interface AlertProps {
  type?: AlertType
  message: ReactNode
  showIcon?: boolean
  style?: CSSProperties
  className?: string
}

export function Alert({ type = 'info', message, showIcon, style, className }: AlertProps) {
  return (
    <div className={`alert alert-${type} ${className || ''}`} role="alert" style={style}>
      {showIcon && <Icon name={ICON_OF[type]} size={16} className="alert-ico" />}
      <span>{message}</span>
    </div>
  )
}
