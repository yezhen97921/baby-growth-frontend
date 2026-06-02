/* 里程碑 API。GET/POST /api/milestones。 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import type { Milestone } from '@/lib/types'

export const MS_PRESETS = ['第一次跑', '会跳', '认识颜色', '自己穿鞋', '第一次画画', '会数到十'] as const

export function useMilestones(babyId: string | undefined) {
  return useQuery({
    queryKey: ['milestones', babyId],
    queryFn: () => api.get<Milestone[]>(`/milestones?babyId=${babyId}`),
    enabled: !!babyId,
  })
}

export interface MilestoneDraft {
  babyId: string
  title: string
  happenedAt: string
  isCustom?: boolean
}

export function useCreateMilestone(babyId: string | undefined) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (draft: MilestoneDraft) => api.post<Milestone>('/milestones', draft),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['milestones', babyId] })
    },
  })
}

/** 里程碑可编辑字段（部分更新）。注意：绝不携带 babyId 以外的归属字段。 */
export interface MilestonePatch {
  title?: string
  happenedAt?: string
}

export function useUpdateMilestone(babyId: string | undefined) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: MilestonePatch }) =>
      api.put<Milestone>(`/milestones/${id}`, patch),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['milestones', babyId] })
    },
  })
}

export function useDeleteMilestone(babyId: string | undefined) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.del<{ id: string }>(`/milestones/${id}`),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['milestones', babyId] })
    },
  })
}
