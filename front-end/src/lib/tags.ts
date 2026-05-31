/* 标签 API。GET /api/tags?babyId= 。 */
import { useQuery } from '@tanstack/react-query'
import { api } from './api'
import type { Tag } from './types'

export function useTags(babyId: string | undefined) {
  return useQuery({
    queryKey: ['tags', babyId],
    queryFn: () => api.get<Tag[]>(`/tags?babyId=${babyId}`),
    enabled: !!babyId,
  })
}
