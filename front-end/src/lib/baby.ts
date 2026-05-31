/* 当前宝宝。本系统以单宝宝为主（进一）；取 /api/babies 第一条。 */
import { useQuery } from '@tanstack/react-query'
import { api } from './api'
import type { Baby } from './types'

export function useBabies() {
  return useQuery({
    queryKey: ['babies'],
    queryFn: () => api.get<Baby[]>('/babies'),
  })
}

export function useCurrentBaby(): { baby: Baby | null; loading: boolean; error: unknown } {
  const { data, isLoading, error } = useBabies()
  return { baby: data?.[0] ?? null, loading: isLoading, error }
}
