import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, cleanup, fireEvent } from '@testing-library/react'
import { MediaLightbox, type LightboxItem } from './MediaLightbox'

afterEach(cleanup)

const images: LightboxItem[] = [
  { type: 'image', url: 'https://oss.example.com/a.jpg?sig=1' },
  { type: 'image', url: 'https://oss.example.com/b.jpg?sig=1' },
  { type: 'image', url: 'https://oss.example.com/c.jpg?sig=1' },
]

describe('MediaLightbox', () => {
  it('渲染图片预览与下载链接', () => {
    render(<MediaLightbox items={[images[0]]} index={0} onClose={vi.fn()} />)
    const img = screen.getByAltText('预览') as HTMLImageElement
    expect(img.src).toBe(images[0].url)
    expect(screen.getByLabelText('下载 / 新窗口打开')).toHaveAttribute('href', images[0].url)
  })

  it('单张图片不显示左右切换与计数', () => {
    render(<MediaLightbox items={[images[0]]} index={0} onClose={vi.fn()} />)
    expect(screen.queryByLabelText('上一张')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('下一张')).not.toBeInTheDocument()
  })

  it('多图支持下一张切换并更新计数', () => {
    render(<MediaLightbox items={images} index={0} onClose={vi.fn()} />)
    expect(screen.getByText('1 / 3')).toBeInTheDocument()
    fireEvent.click(screen.getByLabelText('下一张'))
    expect(screen.getByText('2 / 3')).toBeInTheDocument()
    const img = screen.getByAltText('预览') as HTMLImageElement
    expect(img.src).toBe(images[1].url)
  })

  it('上一张在首张时回环到末张', () => {
    render(<MediaLightbox items={images} index={0} onClose={vi.fn()} />)
    fireEvent.click(screen.getByLabelText('上一张'))
    expect(screen.getByText('3 / 3')).toBeInTheDocument()
  })

  it('视频类型渲染 video 元素', () => {
    render(
      <MediaLightbox items={[{ type: 'video', url: 'https://oss.example.com/v.mp4?sig=1' }]} index={0} onClose={vi.fn()} />,
    )
    // 组件经 portal 渲染到 document.body，故查 document 而非 render 容器
    expect(document.querySelector('video')).toBeTruthy()
  })

  it('点击关闭按钮触发 onClose', () => {
    const onClose = vi.fn()
    render(<MediaLightbox items={images} index={0} onClose={onClose} />)
    fireEvent.click(screen.getByLabelText('关闭'))
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('Esc 键触发 onClose', () => {
    const onClose = vi.fn()
    render(<MediaLightbox items={images} index={0} onClose={onClose} />)
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledOnce()
  })
})
