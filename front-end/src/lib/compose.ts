/* 全局「写日记」信号：FAB / 快捷键 C·P / 顶栏按钮触发，时光轴页订阅后打开写日记弹窗。 */
import { createContext, useContext } from 'react'

export interface ComposeSignal {
  signal: number
  bump: () => void
}

export const ComposeContext = createContext<ComposeSignal>({ signal: 0, bump: () => {} })

export function useCompose(): ComposeSignal {
  return useContext(ComposeContext)
}
