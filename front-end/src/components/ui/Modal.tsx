/* 弹窗适配层：保留既有 Modal API（title/onClose/children/foot/icon/maxWidth），
   底层改用 antd Modal —— 焦点陷阱、body 滚动锁、Esc 关闭、遮罩点击、多层堆叠
   均由 antd 原生处理。调用点（11 处）无需改动。
   父组件按 {show && <XxxModal/>} 条件挂载，这里固定 open，卸载即关闭。 */
import type { ReactNode } from 'react'
import { Modal as AntModal } from 'antd'

interface ModalProps {
  title: string
  onClose: () => void
  children: ReactNode
  foot?: ReactNode
  icon?: ReactNode
  maxWidth?: number
}

export function Modal({ title, onClose, children, foot, icon, maxWidth }: ModalProps) {
  return (
    <AntModal
      open
      title={
        icon ? (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            {icon}
            {title}
          </span>
        ) : (
          title
        )
      }
      onCancel={onClose}
      footer={foot ?? null}
      width={maxWidth ?? 520}
      maskClosable
    >
      {children}
    </AntModal>
  )
}
