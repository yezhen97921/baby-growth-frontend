/* 弹窗外壳（移植自设计稿 components.jsx）。Esc / 点遮罩关闭。
   含焦点陷阱、body 滚动锁、关闭后焦点恢复；多层弹窗时仅最顶层响应 Escape。 */
import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { Icon } from './Icon'

interface ModalProps {
  title: string
  onClose: () => void
  children: ReactNode
  foot?: ReactNode
  icon?: ReactNode
  maxWidth?: number
}

// 模块级弹窗栈：保证一次 Escape 只关闭最顶层弹窗（而非关掉所有堆叠弹窗）。
const modalStack: Array<() => void> = []

export function Modal({ title, onClose, children, foot, icon, maxWidth }: ModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null)
  // onClose 每次渲染身份可能变化；用 ref 持有最新值，使下面的 effect 仅在挂载/卸载执行一次，
  // 避免父级重渲染时反复重置 body 滚动锁与「上一焦点」。
  const onCloseRef = useRef(onClose)
  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    const close = () => onCloseRef.current()
    modalStack.push(close)
    const prevFocused = document.activeElement as HTMLElement | null
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const getFocusable = () =>
      Array.from(
        dialogRef.current?.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ) ?? [],
      ).filter((el) => el.offsetParent !== null)

    // 初始焦点移入弹窗
    ;(getFocusable()[0] ?? dialogRef.current)?.focus()

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (modalStack[modalStack.length - 1] !== close) return // 仅最顶层响应
        e.stopPropagation()
        close()
        return
      }
      if (e.key !== 'Tab') return
      const f = getFocusable()
      if (f.length === 0) {
        e.preventDefault()
        return
      }
      const first = f[0]
      const last = f[f.length - 1]
      const active = document.activeElement
      if (e.shiftKey && active === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && active === last) {
        e.preventDefault()
        first.focus()
      }
    }

    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      const i = modalStack.indexOf(close)
      if (i !== -1) modalStack.splice(i, 1)
      document.body.style.overflow = prevOverflow
      prevFocused?.focus?.()
    }
  }, [])

  return (
    <div
      className="overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        ref={dialogRef}
        className="modal"
        role="dialog"
        aria-modal="true"
        tabIndex={-1}
        style={maxWidth ? { maxWidth } : undefined}
      >
        <div className="modal-head">
          {icon && <span className="entry-type-icon">{icon}</span>}
          <h3>{title}</h3>
          <button className="icon-btn" style={{ marginLeft: 'auto' }} onClick={onClose} aria-label="关闭">
            <Icon name="x" size={18} />
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {foot && <div className="modal-foot">{foot}</div>}
      </div>
    </div>
  )
}
