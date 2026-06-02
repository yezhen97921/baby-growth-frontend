/* 全文检索 API。GET /api/search?q=&babyId=&limit=
   Postgres FTS over content_text；加锁内容（未来信）不可见。返回精简命中。 */
import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import type { DiaryType } from '@/lib/types'

export interface SearchHit {
  id: string
  babyId: string
  type: DiaryType
  contentText: string | null
  recordedAt: string
}

export function useSearch(babyId: string | undefined, q: string) {
  const query = q.trim()
  return useQuery({
    queryKey: ['search', babyId, query],
    queryFn: () =>
      api.get<SearchHit[]>(`/search?q=${encodeURIComponent(query)}${babyId ? `&babyId=${babyId}` : ''}`),
    enabled: query.length > 0,
  })
}
