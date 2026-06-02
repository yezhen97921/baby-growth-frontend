/* 主题 Provider：统一持有暗色状态，驱动 antd ConfigProvider + 自研 CSS 变量。
   - antd 控件主题由 buildAntdTheme(dark) 提供；
   - 自研特有版式仍读 <html> 上的 CSS 变量，故同步调用 applyTheme(dark) 保持一致；
   - 内嵌 antd <App> 以提供 message/modal/notification 的上下文（见 useApp）。 */
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { App as AntApp, ConfigProvider } from 'antd'
import zhCN from 'antd/locale/zh_CN'
import dayjs from 'dayjs'
import 'dayjs/locale/zh-cn'
import { applyTheme } from '@/lib/theme'
import { buildAntdTheme } from '@/lib/antdTheme'

// antd 组件与 DatePicker 文案统一中文
dayjs.locale('zh-cn')

const THEME_KEY = 'bgp-dark'

interface DarkContextValue {
  dark: boolean
  setDark: (v: boolean | ((prev: boolean) => boolean)) => void
}

const DarkContext = createContext<DarkContextValue | null>(null)

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [dark, setDark] = useState<boolean>(() => localStorage.getItem(THEME_KEY) === '1')

  useEffect(() => {
    // 同步自研版式所依赖的 <html> CSS 变量，并持久化偏好
    applyTheme({ dark })
    localStorage.setItem(THEME_KEY, dark ? '1' : '0')
  }, [dark])

  const value = useMemo<DarkContextValue>(() => ({ dark, setDark }), [dark])

  return (
    <DarkContext.Provider value={value}>
      <ConfigProvider theme={buildAntdTheme(dark)} locale={zhCN}>
        <AntApp>{children}</AntApp>
      </ConfigProvider>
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
