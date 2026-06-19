/* 自研 Toast：保留既有 useToast() API（show(message) 成功态轻提示）。
   ToastProvider 维护队列并渲染顶部居中的提示条（Halo：surface + lime 信号）。 */
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Icon } from './Icon'

type ShowToast = (message: string) => void

interface ToastItem {
  id: number
  msg: string
}

const ToastContext = createContext<ShowToast | null>(null)

const TOAST_MS = 2600

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])
  const nextId = useRef(1)
  const timers = useRef<Set<number>>(new Set())

  const show = useCallback<ShowToast>((msg) => {
    const id = nextId.current++
    setItems((list) => [...list, { id, msg }])
    const timer = window.setTimeout(() => {
      setItems((list) => list.filter((t) => t.id !== id))
      timers.current.delete(timer)
    }, TOAST_MS)
    timers.current.add(timer)
  }, [])

  // 卸载时清理未触发的定时器，避免对已卸载组件 setState。
  useEffect(() => {
    const pending = timers.current
    return () => {
      pending.forEach((t) => window.clearTimeout(t))
      pending.clear()
    }
  }, [])

  return (
    <ToastContext.Provider value={show}>
      {children}
      {items.length > 0 && (
        <div className="toasts" aria-live="polite">
          {items.map((t) => (
            <div key={t.id} className="toast">
              <Icon name="check" size={15} className="toast-ico" />
              {t.msg}
            </div>
          ))}
        </div>
      )}
    </ToastContext.Provider>
  )
}

/** 显示一条轻量提示（成功态）。调用点须位于 ToastProvider 子树内。 */
// eslint-disable-next-line react-refresh/only-export-components
export function useToast(): ShowToast {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast 必须在 ToastProvider 内使用')
  return ctx
}
