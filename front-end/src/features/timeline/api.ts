/* 日记 API。GET/POST/PUT/DELETE /api/diaries（统一信封、软删除、加锁过滤在后端）。 */
import { useEffect } from 'react'
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import type { Diary, DiaryComment, DiaryType, DiaryVisibility, TiptapDoc } from '@/lib/types'

const DIARIES_PAGE_SIZE = 100 // 后端单页上限

export interface DiaryDraft {
  babyId: string
  type: DiaryType
  content: TiptapDoc | null
  contentText: string
  recordedAt: string
  unlockAt: string | null
  tagIds: string[]
  mediaKeys: string[]
  visibility: DiaryVisibility
  /** 仅 visibility==='specific' 时有意义；后端对非 specific 一律忽略并清空。 */
  visibleTo: string[]
  /** 幂等键：离线草稿重放与在线补交共用，后端据 (baby+作者+clientId) 去重。 */
  clientId?: string
}

/** 分页缓存里是否存在正在转码（pending）的媒体——用于开启短轮询，转码完成后自动刷新 URL。 */
export function hasPendingMedia(pages: { data: Diary[] }[] | undefined): boolean {
  if (!pages) return false
  return pages.some((p) => p.data.some((d) => d.media?.some((m) => m.transcodeStatus === 'pending')))
}

/** 全量加载日记：后端分页（默认 20/页、上限 100），此处用 infinite query 自动翻完所有页，
 *  对外暴露扁平化的完整 Diary[]——修复此前只取首页 20 条、其余被静默截断的问题
 *  （日历打点 / 月份分组 / 标签·日期筛选都依赖完整数据）。
 *  说明：超大数据量的长期方案是虚拟列表 + 服务端日历聚合；此为家庭规模下的务实修复。 */
export function useDiaries(babyId: string | undefined) {
  const query = useInfiniteQuery({
    queryKey: ['diaries', babyId],
    queryFn: ({ pageParam }) =>
      api.getWithMeta<Diary[]>(`/diaries?babyId=${babyId}&page=${pageParam}&limit=${DIARIES_PAGE_SIZE}`),
    enabled: !!babyId,
    initialPageParam: 1,
    getNextPageParam: (lastPage, allPages) => {
      const loaded = allPages.reduce((n, p) => n + p.data.length, 0)
      const total = lastPage.meta?.total ?? loaded
      return loaded < total ? allPages.length + 1 : undefined
    },
    select: (data) => data.pages.flatMap((p) => p.data),
    // 有媒体在转码（pending）时每 5s 刷新，直到全部 done/failed；否则不轮询。
    refetchInterval: (q) => (hasPendingMedia(q.state.data?.pages) ? 5000 : false),
  })
  // 自动翻完剩余分页，使 data 始终为完整列表。
  const { hasNextPage, isFetchingNextPage, fetchNextPage } = query
  useEffect(() => {
    if (hasNextPage && !isFetchingNextPage) void fetchNextPage()
  }, [hasNextPage, isFetchingNextPage, fetchNextPage])
  return query
}

function useInvalidateDiaries(babyId: string | undefined) {
  const qc = useQueryClient()
  return () => {
    void qc.invalidateQueries({ queryKey: ['diaries', babyId] })
  }
}

export function useCreateDiary(babyId: string | undefined) {
  const invalidate = useInvalidateDiaries(babyId)
  return useMutation({
    mutationFn: (draft: DiaryDraft) => api.post<{ id: string; createdAt: string }>('/diaries', draft),
    onSuccess: invalidate,
  })
}

export function useDeleteDiary(babyId: string | undefined) {
  const invalidate = useInvalidateDiaries(babyId)
  return useMutation({
    mutationFn: (id: string) => api.del(`/diaries/${id}`),
    onSuccess: invalidate,
  })
}

/** 编辑入参：全部可选，后端按 model_fields_set 仅更新提供的字段。
   未传 mediaKeys 则保留原媒体（后端不会因省略而解绑）；本前端编辑暂不增删媒体。 */
export interface DiaryPatch {
  type?: DiaryType
  content?: TiptapDoc | null
  contentText?: string
  recordedAt?: string
  unlockAt?: string | null
  tagIds?: string[]
  mediaKeys?: string[]
  visibility?: DiaryVisibility
  /** 与 visibility 配套；后端按 specific/非 specific 归一并重建白名单。 */
  visibleTo?: string[]
}

export function useUpdateDiary(babyId: string | undefined) {
  const invalidate = useInvalidateDiaries(babyId)
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: DiaryPatch }) => api.put<Diary>(`/diaries/${id}`, patch),
    onSuccess: invalidate,
  })
}

/* —— 互动：心疼（点赞）+ 留言（评论）—— */

/** 后端 ReactionOut：toggle 后的权威心疼状态。 */
interface ReactionResult {
  reactionCount: number
  reactedByMe: boolean
}

/** useDiaries 缓存的原始形态（infinite query：分页包 → 扁平在 select 里做）。 */
type DiaryPages = { pages: { data: Diary[] }[]; pageParams: unknown[] }

/** 在分页缓存里就地替换某条日记（不可变更新）。 */
function patchDiaryInPages(
  old: DiaryPages | undefined,
  id: string,
  fn: (d: Diary) => Diary,
): DiaryPages | undefined {
  if (!old) return old
  return {
    ...old,
    pages: old.pages.map((p) => ({ ...p, data: p.data.map((d) => (d.id === id ? fn(d) : d)) })),
  }
}

/** 心疼切换：乐观更新（立即翻转本人态 + 增减计数），失败回滚，成功用服务端权威值对齐。 */
export function useToggleReaction(babyId: string | undefined) {
  const qc = useQueryClient()
  const key = ['diaries', babyId]
  return useMutation({
    mutationFn: ({ id, reacted }: { id: string; reacted: boolean }) =>
      reacted
        ? api.del<ReactionResult>(`/diaries/${id}/reaction`)
        : api.post<ReactionResult>(`/diaries/${id}/reaction`),
    onMutate: async ({ id, reacted }) => {
      await qc.cancelQueries({ queryKey: key })
      const prev = qc.getQueryData<DiaryPages>(key)
      qc.setQueryData<DiaryPages>(key, (old) =>
        patchDiaryInPages(old, id, (d) => ({
          ...d,
          reactedByMe: !reacted,
          reactionCount: Math.max(0, d.reactionCount + (reacted ? -1 : 1)),
        })),
      )
      return { prev }
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) qc.setQueryData(key, ctx.prev)
    },
    onSuccess: (res, { id }) => {
      // 服务端权威值对齐，避免并发下计数漂移。
      qc.setQueryData<DiaryPages>(key, (old) =>
        patchDiaryInPages(old, id, (d) => ({
          ...d,
          reactedByMe: res.reactedByMe,
          reactionCount: res.reactionCount,
        })),
      )
    },
  })
}

/** 留言列表：仅在面板展开时拉取（enabled 控制）。 */
export function useComments(diaryId: string, enabled: boolean) {
  return useQuery({
    queryKey: ['comments', diaryId],
    queryFn: () => api.get<DiaryComment[]>(`/diaries/${diaryId}/comments`),
    enabled,
  })
}

function useInvalidateComments(babyId: string | undefined, diaryId: string) {
  const qc = useQueryClient()
  return () => {
    void qc.invalidateQueries({ queryKey: ['comments', diaryId] })
    void qc.invalidateQueries({ queryKey: ['diaries', babyId] }) // 同步 commentCount
  }
}

export function useAddComment(babyId: string | undefined, diaryId: string) {
  const invalidate = useInvalidateComments(babyId, diaryId)
  return useMutation({
    mutationFn: (body: string) => api.post<DiaryComment>(`/diaries/${diaryId}/comments`, { body }),
    onSuccess: invalidate,
  })
}

export function useDeleteComment(babyId: string | undefined, diaryId: string) {
  const invalidate = useInvalidateComments(babyId, diaryId)
  return useMutation({
    mutationFn: (commentId: string) => api.del(`/diaries/${diaryId}/comments/${commentId}`),
    onSuccess: invalidate,
  })
}
