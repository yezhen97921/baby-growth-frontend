/* 媒体全屏预览（lightbox）：图片 contain 全图 / 视频内联播放，支持多图左右切换。
   Esc / 遮罩点击 / 关闭按钮退出；右上角提供下载/新窗口打开。经 portal 渲染到 body。 */
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from '@/components/ui/Icon'

export interface LightboxItem {
  type: 'image' | 'video'
  url: string
}

interface MediaLightboxProps {
  items: LightboxItem[]
  index: number
  onClose: () => void
}

export function MediaLightbox({ items, index, onClose }: MediaLightboxProps) {
  const [cur, setCur] = useState(index)
  const [failed, setFailed] = useState(false)
  const item = items[cur]
  const many = items.length > 1

  const go = (delta: number) => {
    setFailed(false)
    setCur((c) => (c + delta + items.length) % items.length)
  }

  useEffect(() => {
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      else if (e.key === 'ArrowLeft' && many) go(-1)
      else if (e.key === 'ArrowRight' && many) go(1)
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prevOverflow
      document.removeEventListener('keydown', onKey)
    }
    // go/onClose 稳定于本次挂载周期，items.length 不变
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onClose, many])

  if (!item) return null

  return createPortal(
    <div className="lightbox" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className="lightbox-bar">
        <a
          className="lightbox-btn"
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="下载 / 新窗口打开"
          title="下载 / 新窗口打开"
          onClick={(e) => e.stopPropagation()}
        >
          <Icon name="download" size={18} />
        </a>
        <button type="button" className="lightbox-btn" aria-label="关闭" title="关闭" onClick={onClose}>
          <Icon name="x" size={18} stroke={2.4} />
        </button>
      </div>

      {many && (
        <button
          type="button"
          className="lightbox-nav prev"
          aria-label="上一张"
          onMouseDown={(e) => e.stopPropagation()}
          onClick={() => go(-1)}
        >
          <Icon name="left" size={26} />
        </button>
      )}

      <div className="lightbox-stage" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
        {failed ? (
          <a
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            className="lightbox-fallback"
            onClick={(e) => e.stopPropagation()}
          >
            <Icon name="download" size={22} /> 此格式在当前设备无法直接播放 · 点此下载 / 打开
          </a>
        ) : item.type === 'video' ? (
          <video
            key={item.url}
            src={item.url}
            controls
            autoPlay
            playsInline
            preload="metadata"
            className="lightbox-media"
            onError={() => setFailed(true)}
          />
        ) : (
          <img key={item.url} src={item.url} alt="预览" className="lightbox-media" onError={() => setFailed(true)} />
        )}
      </div>

      {many && (
        <button
          type="button"
          className="lightbox-nav next"
          aria-label="下一张"
          onMouseDown={(e) => e.stopPropagation()}
          onClick={() => go(1)}
        >
          <Icon name="right" size={26} />
        </button>
      )}

      {many && <div className="lightbox-count num">{cur + 1} / {items.length}</div>}
    </div>,
    document.body,
  )
}
