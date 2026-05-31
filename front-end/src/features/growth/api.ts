/* 成长数据 + 疫苗 API。GET /api/growth、/api/vaccines。WHO 参考曲线为前端静态资源。 */
import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import type { GrowthRecord, Vaccine } from '@/lib/types'

export function useGrowth(babyId: string | undefined) {
  return useQuery({
    queryKey: ['growth', babyId],
    queryFn: () => api.get<GrowthRecord[]>(`/growth?babyId=${babyId}`),
    enabled: !!babyId,
  })
}

export function useVaccines(babyId: string | undefined) {
  return useQuery({
    queryKey: ['vaccines', babyId],
    queryFn: () => api.get<Vaccine[]>(`/vaccines?babyId=${babyId}`),
    enabled: !!babyId,
  })
}
