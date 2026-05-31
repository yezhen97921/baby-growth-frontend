/* 轻量 toast（移植自设计稿 .toast 样式 + useToast 行为）。 */
import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { Icon } from './Icon'

type ShowToast = (message: string) => void

const ToastContext = createContext<ShowToast>(() => {})

export function ToastProvider({ children }: { children: ReactNode }) {
  const [msg, setMsg] = useState<string | null>(null)

  const show = useCallback((m: string) => setMsg(m), [])

  useEffect(() => {
    if (!msg) return
    const t = setTimeout(() => setMsg(null), 2400)
    return () => clearTimeout(t)
  }, [msg])

  return (
    <ToastContext.Provider value={show}>
      {children}
      {msg && (
        <div className="toast">
          <Icon name="check" size={17} /> {msg}
        </div>
      )}
    </ToastContext.Provider>
  )
}

// hook 与 Provider 同文件维护（非组件导出会触发 fast-refresh 警告）
// eslint-disable-next-line react-refresh/only-export-components
export function useToast(): ShowToast {
  return useContext(ToastContext)
}
