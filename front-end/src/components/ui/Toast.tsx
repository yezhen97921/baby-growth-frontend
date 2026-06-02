/* 轻量 toast（移植自设计稿 .toast 样式 + useToast 行为）。 */
import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { Icon } from './Icon'

type ShowToast = (message: string) => void

const ToastContext = createContext<ShowToast>(() => {})

export function ToastProvider({ children }: { children: ReactNode }) {
  // 带单调自增 id：相同文案连续调用也会改变对象身份，从而重新渲染并重置计时
  // （否则 setMsg 对相同字符串会 bail-out，导致重复操作无任何反馈）。
  const [toast, setToast] = useState<{ id: number; msg: string } | null>(null)

  const show = useCallback((m: string) => {
    setToast((prev) => ({ id: (prev?.id ?? 0) + 1, msg: m }))
  }, [])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 2400)
    return () => clearTimeout(t)
  }, [toast])

  return (
    <ToastContext.Provider value={show}>
      {children}
      {toast && (
        <div className="toast">
          <Icon name="check" size={17} /> {toast.msg}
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
