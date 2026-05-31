/* 用户管理 API（仅 admin）。GET /api/users、PATCH /api/users/:id/approve、PATCH /api/users/:id。 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import type { Role, User } from '@/lib/types'

const USERS_KEY = ['users']

export function useUsers(enabled = true) {
  return useQuery({
    queryKey: USERS_KEY,
    queryFn: () => api.get<User[]>('/users'),
    enabled,
  })
}

/** 侧栏待审批数量徽标。 */
export function usePendingCount(enabled: boolean) {
  return useQuery({
    queryKey: ['users', 'pending-count'],
    queryFn: async () => {
      const list = await api.get<User[]>('/users?status=pending')
      return list.length
    },
    enabled,
  })
}

function useInvalidateUsers() {
  const qc = useQueryClient()
  return () => {
    void qc.invalidateQueries({ queryKey: ['users'] })
  }
}

export function useApproveUser() {
  const invalidate = useInvalidateUsers()
  return useMutation({
    mutationFn: ({ id, role }: { id: string; role: Role }) =>
      api.patch<User>(`/users/${id}/approve`, { role }),
    onSuccess: invalidate,
  })
}

export function useSetUserRole() {
  const invalidate = useInvalidateUsers()
  return useMutation({
    mutationFn: ({ id, role, status }: { id: string; role?: Role; status?: User['status'] }) =>
      api.patch<User>(`/users/${id}`, { role, status }),
    onSuccess: invalidate,
  })
}

export function useDisableUser() {
  const invalidate = useInvalidateUsers()
  return useMutation({
    mutationFn: (id: string) => api.patch<User>(`/users/${id}`, { status: 'disabled' }),
    onSuccess: invalidate,
  })
}

export function useRejectUser() {
  const invalidate = useInvalidateUsers()
  return useMutation({
    mutationFn: (id: string) => api.patch<User>(`/users/${id}`, { status: 'disabled' }),
    onSuccess: invalidate,
  })
}
