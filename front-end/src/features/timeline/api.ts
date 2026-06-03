/* 日记 API。GET/POST/PUT/DELETE /api/diaries（统一信封、软删除、加锁过滤在后端）。 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import type { Diary, DiaryType, DiaryVisibility, TiptapDoc } from '@/lib/types'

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
}

export function useDiaries(babyId: string | undefined) {
  return useQuery({
    queryKey: ['diaries', babyId],
    queryFn: () => api.get<Diary[]>(`/diaries?babyId=${babyId}`),
    enabled: !!babyId,
  })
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
