/* 学习计划 API。GET /api/plans、POST /api/plans/:id/tasks/:taskId/complete。 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import type { Plan } from '@/lib/types'

export function usePlans(babyId: string | undefined) {
  return useQuery({
    queryKey: ['plans', babyId],
    queryFn: () => api.get<Plan[]>(`/plans?babyId=${babyId}`),
    enabled: !!babyId,
  })
}

export function useToggleTask(babyId: string | undefined) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ planId, taskId, done }: { planId: string; taskId: string; done: boolean }) =>
      api.post<Plan>(`/plans/${planId}/tasks/${taskId}/complete`, { done }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['plans', babyId] })
    },
  })
}
