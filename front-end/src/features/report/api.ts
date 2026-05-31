/* AI 月报/年报 API。GET /api/reports?type=&period=&babyId=（命中缓存或触发生成）。 */
import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import type { Report, ReportType } from '@/lib/types'

export function useReport(babyId: string | undefined, type: ReportType, period: string) {
  return useQuery({
    queryKey: ['report', babyId, type, period],
    queryFn: () => api.get<Report>(`/reports?babyId=${babyId}&type=${type}&period=${period}`),
    enabled: !!babyId,
    // 生成中（status=pending）时轮询
    refetchInterval: (q) => (q.state.data?.status === 'pending' ? 2000 : false),
  })
}
