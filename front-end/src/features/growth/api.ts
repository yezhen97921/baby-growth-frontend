/* 成长数据 + 疫苗 API。GET/POST /api/growth、DELETE /api/growth/{id}；
   GET/POST /api/vaccines、PUT /api/vaccines/{id}。WHO 参考曲线为前端静态资源。 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import type { GrowthMetric, GrowthRecord, Vaccine } from '@/lib/types'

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

/** 录入测量入参。不含 role/status。 */
export interface GrowthDraft {
  babyId: string
  type: GrowthMetric
  value: number
  measureDate: string
}

export function useCreateGrowth(babyId: string | undefined) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (draft: GrowthDraft) => api.post<GrowthRecord>('/growth', draft),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['growth', babyId] })
    },
  })
}

export function useDeleteGrowth(babyId: string | undefined) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (recordId: string) => api.del<{ id: string }>(`/growth/${recordId}`),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['growth', babyId] })
    },
  })
}

/** 新增疫苗提醒入参。 */
export interface VaccineDraft {
  babyId: string
  name: string
  dueDate: string
}

export function useCreateVaccine(babyId: string | undefined) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (draft: VaccineDraft) => api.post<Vaccine>('/vaccines', draft),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['vaccines', babyId] })
    },
  })
}

/** 疫苗变更入参（局部）：名称 / 日期 / 是否已接种。 */
export interface VaccinePatch {
  name?: string
  dueDate?: string
  isDone?: boolean
}

export function useUpdateVaccine(babyId: string | undefined) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: VaccinePatch }) =>
      api.put<Vaccine>(`/vaccines/${id}`, patch),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['vaccines', babyId] })
    },
  })
}
