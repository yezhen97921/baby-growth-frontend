import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import { Modal } from './Modal'

afterEach(cleanup)

describe('Modal', () => {
  it('渲染标题与内容，dialog 语义齐全', () => {
    render(
      <Modal title="编辑档案" onClose={vi.fn()}>
        正文内容
      </Modal>,
    )
    expect(screen.getByText('正文内容')).toBeInTheDocument()
    const dialog = screen.getByRole('dialog')
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(dialog).toHaveAttribute('aria-label', '编辑档案')
  })

  it('Esc 触发 onClose', () => {
    const onClose = vi.fn()
    render(
      <Modal title="t" onClose={onClose}>
        x
      </Modal>,
    )
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('关闭按钮触发 onClose', () => {
    const onClose = vi.fn()
    render(
      <Modal title="t" onClose={onClose}>
        x
      </Modal>,
    )
    fireEvent.click(screen.getByLabelText('关闭'))
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('点击遮罩（panel 之外）触发 onClose；点击 panel 内部不触发', () => {
    const onClose = vi.fn()
    render(
      <Modal title="t" onClose={onClose}>
        x
      </Modal>,
    )
    const overlay = document.querySelector('.overlay')!
    fireEvent.mouseDown(overlay) // target === currentTarget
    expect(onClose).toHaveBeenCalledTimes(1)

    fireEvent.mouseDown(screen.getByRole('dialog')) // panel 内部
    expect(onClose).toHaveBeenCalledTimes(1) // 未增加
  })

  it('挂载锁定 body 滚动，卸载后还原', () => {
    const { unmount } = render(
      <Modal title="t" onClose={vi.fn()}>
        x
      </Modal>,
    )
    expect(document.body.style.overflow).toBe('hidden')
    unmount()
    expect(document.body.style.overflow).toBe('')
  })
})
