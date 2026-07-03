/* 导出与备份：全量导出（zip）为真实下载（GET /api/export/zip，仅 admin 入口可见）；
   印成书（PDF）暂未开放，入口禁用。 */
import { useState } from 'react'
import { Button } from '@/components/ui'
import { Modal } from '@/components/ui/Modal'
import { Icon, type IconName } from '@/components/ui/Icon'
import { Photo } from '@/components/ui/primitives'
import { useToast } from '@/components/ui/Toast'

type Tab = 'book' | 'zip'

const EXPORT_LINES: readonly [IconName, string, string][] = [
  ['text', 'data.json', '全部结构化数据(日记 / 里程碑 / 成长 / 计划 / 信件)'],
  ['image', 'media_manifest.json', '媒体清单(原始文件在 OSS,按清单可整体取回)'],
  ['book', 'timeline.html', '双击即可离线浏览的纯静态时光轴'],
  ['download', 'README.txt', '数据结构说明,便于未来迁移'],
]

export function ExportModal({ onClose }: { onClose: () => void }) {
  const showToast = useToast()
  const [tab, setTab] = useState<Tab>('book')
  const [exporting, setExporting] = useState(false)

  const runExport = async () => {
    setExporting(true)
    try {
      const resp = await fetch('/api/export/zip', { credentials: 'include' })
      if (!resp.ok) throw new Error(`导出失败(HTTP ${resp.status})`)
      const blob = await resp.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'export.zip'
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
      showToast('export.zip 已就绪 · 已开始下载')
    } catch (err) {
      showToast(err instanceof Error ? err.message : '导出失败,请稍后重试')
    } finally {
      setExporting(false)
    }
  }

  return (
    <Modal
      title="导出与备份"
      icon={<Icon name="download" size={17} />}
      onClose={onClose}
      maxWidth={600}
      foot={
        tab === 'book' ? (
          <Button
            type="primary"
            icon={<Icon name="book" size={15} />}
            disabled
            title="印成书（PDF）功能暂未开放，敬请期待"
          >
            导出 PDF / 印成书（暂未开放）
          </Button>
        ) : (
          <Button
            type="primary"
            onClick={runExport}
            loading={exporting}
            icon={exporting ? undefined : <Icon name="download" size={15} />}
          >
            {exporting ? '正在生成 export.zip…' : '开始全量导出'}
          </Button>
        )
      }
    >
      <div className="export-tabs seg">
        <button className={tab === 'book' ? 'on' : ''} onClick={() => setTab('book')}>
          印成书 (PDF)
        </button>
        <button className={tab === 'zip' ? 'on' : ''} onClick={() => setTab('zip')}>
          全量导出 (zip)
        </button>
      </div>

      {tab === 'book' ? (
        <div>
          <div className="book-stage">
            <div className="book">
              <div className="book-cover">
                <div className="bc-eyebrow">成长纪念册</div>
                <h2>进一</h2>
                <div className="bc-sub">2024 — 2026 · 卷一</div>
                <Photo
                  label="封面照片"
                  className="bc-photo"
                  style={{ background: 'rgba(255,255,255,.18)', color: '#fff' }}
                />
                <div className="bc-sub" style={{ marginTop: 0 }}>
                  按时间自动排版 · 可印成实体书
                </div>
              </div>
            </div>
          </div>
          <p className="muted" style={{ fontSize: 12.5, textAlign: 'center', marginTop: 16 }}>
            印成书（PDF）功能暂未开放——先用「全量导出 (zip)」保底,物理介质方案在路上。
          </p>
        </div>
      ) : (
        <div>
          <p className="muted" style={{ fontSize: 13.5, marginTop: 0 }}>
            一键产出「脱离本系统也可读」的完整副本——这是开发者消失后,家人仍能取走全部记录的保底方案。
          </p>
          <div className="export-info">
            {EXPORT_LINES.map(([ic, t, d]) => (
              <div className="export-line" key={t}>
                <span className="ei-ic">
                  <Icon name={ic} size={16} />
                </span>
                <div>
                  <b>{t}</b>
                  <div className="muted" style={{ fontSize: 12.5 }}>
                    {d}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </Modal>
  )
}
