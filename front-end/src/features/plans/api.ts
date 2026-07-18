/* 学习计划 API。GET /api/plans、POST /api/plans、PUT /api/plans/:id、
   POST /api/plans/:id/tasks、POST /api/plans/:id/tasks/:taskId/complete。 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import type { Plan, PlanTask, PlanStatus } from '@/lib/types'

export function usePlans(babyId: string | undefined) {
  return useQuery({
    queryKey: ['plans', babyId],
    queryFn: () => api.get<Plan[]>(`/plans?babyId=${babyId}`),
    enabled: !!babyId,
  })
}

/* 创建计划入参（不含 role/status 以外的越权字段；status 可选，由 UI 提供）。 */
export interface PlanCreateDraft {
  babyId: string
  title: string
  startAgeMonths?: number | null
  endAgeMonths?: number | null
  status?: PlanStatus
}

/* 编辑计划补丁：全部可选。 */
export interface PlanUpdatePatch {
  title?: string
  startAgeMonths?: number | null
  endAgeMonths?: number | null
  status?: PlanStatus
  reviewNote?: string | null
}

export function useCreatePlan(babyId: string | undefined) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (draft: PlanCreateDraft) => api.post<Plan>('/plans', draft),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['plans', babyId] })
    },
  })
}

export function useUpdatePlan(babyId: string | undefined) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: PlanUpdatePatch }) =>
      api.put<Plan>(`/plans/${id}`, patch),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['plans', babyId] })
    },
  })
}

export function useAddTask(babyId: string | undefined) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ planId, title }: { planId: string; title: string }) =>
      api.post<PlanTask>(`/plans/${planId}/tasks`, { title }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['plans', babyId] })
    },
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

export function useDeletePlan(babyId: string | undefined) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.del<{ id: string }>(`/plans/${id}`),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['plans', babyId] })
    },
  })
}

export function useDeleteTask(babyId: string | undefined) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ planId, taskId }: { planId: string; taskId: string }) =>
      api.del<Plan>(`/plans/${planId}/tasks/${taskId}`),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['plans', babyId] })
    },
  })
}
