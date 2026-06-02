/* 标签 API。GET /api/tags?babyId= ；POST /api/tags（建标签需 editor 及以上，后端二次校验）。 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from './api'
import type { Tag } from './types'

export function useTags(babyId: string | undefined) {
  return useQuery({
    queryKey: ['tags', babyId],
    queryFn: () => api.get<Tag[]>(`/tags?babyId=${babyId}`),
    enabled: !!babyId,
  })
}

/** 新建标签：同宝宝下名称唯一（后端校验，重名返回 422）。 */
export function useCreateTag(babyId: string | undefined) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (name: string) => api.post<Tag>('/tags', { babyId, name }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['tags', babyId] })
    },
  })
}
