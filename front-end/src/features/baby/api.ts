/* 宝宝档案 API。读取见 lib/baby（GET /api/babies）；建/改在此封装。
   POST /api/babies、PUT /api/babies/{id} 后端需 editor 及以上（前端门禁仅作 UX，后端二次校验）。
   入参严格对齐后端 BabyCreate/BabyUpdate（camelCase）：name / nickname / birthday / avatarUrl。
   ⚠️ 不含 role/status 等权限字段——权限只走 admin 审批接口。 */
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import type { Baby } from '@/lib/types'

/** 创建入参：name 与 birthday 必填，其余可选。birthday 为 `YYYY-MM-DD`（后端按 date 解析）。 */
export interface BabyDraft {
  name: string
  nickname?: string | null
  birthday: string
  avatarUrl?: string | null
}

/** 编辑入参：全部可选（后端 exclude_unset，仅更新提供的字段）。 */
export type BabyPatch = Partial<BabyDraft>

export function useCreateBaby() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (draft: BabyDraft) => api.post<Baby>('/babies', draft),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['babies'] })
    },
  })
}

export function useUpdateBaby() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: BabyPatch }) => api.put<Baby>(`/babies/${id}`, patch),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['babies'] })
    },
  })
}
