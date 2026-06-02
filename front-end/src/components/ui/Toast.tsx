/* Toast 适配层：保留既有 useToast() API，底层改用 antd message（已主题化、
   运行在 ThemeProvider 内的 antd <App> 上下文中，自动继承明暗主题与定位）。
   迁移到 antd 后不再需要自研 ToastProvider —— 上下文由 antd <App> 提供。 */
import { useCallback } from 'react'
import { App } from 'antd'

type ShowToast = (message: string) => void

/** 显示一条轻量提示（成功态）。调用点须位于 ThemeProvider 的 antd <App> 子树内。 */
export function useToast(): ShowToast {
  const { message } = App.useApp()
  return useCallback(
    (msg: string) => {
      void message.open({ type: 'success', content: msg })
    },
    [message],
  )
}
