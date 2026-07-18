/* 时光轴：按月分组日记流 + 写日记(Tiptap+直传) + 标签筛选 + 日历跳转 + 三个功能弹窗。
   移植自设计稿 timeline.jsx，接真实 API。布局固定单列 flow（已移除布局微调）。 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Button, Input, Loading, Segmented, Select } from '@/components/ui'
import { Icon } from '@/components/ui/Icon'
import { Photo, TagPill, Empty } from '@/components/ui/primitives'
import { Modal } from '@/components/ui/Modal'
import { useToast } from '@/components/ui/Toast'
import { useAuth, hasRole } from '@/lib/auth'
import { ApiError } from '@/lib/api'
import { useCurrentBaby } from '@/lib/baby'
import { useCompose } from '@/lib/compose'
import { enqueueDiary, newClientId } from '@/lib/offlineQueue'
import { useTags, useCreateTag } from '@/lib/tags'
import { useMembers } from '@/features/users/api'
import { useUpload } from '@/lib/upload'
import { fmtDate, fmtTime, isLocked, ymd, MONTH_NAMES, WEEKDAYS } from '@/lib/format'
import { tiptapToSafeHtml } from '@/lib/richtext'
import type { Diary, DiaryType, DiaryVisibility, Tag, TiptapDoc } from '@/lib/types'
import { HeroHeader } from '@/components/layout/HeroHeader'
import { useDiaries, useCreateDiary, useUpdateDiary, useDeleteDiary, useToggleReaction, type DiaryDraft, type DiaryPatch } from './api'
import { visibilityBadge } from './visibility'
import { useOfflineDrafts } from './useOfflineDrafts'
import { DiaryEditor } from './DiaryEditor'
import { VoiceRecorder } from './VoiceRecorder'
import { CommentPanel } from './CommentPanel'
import { MediaLightbox, type LightboxItem } from './MediaLightbox'
import { SearchModal } from '@/features/search/SearchModal'
import { LettersModal } from '@/features/letters/LettersModal'
// AI 月报暂未开放；启用时恢复：import { ReportModal } from '@/features/report/ReportModal'
import { ExportModal } from '@/features/export/ExportModal'

const TYPE_ICON: Record<DiaryType, 'text' | 'image' | 'video' | 'mic'> = {
  text: 'text',
  image: 'image',
  video: 'video',
  audio: 'mic',
}

interface MonthGroup {
  key: string
  label: string
  items: Diary[]
}

function groupByMonth(diaries: Diary[]): MonthGroup[] {
  const map: Record<string, Diary[]> = {}
  diaries.forEach((d) => {
    const dt = new Date(d.recordedAt)
    const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`
    ;(map[key] = map[key] || []).push(d)
  })
  return Object.keys(map)
    .sort()
    .reverse()
    .map((k) => ({
      key: k,
      label: `${k.split('-')[0]} 年 ${MONTH_NAMES[+k.split('-')[1] - 1]}`,
      items: map[k].sort((a, b) => +new Date(b.recordedAt) - +new Date(a.recordedAt)),
    }))
}

/* ---------- 单条日记卡片 ---------- */
function EntryCard({
  d,
  tagMap,
  babyId,
  canInteract,
  currentUserId,
  canModerate,
  editable,
  onEdit,
  onDelete,
  deleting,
}: {
  d: Diary
  tagMap: Record<string, Tag>
  babyId: string
  /** 能否心疼 / 留言（guest+）。visitor 只读计数。 */
  canInteract: boolean
  currentUserId: string | undefined
  /** editor+ 可删除任意留言。 */
  canModerate: boolean
  editable?: boolean
  onEdit?: () => void
  onDelete?: () => void
  deleting?: boolean
}) {
  const toggleReaction = useToggleReaction(babyId)
  const [showComments, setShowComments] = useState(false)
  const [audioError, setAudioError] = useState(false)
  const [lightbox, setLightbox] = useState<{ items: LightboxItem[]; index: number } | null>(null)
  const showToast = useToast()

  const toggleLike = () => {
    if (!canInteract || toggleReaction.isPending) return
    toggleReaction.mutate(
      { id: d.id, reacted: d.reactedByMe },
      { onError: (e) => showToast(e instanceof Error ? e.message : '操作失败') },
    )
  }

  if (isLocked(d.unlockAt)) {
    return (
      <div className="entry locked-card entry-pad">
        <div className="entry-head">
          <span className="entry-type-icon" style={{ background: 'var(--surface-2)', color: 'var(--ink-faint)' }}>
            <Icon name="lock" size={16} />
          </span>
          <span className="entry-when">写给未来的信</span>
        </div>
        <div className="entry-body muted" style={{ fontStyle: 'italic' }}>
          一封锁定的信 · 将在{' '}
          <b className="num" style={{ color: 'var(--ink-soft)' }}>
            {ymd(d.unlockAt!)}
          </b>{' '}
          解锁
        </div>
        <div className="faint" style={{ fontSize: 12.5, marginTop: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
          <Icon name="lock" size={13} /> 未到解锁时间，所有人（含管理员）均不可见内容
        </div>
      </div>
    )
  }

  const photos = d.media.filter((m) => m.type === 'image')
  const audio = d.media.find((m) => m.type === 'audio')
  const video = d.media.find((m) => m.type === 'video')
  const mediaClass = photos.length === 1 ? 'one' : photos.length === 2 ? 'two' : 'many'
  // 可预览的图片集合（有签名 URL 的）；点击某张按其在该集合内的次序打开 lightbox。
  const photoItems: LightboxItem[] = photos.filter((p) => p.url).map((p) => ({ type: 'image', url: p.url }))
  const bodyHtml = d.content ? tiptapToSafeHtml(d.content as TiptapDoc) : ''
  const isProse = d.type === 'text' || d.type === 'audio'

  return (
    <div className="entry entry-pad">
      <div className="entry-head">
        <span className="entry-type-icon">
          <Icon name={TYPE_ICON[d.type]} size={17} />
        </span>
        <span className="entry-when">
          {fmtDate(d.recordedAt)} · {fmtTime(d.recordedAt)}
        </span>
        {(() => {
          const vb = visibilityBadge(d)
          return vb ? (
            <span
              title={vb.label}
              style={{
                marginLeft: 8,
                fontSize: 11.5,
                color: 'var(--ink-faint)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                background: 'var(--surface-2)',
                padding: '2px 8px',
                borderRadius: 999,
                whiteSpace: 'nowrap',
              }}
            >
              <Icon name={vb.icon} size={11} /> {vb.label}
            </span>
          ) : null
        })()}
        {editable && (
          <span style={{ marginLeft: 'auto', display: 'flex', gap: 4 }}>
            <Button
              type="text"
              shape="circle"
              onClick={onEdit}
              aria-label="编辑日记"
              title="编辑日记"
              icon={<Icon name="edit" size={15} />}
            />
            <Button
              type="text"
              shape="circle"
              danger
              onClick={onDelete}
              disabled={deleting}
              aria-label="删除日记"
              title="删除日记"
              icon={<Icon name="trash" size={15} />}
            />
          </span>
        )}
      </div>

      {bodyHtml ? (
        <div className={'entry-body' + (isProse ? ' dia' : '')} dangerouslySetInnerHTML={{ __html: bodyHtml }} />
      ) : (
        <div className={'entry-body' + (isProse ? ' dia' : '')}>{d.contentText}</div>
      )}

      {audio && (
        <div
          className="card card-pad"
          style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 12, background: 'var(--surface-2)', boxShadow: 'none', padding: '10px 14px' }}
        >
          <span className="entry-type-icon">
            <Icon name="mic" size={16} />
          </span>
          {audio.transcodeStatus === 'pending' ? (
            <span className="faint" style={{ fontSize: 13 }}>
              语音处理中…（转码完成后可播放）
            </span>
          ) : audio.url ? (
            audioError ? (
              <a
                href={audio.url}
                target="_blank"
                rel="noopener noreferrer"
                className="faint"
                style={{ fontSize: 13, display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--primary)' }}
              >
                <Icon name="download" size={14} /> 此格式在当前设备无法直接播放 · 点此下载/打开
              </a>
            ) : (
              <audio
                src={audio.url}
                controls
                preload="metadata"
                onError={() => setAudioError(true)}
                style={{ flex: 1, minWidth: 0, height: 36 }}
              />
            )
          ) : (
            <span className="faint" style={{ fontSize: 13 }}>
              语音已保存 · 播放地址生成中
            </span>
          )}
        </div>
      )}

      {photos.length > 0 && (
        <div className={'entry-media ' + mediaClass}>
          {photos.slice(0, 6).map((m) => {
            const idx = m.url ? photoItems.findIndex((p) => p.url === m.url) : -1
            return (
              <Photo
                key={m.id}
                label="照片"
                src={m.url}
                onClick={idx >= 0 ? () => setLightbox({ items: photoItems, index: idx }) : undefined}
              />
            )
          })}
        </div>
      )}
      {video && (() => {
        // 转码中不出播放入口；完成且有 URL 才可点击预览。
        const playable = !!video.url && video.transcodeStatus !== 'pending'
        const openVideo = () => setLightbox({ items: [{ type: 'video', url: video.url }], index: 0 })
        return (
          <div
            className={'ph' + (playable ? ' video-thumb' : '')}
            style={{ aspectRatio: '16/9', marginTop: photos.length ? 7 : 13 }}
            onClick={playable ? openVideo : undefined}
            role={playable ? 'button' : undefined}
            tabIndex={playable ? 0 : undefined}
            aria-label={playable ? '播放视频' : undefined}
            onKeyDown={
              playable
                ? (e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      openVideo()
                    }
                  }
                : undefined
            }
          >
            {playable ? (
              <div className="play-badge">
                <span>
                  <Icon name="video" size={24} />
                </span>
              </div>
            ) : (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Icon name="video" size={14} />{' '}
                {video.transcodeStatus === 'pending'
                  ? '视频处理中…（转码完成后可播放）'
                  : video.transcodeStatus === 'failed'
                    ? '视频处理失败'
                    : '视频 · 播放地址生成中'}
              </span>
            )}
          </div>
        )
      })()}

      {d.tagIds.length > 0 && (
        <div className="entry-tags">
          {d.tagIds.map((t) => (
            <TagPill key={t} tag={tagMap[t]} />
          ))}
        </div>
      )}

      <div className="entry-foot">
        <button
          type="button"
          className={'foot-btn' + (d.reactedByMe ? ' liked' : '')}
          onClick={toggleLike}
          disabled={!canInteract || toggleReaction.isPending}
          aria-pressed={d.reactedByMe}
          title={canInteract ? (d.reactedByMe ? '取消心疼' : '心疼') : '仅可编辑成员可心疼'}
        >
          <Icon name="heart" size={16} filled={d.reactedByMe} /> 心疼
          {d.reactionCount > 0 && <span className="foot-count num">{d.reactionCount}</span>}
        </button>
        <button
          type="button"
          className={'foot-btn' + (showComments ? ' on' : '')}
          onClick={() => setShowComments((v) => !v)}
          aria-expanded={showComments}
          title="留言"
        >
          <Icon name="comment" size={16} /> 留言
          {d.commentCount > 0 && <span className="foot-count num">{d.commentCount}</span>}
        </button>
      </div>

      {showComments && (
        <CommentPanel
          diaryId={d.id}
          babyId={babyId}
          canComment={canInteract}
          currentUserId={currentUserId}
          canModerate={canModerate}
        />
      )}

      {lightbox && (
        <MediaLightbox items={lightbox.items} index={lightbox.index} onClose={() => setLightbox(null)} />
      )}
    </div>
  )
}

/* ---------- 小日历 ---------- */
function MiniCal({ diaries, selDay, onSel }: { diaries: Diary[]; selDay: string | null; onSel: (k: string | null) => void }) {
  const now = new Date()
  const [cursor, setCursor] = useState(new Date(now.getFullYear(), now.getMonth(), 1))
  const y = cursor.getFullYear()
  const m = cursor.getMonth()
  const days = new Date(y, m + 1, 0).getDate()
  let first = new Date(y, m, 1).getDay()
  first = first === 0 ? 6 : first - 1 // 周一为首
  const haveSet = new Set(
    diaries.map((d) => {
      const dt = new Date(d.recordedAt)
      return `${dt.getFullYear()}-${dt.getMonth()}-${dt.getDate()}`
    }),
  )
  const cells: (number | null)[] = []
  for (let i = 0; i < first; i++) cells.push(null)
  for (let d = 1; d <= days; d++) cells.push(d)
  const key = (d: number) => `${y}-${m}-${d}`

  return (
    <div className="card cal">
      <div className="cal-head">
        <button className="icon-btn" style={{ width: 30, height: 30 }} onClick={() => setCursor(new Date(y, m - 1, 1))}>
          <Icon name="left" size={15} />
        </button>
        <span className="my">
          {y} 年 {MONTH_NAMES[m]}
        </span>
        <button className="icon-btn" style={{ width: 30, height: 30 }} onClick={() => setCursor(new Date(y, m + 1, 1))}>
          <Icon name="right" size={15} />
        </button>
      </div>
      <div className="cal-grid">
        {WEEKDAYS.map((w) => (
          <div key={w} className="cal-wd">
            {w}
          </div>
        ))}
        {cells.map((d, i) =>
          d === null ? (
            <div key={'e' + i} />
          ) : (
            <button
              key={d}
              className={'cal-day' + (haveSet.has(key(d)) ? ' has' : '') + (selDay === key(d) ? ' sel' : '')}
              onClick={() => onSel(selDay === key(d) ? null : key(d))}
            >
              {d}
            </button>
          ),
        )}
      </div>
    </div>
  )
}

/* ---------- 写日记弹窗 ---------- */
interface UploadedMedia {
  storageKey: string
  type: 'image' | 'video' | 'audio'
  name: string
}

function ComposeModal({
  babyId,
  tags,
  editing,
  onClose,
  onDone,
}: {
  babyId: string
  tags: Tag[]
  editing?: Diary
  onClose: () => void
  onDone: (msg: string) => void
}) {
  const isEdit = !!editing
  const { user } = useAuth()
  const canCreateTag = hasRole(user, 'admin')
  const [type, setType] = useState<DiaryType>(editing?.type ?? 'text')
  const [doc, setDoc] = useState<{ json: TiptapDoc | null; text: string }>({
    json: (editing?.content as TiptapDoc | null) ?? null,
    text: editing?.contentText ?? '',
  })
  const [sel, setSel] = useState<string[]>(editing?.tagIds ?? [])
  const [uploaded, setUploaded] = useState<UploadedMedia[]>([])
  const [uploadErr, setUploadErr] = useState<string | null>(null)
  const [newTag, setNewTag] = useState('')
  const [visibility, setVisibility] = useState<DiaryVisibility>(editing?.visibility ?? 'all')
  const [visibleTo, setVisibleTo] = useState<string[]>(editing?.visibleTo ?? [])
  const fileRef = useRef<HTMLInputElement>(null)
  const { upload, uploading, progress, error } = useUpload(babyId)
  const create = useCreateDiary(babyId)
  const update = useUpdateDiary(babyId)
  const createTag = useCreateTag(babyId)
  // 仅在「仅指定成员」时拉取成员名录；日记作者始终可见自己的日记，故从候选中剔除。
  // 注意剔除的是「作者」而非「当前登录者」：editor 跨作者编辑时，登录者≠作者，
  // 应保留作者之外的全部成员（含 editor 自己，若其本就在白名单内）。
  const { data: members, isLoading: membersLoading } = useMembers(visibility === 'specific')
  const authorId = editing?.createdBy ?? user?.id
  const memberOptions = useMemo(
    () =>
      (members ?? [])
        .filter((m) => m.id !== authorId)
        .map((m) => ({ value: m.id, label: m.name || '未命名成员' })),
    [members, authorId],
  )

  const busy = create.isPending || update.isPending

  const types: { k: DiaryType; label: string; ic: 'text' | 'image' | 'video' | 'mic' }[] = [
    { k: 'text', label: '图文', ic: 'text' },
    { k: 'image', label: '照片', ic: 'image' },
    { k: 'video', label: '视频', ic: 'video' },
    { k: 'audio', label: '语音', ic: 'mic' },
  ]

  const toggleTag = (id: string) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))

  const addTag = () => {
    const name = newTag.trim()
    if (!name || createTag.isPending) return
    createTag.mutate(name, {
      onSuccess: (t) => {
        setNewTag('')
        // 创建成功后自动选中新标签（列表由 invalidate 后的查询刷新带回）
        setSel((s) => (s.includes(t.id) ? s : [...s, t.id]))
      },
      onError: (e) => setUploadErr(e instanceof Error ? e.message : '创建标签失败'),
    })
  }

  const onFiles = async (files: FileList | null) => {
    if (!files) return
    setUploadErr(null)
    for (const file of Array.from(files)) {
      try {
        const r = await upload(file)
        setUploaded((u) => [...u, { storageKey: r.storageKey, type: r.type, name: file.name }])
      } catch {
        // 单文件失败仅内联提示；切勿调用 onDone（会关闭弹窗并丢失草稿/标签/已成功上传的媒体）
        setUploadErr('上传失败：' + file.name)
      }
    }
  }

  // 语音：一条日记只挂一段音频，重录/重选即替换
  const onAudioFile = async (file: File) => {
    setUploadErr(null)
    try {
      const r = await upload(file)
      setUploaded([{ storageKey: r.storageKey, type: r.type, name: file.name }])
    } catch {
      setUploadErr('上传失败：' + file.name)
    }
  }

  // 「仅指定成员」必须至少选 1 人才能发布（镜像后端 422；后端才是真正裁决）。
  const visibilityOk = visibility !== 'specific' || visibleTo.length > 0
  // 编辑模式：始终可保存（正文可能本就为空，如纯照片日记，仍允许改标签/可见性）。
  // 语音类型必须有音频；其余类型正文或媒体二者其一。
  const contentOk = type === 'audio' ? uploaded.length > 0 : doc.text.trim().length > 0 || uploaded.length > 0
  const canSubmit = (isEdit ? true : contentOk) && visibilityOk
  const submit = () => {
    if (!canSubmit || busy) return
    if (isEdit && editing) {
      // 改正文 + 标签 + 可见范围；type / 媒体 / 时间 / 解锁时间保持不变（后端按未传字段保留）。
      const patch: DiaryPatch = {
        content: doc.json,
        contentText: doc.text.trim(),
        tagIds: sel,
        visibility,
        visibleTo: visibility === 'specific' ? visibleTo : [],
      }
      update.mutate(
        { id: editing.id, patch },
        {
          onSuccess: () => onDone('已更新这条记录'),
          onError: (e) => onDone(e instanceof Error ? e.message : '保存失败'),
        },
      )
      return
    }
    const clientId = newClientId()
    const draft: DiaryDraft = {
      babyId,
      type,
      content: doc.json,
      contentText: doc.text.trim(),
      recordedAt: new Date().toISOString(),
      unlockAt: null,
      tagIds: sel,
      mediaKeys: uploaded.map((u) => u.storageKey),
      visibility,
      visibleTo: visibility === 'specific' ? visibleTo : [],
      clientId,
    }
    create.mutate(draft, {
      onSuccess: () => onDone('已记下一条 · ' + fmtDate(draft.recordedAt)),
      onError: (e) => {
        // 网络失败（fetch 抛错 → ApiError status 0，或浏览器离线）：纯文本日记转入离线队列，
        // 联网后自动重放（后端 clientId 幂等）。含媒体的日记需直传 OSS，离线无法完成，仅提示。
        const offline = (e instanceof ApiError && e.status === 0) || !navigator.onLine
        if (offline && type === 'text' && uploaded.length === 0) {
          enqueueDiary({
            clientId,
            babyId,
            content: draft.content,
            contentText: draft.contentText,
            recordedAt: draft.recordedAt,
            unlockAt: draft.unlockAt,
            tagIds: draft.tagIds,
            visibility: draft.visibility,
            visibleTo: draft.visibleTo,
          })
          onDone('已离线保存，联网后自动上传')
        } else if (offline) {
          setUploadErr('网络不可用：含照片/视频/语音的日记暂不能离线保存，请联网后重试')
        } else {
          onDone(e instanceof Error ? e.message : '保存失败')
        }
      },
    })
  }

  return (
    <Modal
      title={isEdit ? '编辑这条记录' : '记一条 · 进一'}
      icon={<Icon name={isEdit ? 'edit' : 'feather'} size={17} />}
      onClose={onClose}
      foot={
        <>
          <Button onClick={onClose}>取消</Button>
          <Button
            type="primary"
            onClick={submit}
            disabled={!canSubmit}
            loading={busy}
            icon={<Icon name="check" size={16} />}
          >
            {isEdit ? '保存修改' : '记下来'}
          </Button>
        </>
      }
    >
      {/* 编辑模式不改类型（类型与已存媒体强绑定），仅创建时可选 */}
      {!isEdit && (
        <div className="field">
          <label>类型</label>
          <Segmented
            block
            value={type}
            onChange={(v) => {
              const k = v as DiaryType
              if (k === type) return
              setType(k)
              // 任意类型切换都清空已传媒体，避免提交出与 type 不符的隐藏媒体
              setUploaded([])
              setUploadErr(null)
            }}
            options={types.map((t) => ({
              value: t.k,
              label: (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Icon name={t.ic} size={16} />
                  {t.label}
                </span>
              ),
            }))}
          />
        </div>
      )}

      {!isEdit && type === 'audio' && (
        <div className="field">
          <label>语音（录一段，或选择音频文件）</label>
          <VoiceRecorder onRecorded={(f) => void onAudioFile(f)} disabled={uploading} />
          {uploaded.length > 0 && (
            <div
              className="card"
              style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px', background: 'var(--surface-2)', boxShadow: 'none' }}
            >
              <Icon name="mic" size={15} />
              <span style={{ flex: 1, fontSize: 13, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {uploaded[0].name}
              </span>
              <Button
                type="text"
                shape="circle"
                danger
                aria-label="移除音频"
                title="移除音频"
                onClick={() => setUploaded([])}
                icon={<Icon name="trash" size={14} />}
              />
            </div>
          )}
          <input ref={fileRef} type="file" accept="audio/*" hidden onChange={(e) => e.target.files?.[0] && void onAudioFile(e.target.files[0])} />
          <div className="drop" style={{ marginTop: 10 }} onClick={() => fileRef.current?.click()}>
            <Icon name="mic" size={22} style={{ marginBottom: 6 }} />
            <div style={{ fontSize: 13 }}>{uploading ? `上传中… ${progress}%` : '点击选择音频文件（前端直传 OSS）'}</div>
          </div>
          {uploadErr && (
            <div className="faint" style={{ fontSize: 12, marginTop: 6, color: '#a33' }}>
              {uploadErr}
            </div>
          )}
        </div>
      )}

      <div className="field">
        <label>{type === 'audio' ? '配点文字（可选）' : '今天想记下的'}</label>
        <DiaryEditor
          initialContent={editing?.content as TiptapDoc | null}
          onChange={(json, text) => setDoc({ json, text })}
          placeholder="比如：今天一一第一次自己……"
        />
      </div>

      {!isEdit && (type === 'image' || type === 'video') && (
        <div className="field">
          <label>{type === 'video' ? '视频' : '照片'}（前端直传 OSS）</label>
          {uploaded.length > 0 && (
            <div className="entry-media many" style={{ marginBottom: 10 }}>
              {uploaded.map((u, i) => (
                <Photo key={i} label={u.name} style={{ aspectRatio: '1' }} />
              ))}
            </div>
          )}
          <input
            ref={fileRef}
            type="file"
            accept={type === 'video' ? 'video/*' : 'image/*'}
            multiple
            hidden
            onChange={(e) => void onFiles(e.target.files)}
          />
          <div className="drop" onClick={() => fileRef.current?.click()}>
            <Icon name={type === 'video' ? 'video' : 'image'} size={24} style={{ marginBottom: 6 }} />
            <div style={{ fontSize: 13 }}>
              {uploading ? `上传中… ${progress}%` : `点击选择${type === 'video' ? '视频' : '照片'} · 自动按 EXIF 拍摄时间排序`}
            </div>
          </div>
          {(uploadErr || (error && (uploading || uploaded.length > 0))) && (
            <div className="faint" style={{ fontSize: 12, marginTop: 6, color: '#a33' }}>
              {uploadErr || error}
            </div>
          )}
        </div>
      )}

      {isEdit && editing && editing.media.length > 0 && (
        <div className="faint" style={{ fontSize: 12.5, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 6 }}>
          <Icon name="image" size={14} /> 含 {editing.media.length} 个媒体附件 · 编辑正文不影响已有照片/视频
        </div>
      )}

      <div className="field">
        <label>谁可以看</label>
        <Segmented
          block
          value={visibility}
          onChange={(v) => setVisibility(v as DiaryVisibility)}
          options={[
            {
              value: 'all',
              label: (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Icon name="users" size={15} /> 所有成员
                </span>
              ),
            },
            {
              value: 'private',
              label: (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Icon name="lock" size={15} /> 仅自己
                </span>
              ),
            },
            {
              value: 'specific',
              label: (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Icon name="users" size={15} /> 仅指定成员
                </span>
              ),
            },
          ]}
        />
        {visibility === 'specific' && (
          <div style={{ marginTop: 10 }}>
            <Select<string>
              mode="multiple"
              style={{ width: '100%' }}
              value={visibleTo}
              onChange={setVisibleTo}
              placeholder="选择可以看到这条日记的成员…"
              loading={membersLoading}
              options={memberOptions}
              optionFilterProp="label"
              notFoundContent={membersLoading ? '加载中…' : '暂无其他成员'}
            />
            {visibleTo.length === 0 ? (
              <div className="faint" style={{ fontSize: 12, marginTop: 6, color: '#a33' }}>
                请至少选择一名可见成员
              </div>
            ) : (
              <div className="faint" style={{ fontSize: 12, marginTop: 6 }}>
                你自己始终可见，管理员可查看全部
              </div>
            )}
          </div>
        )}
      </div>

      <div className="field" style={{ marginBottom: 4 }}>
        <label>标签</label>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {tags.map((t) => (
            <TagPill key={t.id} tag={t} active={sel.includes(t.id)} onClick={() => toggleTag(t.id)} />
          ))}
          {tags.length === 0 && <span className="faint" style={{ fontSize: 13 }}>还没有标签{canCreateTag ? '，在下方新建一个' : ''}</span>}
        </div>
        {canCreateTag && (
          <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
            <Input
              style={{ flex: 1 }}
              value={newTag}
              onChange={(e) => setNewTag(e.target.value)}
              onPressEnter={(e) => {
                e.preventDefault()
                addTag()
              }}
              placeholder="新建标签…"
              maxLength={20}
            />
            <Button
              onClick={addTag}
              disabled={!newTag.trim()}
              loading={createTag.isPending}
              icon={<Icon name="plus" size={15} />}
            >
              添加
            </Button>
          </div>
        )}
      </div>
    </Modal>
  )
}

type ModalKind = 'letters' | 'report' | 'export' | null

/* ---------- 时光轴页 ---------- */
export function TimelinePage() {
  const { user } = useAuth()
  const role = user?.role
  const { baby, loading: babyLoading } = useCurrentBaby()
  const { data: diaries, isLoading, isError } = useDiaries(baby?.id)
  const { data: tags } = useTags(baby?.id)
  const deleteDiary = useDeleteDiary(baby?.id)
  const showToast = useToast()
  const { signal } = useCompose()

  // 离线草稿：启动 + 联网时自动补交，成功给可见反馈
  const onDraftsReplayed = useCallback((n: number) => showToast(`已自动补传 ${n} 条离线草稿`), [showToast])
  useOfflineDrafts(onDraftsReplayed)

  const [filterTag, setFilterTag] = useState<string | null>(null)
  const [selDay, setSelDay] = useState<string | null>(null)
  const [composing, setComposing] = useState(false)
  const [editingDiary, setEditingDiary] = useState<Diary | null>(null)
  const [searching, setSearching] = useState(false)
  const [modal, setModal] = useState<ModalKind>(null)

  const tagList = useMemo(() => tags ?? [], [tags])
  const tagMap = useMemo(() => Object.fromEntries(tagList.map((t) => [t.id, t])), [tagList])
  const canWrite = role !== 'visitor'
  // 镜像后端 can_modify：admin 可改任意；guest 仅改自己创建的；visitor 不可改。
  // 编辑与删除同权限（后端 PUT/DELETE 都走 can_modify）。
  const canEditEntry = (d: Diary) =>
    hasRole(user, 'guest') && (hasRole(user, 'admin') || (!!user && d.createdBy === user.id))

  const removeDiary = (d: Diary) => {
    if (deleteDiary.isPending) return // 防连点
    if (!window.confirm('确定删除这条日记？删除后不可恢复。')) return
    deleteDiary.mutate(d.id, {
      onSuccess: () => showToast('已删除这条记录'),
      onError: (e) => showToast(e instanceof Error ? e.message : '删除失败'),
    })
  }

  useEffect(() => {
    // 订阅全局「写日记」信号（FAB / 快捷键 / 顶栏）→ 打开写日记弹窗
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (signal) setComposing(true)
  }, [signal])

  const all = useMemo(() => diaries ?? [], [diaries])
  const filtered = useMemo(
    () =>
      all.filter((d) => {
        if (filterTag && !d.tagIds.includes(filterTag)) return false
        if (selDay) {
          const dt = new Date(d.recordedAt)
          if (selDay !== `${dt.getFullYear()}-${dt.getMonth()}-${dt.getDate()}`) return false
        }
        return true
      }),
    [all, filterTag, selDay],
  )
  const groups = useMemo(() => groupByMonth(filtered), [filtered])

  return (
    <>
      <HeroHeader />
      <div className="with-aside">
        <div>
          <div
            className="page-head"
            style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}
          >
            <div>
              <div className="h-eyebrow">时光轴</div>
              <h1>一一的每一天</h1>
              <p>
                按时间记录进一的图文、视频与语音日记。
                {canWrite ? '随手记一条，门槛越低越记得久。' : '你以访客身份浏览，仅可阅读。'}
              </p>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Button onClick={() => setSearching(true)} aria-label="搜索日记" icon={<Icon name="search" size={16} />}>
                搜索
              </Button>
              {canWrite && (
                <Button type="primary" onClick={() => setComposing(true)} icon={<Icon name="feather" size={16} />}>
                  写日记
                </Button>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
            <button type="button" className={'chip' + (!filterTag ? ' on' : '')} aria-pressed={!filterTag} onClick={() => setFilterTag(null)}>
              全部
            </button>
            {tagList.map((t) => (
              <TagPill key={t.id} tag={t} active={filterTag === t.id} onClick={() => setFilterTag(filterTag === t.id ? null : t.id)} />
            ))}
          </div>

          <div className="feature-row">
            <button className="feature-btn" onClick={() => setModal('letters')}>
              <span className="fb-ic">
                <Icon name="mail" size={17} />
              </span>{' '}
              写给未来的信
            </button>
            {/* AI 月报暂未开放：入口保留但禁用，启用时恢复 onClick={() => setModal('report')} */}
            <button
              className="feature-btn"
              disabled
              title="AI 月报功能暂未开放，敬请期待"
              style={{ opacity: 0.45, cursor: 'not-allowed' }}
            >
              <span className="fb-ic">
                <Icon name="sparkle" size={17} />
              </span>{' '}
              AI 月报
              <span className="faint" style={{ fontSize: 11, marginLeft: 4 }}>
                （暂未开放）
              </span>
            </button>
            {role === 'admin' && (
              <button className="feature-btn" onClick={() => setModal('export')}>
                <span className="fb-ic">
                  <Icon name="book" size={17} />
                </span>{' '}
                导出 / 印成书
              </button>
            )}
          </div>

          {selDay && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '10px 0', fontSize: 13 }} className="muted">
              <Icon name="calendar" size={15} /> 已筛选某一天
              <Button size="small" type="text" onClick={() => setSelDay(null)}>
                清除 ✕
              </Button>
            </div>
          )}

          <div style={{ marginTop: 8 }}>
            {babyLoading || isLoading ? (
              <Loading />
            ) : isError ? (
              <Empty label="加载失败">连接后端失败，请确认 API 已启动</Empty>
            ) : groups.length && baby ? (
              groups.map((g) => (
                <div key={g.key}>
                  <div className="month-sep">
                    <span className="m">{g.label}</span>
                    <span className="c">{g.items.length} 条</span>
                    <span className="ln" />
                  </div>
                  <div className="tl-flow">
                    {g.items.map((d) => (
                      <EntryCard
                        key={d.id}
                        d={d}
                        tagMap={tagMap}
                        babyId={baby.id}
                        canInteract={hasRole(user, 'guest')}
                        currentUserId={user?.id}
                        canModerate={hasRole(user, 'admin')}
                        editable={canEditEntry(d)}
                        onEdit={() => setEditingDiary(d)}
                        onDelete={() => removeDiary(d)}
                        deleting={deleteDiary.isPending}
                      />
                    ))}
                  </div>
                </div>
              ))
            ) : (
              <Empty label="暂无记录">这个筛选下还没有记录</Empty>
            )}
          </div>
        </div>

        <aside className="aside">
          <MiniCal diaries={all} selDay={selDay} onSel={setSelDay} />
          <div className="card card-pad">
            <div className="h-eyebrow" style={{ marginBottom: 10 }}>
              快捷键
            </div>
            <div className="muted" style={{ fontSize: 13, display: 'flex', flexDirection: 'column', gap: 7 }}>
              <span>
                <kbd className="num" style={{ background: 'var(--surface-2)', padding: '2px 8px', borderRadius: 6 }}>
                  C
                </kbd>{' '}
                写日记
              </span>
              <span>
                <kbd className="num" style={{ background: 'var(--surface-2)', padding: '2px 8px', borderRadius: 6 }}>
                  P
                </kbd>{' '}
                上传照片
              </span>
            </div>
          </div>
        </aside>
      </div>

      {composing && baby && (
        <ComposeModal
          babyId={baby.id}
          tags={tagList}
          onClose={() => setComposing(false)}
          onDone={(msg) => {
            setComposing(false)
            showToast(msg)
          }}
        />
      )}

      {editingDiary && baby && (
        <ComposeModal
          babyId={baby.id}
          tags={tagList}
          editing={editingDiary}
          onClose={() => setEditingDiary(null)}
          onDone={(msg) => {
            setEditingDiary(null)
            showToast(msg)
          }}
        />
      )}

      {searching && baby && <SearchModal babyId={baby.id} onClose={() => setSearching(false)} />}

      {modal === 'letters' && <LettersModal onClose={() => setModal(null)} />}
      {/* AI 月报暂未开放；启用时恢复：modal === 'report' && <ReportModal onClose={() => setModal(null)} /> */}
      {modal === 'export' && <ExportModal onClose={() => setModal(null)} />}
    </>
  )
}
