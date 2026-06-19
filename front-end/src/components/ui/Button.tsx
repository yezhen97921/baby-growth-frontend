/* 自研 Button（uiverse 风格 · Halo token）：兼容既有 antd Button 调用面。
   variants：primary（靛蓝实底）/ default（描边 ghost）/ text（无底文本），
   danger 修饰；loading 显示内联 spinner 并禁用。 */
import type { CSSProperties, MouseEventHandler, ReactNode } from 'react'

type ButtonType = 'primary' | 'default' | 'text'

interface ButtonProps {
  type?: ButtonType
  danger?: boolean
  size?: 'small' | 'middle'
  shape?: 'circle' | 'default'
  block?: boolean
  loading?: boolean
  icon?: ReactNode
  htmlType?: 'button' | 'submit' | 'reset'
  disabled?: boolean
  onClick?: MouseEventHandler<HTMLButtonElement>
  style?: CSSProperties
  className?: string
  title?: string
  children?: ReactNode
}

function classOf(type: ButtonType, danger: boolean): string {
  if (type === 'primary') return danger ? 'btn-danger' : 'btn-primary'
  if (type === 'text') return danger ? 'btn-text btn-text-danger' : 'btn-text'
  return danger ? 'btn-ghost btn-ghost-danger' : 'btn-ghost'
}

export function Button({
  type = 'default',
  danger = false,
  size,
  shape,
  block,
  loading,
  icon,
  htmlType = 'button',
  disabled,
  onClick,
  style,
  className,
  title,
  children,
}: ButtonProps) {
  const cls = [
    'btn',
    classOf(type, danger),
    size === 'small' ? 'btn-sm' : '',
    shape === 'circle' ? 'btn-circle' : '',
    block ? 'btn-block' : '',
    className || '',
  ]
    .filter(Boolean)
    .join(' ')
  return (
    <button
      type={htmlType}
      className={cls}
      style={style}
      title={title}
      disabled={disabled || loading}
      onClick={onClick}
    >
      {loading ? <span className="spin" aria-hidden="true" /> : icon}
      {children}
    </button>
  )
}
