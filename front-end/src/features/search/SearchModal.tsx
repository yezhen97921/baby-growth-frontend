/* 日记全文搜索弹窗。输入即查（300ms 防抖）；加锁的「未来信」不会出现在结果里。 */
import { useEffect, useState } from 'react'
import { Input } from '@/components/ui'
import { Modal } from '@/components/ui/Modal'
import { Icon } from '@/components/ui/Icon'
import { Empty } from '@/components/ui/primitives'
import { fmtDate, fmtTime } from '@/lib/format'
import type { DiaryType } from '@/lib/types'
import { useSearch } from './api'

const TYPE_LABEL: Record<DiaryType, string> = { text: '图文', image: '照片', video: '视频', audio: '语音' }

export function SearchModal({ babyId, onClose }: { babyId: string; onClose: () => void }) {
  const [q, setQ] = useState('')
  const [debounced, setDebounced] = useState('')

  // 输入防抖：停止输入 300ms 后才发起查询，避免逐字符打满后端
  useEffect(() => {
    const t = setTimeout(() => setDebounced(q), 300)
    return () => clearTimeout(t)
  }, [q])

  const { data, isFetching, isError } = useSearch(babyId, debounced)
  const hits = data ?? []
  const query = debounced.trim()

  return (
    <Modal title="搜索日记" icon={<Icon name="search" size={16} />} onClose={onClose} maxWidth={560}>
      <div className="field" style={{ marginBottom: 14 }}>
        <Input
          autoFocus
          allowClear
          prefix={<Icon name="search" size={14} />}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="搜索日记正文…"
        />
      </div>

      {query.length === 0 ? (
        <div className="muted" style={{ fontSize: 13, padding: '8px 2px' }}>
          输入关键词检索全部日记正文（加锁的「未来信」不参与检索）。
        </div>
      ) : isFetching ? (
        <div className="muted" style={{ padding: '24px 0', textAlign: 'center' }}>搜索中…</div>
      ) : isError ? (
        <Empty label="搜索失败">连接后端失败，请稍后重试</Empty>
      ) : hits.length === 0 ? (
        <Empty label="没有匹配">换个关键词试试</Empty>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {hits.map((h) => (
            <div key={h.id} className="card card-pad" style={{ padding: '12px 14px' }}>
              <div
                className="faint"
                style={{ fontSize: 12, display: 'flex', alignItems: 'center', gap: 8, marginBottom: 5 }}
              >
                <span className="chip" style={{ padding: '1px 9px' }}>{TYPE_LABEL[h.type]}</span>
                {fmtDate(h.recordedAt)} · {fmtTime(h.recordedAt)}
              </div>
              <div style={{ fontSize: 14, lineHeight: 1.6 }}>
                {h.contentText || <span className="faint">（无正文）</span>}
              </div>
            </div>
          ))}
        </div>
      )}
    </Modal>
  )
}
