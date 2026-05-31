/* 日记 API。GET/POST/PUT/DELETE /api/diaries（统一信封、软删除、加锁过滤在后端）。 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import type { Diary, DiaryType, TiptapDoc } from '@/lib/types'

export interface DiaryDraft {
  babyId: string
  type: DiaryType
  content: TiptapDoc | null
  contentText: string
  recordedAt: string
  unlockAt: string | null
  tagIds: string[]
  mediaKeys: string[]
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
