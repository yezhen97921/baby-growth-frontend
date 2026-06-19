/* 自研 Modal（Halo）：保留既有 API（title/onClose/children/foot/icon/maxWidth）。
   Esc 关闭、遮罩点击关闭、body 滚动锁、Tab 焦点圈定，经 portal 渲染到 body。
   父组件按 {show && <XxxModal/>} 条件挂载，卸载即关闭。 */
import { useEffect, useRef } from 'react'
import type { KeyboardEvent, ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from './Icon'

interface ModalProps {
  title: string
  onClose: () => void
  children: ReactNode
  foot?: ReactNode
  icon?: ReactNode
  maxWidth?: number
}

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

export function Modal({ title, onClose, children, foot, icon, maxWidth }: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null)

  // body 滚动锁 + Esc 关闭 + 初始聚焦
  useEffect(() => {
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const prevFocus = document.activeElement as HTMLElement | null
    panelRef.current?.focus()
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prevOverflow
      document.removeEventListener('keydown', onKey)
      prevFocus?.focus?.()
    }
  }, [onClose])

  // Tab 焦点圈定在面板内
  const trapTab = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'Tab' || !panelRef.current) return
    const nodes = panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)
    if (nodes.length === 0) return
    const first = nodes[0]
    const last = nodes[nodes.length - 1]
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault()
      last.focus()
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault()
      first.focus()
    }
  }

  return createPortal(
    <div
      className="overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        ref={panelRef}
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        style={maxWidth ? { maxWidth } : undefined}
        onKeyDown={trapTab}
      >
        <div className="modal-head">
          <h3>
            {icon && <span className="modal-head-ico">{icon}</span>}
            {title}
          </h3>
          <button type="button" className="modal-x" aria-label="关闭" onClick={onClose}>
            <span className="x-fill x-fill-b" aria-hidden="true" />
            <span className="x-fill x-fill-r" aria-hidden="true" />
            <span className="x-fill x-fill-l" aria-hidden="true" />
            <span className="x-fill x-fill-t" aria-hidden="true" />
            <span className="x-glyph"><Icon name="x" size={16} stroke={2.4} /></span>
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {foot && <div className="modal-foot">{foot}</div>}
      </div>
    </div>,
    document.body,
  )
}
