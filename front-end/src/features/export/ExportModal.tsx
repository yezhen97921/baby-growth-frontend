/* PDF 导出 / 印成书（移植自设计稿 features.jsx ExportModal）。 */
import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui'
import { Modal } from '@/components/ui/Modal'
import { Icon, type IconName } from '@/components/ui/Icon'
import { Photo } from '@/components/ui/primitives'
import { useToast } from '@/components/ui/Toast'

type Tab = 'book' | 'zip'

const EXPORT_LINES: readonly [IconName, string, string][] = [
  ['text', 'data.json', '全部结构化数据(日记 / 里程碑 / 成长 / 计划 / 信件)'],
  ['image', 'media/', '全部原始照片与视频,按 babies/{id}/ 组织'],
  ['book', '静态站点', '双击 index.html 即可离线浏览的时光轴'],
  ['download', 'README', '数据结构说明,便于未来迁移'],
]

export function ExportModal({ onClose }: { onClose: () => void }) {
  const showToast = useToast()
  const [tab, setTab] = useState<Tab>('book')
  const [prog, setProg] = useState(0)
  const [exporting, setExporting] = useState(false)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // 卸载（关闭弹窗）时清理计时器，避免泄漏与卸载后误弹「已就绪」toast。
  useEffect(
    () => () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
      if (timeoutRef.current) clearTimeout(timeoutRef.current)
    },
    [],
  )

  const runExport = () => {
    if (intervalRef.current) clearInterval(intervalRef.current)
    if (timeoutRef.current) clearTimeout(timeoutRef.current)
    setExporting(true)
    setProg(0)
    let p = 0
    intervalRef.current = setInterval(() => {
      p += Math.random() * 22 + 8
      if (p >= 100) {
        p = 100
        if (intervalRef.current) clearInterval(intervalRef.current)
        timeoutRef.current = setTimeout(() => {
          setExporting(false)
          showToast('export.zip 已就绪 · 已开始下载')
        }, 350)
      }
      setProg(Math.min(100, Math.round(p)))
    }, 260)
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
            onClick={() => showToast('正在生成 PDF · 约 86 页')}
          >
            导出 PDF / 印成书
          </Button>
        ) : (
          <Button
            type="primary"
            onClick={runExport}
            loading={exporting}
            icon={exporting ? undefined : <Icon name="download" size={15} />}
          >
            {exporting ? '导出中 ' + prog + '%' : '开始全量导出'}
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
                  共 86 页 · 含 142 张照片
                </div>
              </div>
            </div>
          </div>
          <div className="book-pages-thumbs">
            <div className="page-thumb">
              <div className="pt-h" />
              <div className="pt-img ph" />
              <div className="pt-l" style={{ width: '90%' }} />
              <div className="pt-l" style={{ width: '70%' }} />
              <div className="pt-cap">5 月 · 第一次分享</div>
            </div>
            <div className="page-thumb">
              <div className="pt-h" style={{ width: '40%' }} />
              <div style={{ display: 'flex', gap: 4 }}>
                <div className="pt-img ph" style={{ flex: 1 }} />
                <div className="pt-img ph" style={{ flex: 1 }} />
              </div>
              <div className="pt-l" style={{ width: '80%', marginTop: 6 }} />
              <div className="pt-cap">里程碑 · 走路</div>
            </div>
            <div className="page-thumb">
              <div className="pt-h" style={{ width: '55%' }} />
              <div className="pt-l" />
              <div className="pt-l" style={{ width: '88%' }} />
              <div className="pt-img ph" style={{ marginTop: 6 }} />
              <div className="pt-cap">成长曲线</div>
            </div>
          </div>
          <p className="muted" style={{ fontSize: 12.5, textAlign: 'center', marginTop: 16 }}>
            按时间自动排版 · 可印成实体书,物理介质永不依赖系统存活
          </p>
        </div>
      ) : (
        <div>
          <p className="muted" style={{ fontSize: 13.5, marginTop: 0 }}>
            一个命令产出「脱离本系统也可读」的完整副本——这是开发者消失后,家人仍能取走全部记录的保底方案。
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
          {exporting && (
            <div className="progress" style={{ marginTop: 18 }}>
              <i style={{ width: prog + '%' }} />
            </div>
          )}
        </div>
      )}
    </Modal>
  )
}
