/* 用户管理 API（仅 admin）。GET /api/users、PATCH /api/users/:id/approve、PATCH /api/users/:id。
   另含 useMembers：非 admin 也可读的最小成员名录（GET /api/members），供「仅某某可见」选择。 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import type { Member, Role, User } from '@/lib/types'

const USERS_KEY = ['users']

/** 家庭成员名录（最小披露，任何 active 用户可读）。用于日记可见范围选择器。 */
export function useMembers(enabled = true) {
  return useQuery({
    queryKey: ['members'],
    queryFn: () => api.get<Member[]>('/members'),
    enabled,
    staleTime: 5 * 60 * 1000, // 成员变动不频繁，缓存 5 分钟
  })
}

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
