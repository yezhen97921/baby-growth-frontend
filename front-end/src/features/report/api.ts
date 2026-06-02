/* AI 月报/年报 API。GET /api/reports?type=&period=&babyId=（命中缓存或触发生成）。 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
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

interface RegenerateResult {
  id: string
  regenerate: true
}

/* 重新生成月报：软删除缓存，下次 GET 由后端重新生成（require editor）。 */
export function useRegenerateReport() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (reportId: string) => api.post<RegenerateResult>(`/reports/${reportId}/regenerate`),
    onSuccess: () => {
      // 失效所有 report 查询，让随后的 refetch 命中已被软删的缓存从而触发重新生成
      void qc.invalidateQueries({ queryKey: ['report'] })
    },
  })
}
