/* 主题 Provider：统一持有暗色状态，驱动自研 CSS 变量（theme.ts → <html>），
   并挂载 ToastProvider 供全站 useToast() 使用。 */
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import dayjs from 'dayjs'
import 'dayjs/locale/zh-cn'
import { applyTheme } from '@/lib/theme'
import { ToastProvider } from '@/components/ui/Toast'

// 日期文案统一中文
dayjs.locale('zh-cn')

const THEME_KEY = 'bgp-dark'

interface DarkContextValue {
  dark: boolean
  setDark: (v: boolean | ((prev: boolean) => boolean)) => void
}

const DarkContext = createContext<DarkContextValue | null>(null)

export function ThemeProvider({ children }: { children: ReactNode }) {
  // Halo 暗色为默认：仅当用户显式选过亮色（'0'）时走亮色。
  const [dark, setDark] = useState<boolean>(() => localStorage.getItem(THEME_KEY) !== '0')

  useEffect(() => {
    // 同步自研版式所依赖的 <html> CSS 变量，并持久化偏好
    applyTheme({ dark })
    localStorage.setItem(THEME_KEY, dark ? '1' : '0')
  }, [dark])

  const value = useMemo<DarkContextValue>(() => ({ dark, setDark }), [dark])

  return (
    <DarkContext.Provider value={value}>
      <ToastProvider>{children}</ToastProvider>
    </DarkContext.Provider>
  )
}

// hook 与 Provider 同文件维护（非组件导出会触发 fast-refresh 警告）
// eslint-disable-next-line react-refresh/only-export-components
export function useDarkMode(): DarkContextValue {
  const ctx = useContext(DarkContext)
  if (!ctx) throw new Error('useDarkMode 必须在 ThemeProvider 内使用')
  return ctx
}
