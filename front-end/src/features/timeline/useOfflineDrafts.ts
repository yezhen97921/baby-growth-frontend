/* 离线草稿重放接线（timeline 特性内）。
   应用（时光轴）挂载时与 window 'online' 时，把 offlineQueue 里的纯文本草稿补交后端；
   后端 POST /api/diaries 以 (baby+作者+clientId) 幂等，重复重放不会重复入库。成功即出队并刷新列表。 */
import { useCallback, useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { getQueuedDiaries, replayQueuedDiaries, type OfflineDiaryDraft } from '@/lib/offlineQueue'

/** 用队列条目还原为创建日记请求体（补上离线不适用的 type/mediaKeys）。 */
function postQueuedDiary(entry: OfflineDiaryDraft): Promise<unknown> {
  return api.post('/diaries', {
    clientId: entry.clientId,
    babyId: entry.babyId,
    type: 'text',
    content: entry.content,
    contentText: entry.contentText,
    recordedAt: entry.recordedAt,
    unlockAt: entry.unlockAt,
    tagIds: entry.tagIds,
    mediaKeys: [],
    visibility: entry.visibility,
    visibleTo: entry.visibleTo,
  })
}

/** 启动 + 'online' 时重放离线草稿；成功后刷新日记列表并回调补交条数（用于 Toast 反馈）。 */
export function useOfflineDrafts(onReplayed?: (count: number) => void): void {
  const qc = useQueryClient()

  const replay = useCallback(async () => {
    if (getQueuedDiaries().length === 0) return
    const res = await replayQueuedDiaries(postQueuedDiary)
    if (res.succeeded > 0) {
      void qc.invalidateQueries({ queryKey: ['diaries'] })
      onReplayed?.(res.succeeded)
    }
  }, [qc, onReplayed])

  useEffect(() => {
    void replay()
    const onOnline = () => void replay()
    window.addEventListener('online', onOnline)
    return () => window.removeEventListener('online', onOnline)
  }, [replay])
}
