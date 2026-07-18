/* 邀请链接 API（对接后端 /api/invites）。
   公开：GET /invites/:token 预览、POST /invites/:token/accept 接受（创建已激活账号）。
   管理端（admin）：POST /invites 生成、GET /invites 列表、DELETE /invites/:id 撤销。
   ⚠️ 守卫仅作 UX：角色/有效期与是否可接受一律由后端裁决，前端只镜像。 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, ApiError } from '@/lib/api'

export type InviteRole = 'admin' | 'guest' | 'visitor'

/** 角色中文名（邀请场景专用文案，见任务约定）。 */
export const INVITE_ROLE_LABEL: Record<InviteRole, string> = {
  admin: '管理员',
  guest: '访客·可编辑',
  visitor: '访客·只读',
}

export function inviteRoleLabel(role: InviteRole): string {
  return INVITE_ROLE_LABEL[role] ?? role
}

/** 生成邀请时可选的角色（用于管理端下拉）。 */
export const INVITE_ROLE_KEYS: InviteRole[] = ['guest', 'visitor', 'admin']

export interface InvitePreview {
  role: InviteRole
  valid: boolean
  expiresAt: string | null
}

export interface Invite {
  id: string
  role: InviteRole
  token: string
  note: string | null
  expiresAt: string | null
  usedAt: string | null
  usedByEmail: string | null
  createdAt: string
}

export interface CreatedInvite {
  id: string
  token: string
  role: InviteRole
  acceptUrl: string | null  // 后端未配 FRONTEND_BASE_URL 时为 null，前端用当前 origin 兜底
  expiresAt: string | null
  note: string | null
  createdAt: string
}

/** 兑换入参：手机号或邮箱二选一（至少填一个），与自助注册对齐。 */
export interface AcceptInviteInput {
  email?: string
  phone?: string
  password: string
  name: string
}

export interface CreateInviteInput {
  role: InviteRole
  expiresInDays?: number | null  // null=永久有效（后端 expires_at 置空）
  note?: string
}

/** 公开预览（无需登录）。token 失效/过期/已用 → 后端 404（ApiError code=NOT_FOUND）。 */
export function fetchInvitePreview(token: string): Promise<InvitePreview> {
  return api.get<InvitePreview>(`/invites/${encodeURIComponent(token)}`)
}

/** 公开接受邀请：创建已激活用户（无需管理员审批）。 */
export function acceptInvite(
  token: string,
  input: AcceptInviteInput,
): Promise<{ email: string | null; phone: string | null }> {
  return api.post<{ email: string | null; phone: string | null }>(
    `/invites/${encodeURIComponent(token)}/accept`,
    input,
  )
}

/** 预览失败是否属于「链接无效/过期/已用」（404）。 */
export function isInvitePreviewInvalid(err: unknown): boolean {
  return err instanceof ApiError && (err.code === 'NOT_FOUND' || err.status === 404)
}

/** 把「接受邀请」的后端错误映射为友好中文文案。 */
export function acceptInviteErrorMessage(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.code === 'NOT_FOUND' || err.status === 404) return '邀请链接无效或已过期'
    // 409：邮箱或手机号已注册——透传后端具体文案（区分邮箱/手机号）。
    if (err.code === 'CONFLICT' || err.status === 409) return err.message || '该账号已注册，请直接登录'
    if (err.status === 422) return err.message || '请检查填写的信息后重试'
    if (err.code === 'NETWORK' || err.status === 0) return '网络异常，请检查连接后重试'
    return err.message || '接受邀请失败，请重试'
  }
  return '接受邀请失败，请重试'
}

const INVITES_KEY = ['invites']

export function useInvites(enabled = true) {
  return useQuery({
    queryKey: INVITES_KEY,
    queryFn: () => api.get<Invite[]>('/invites'),
    enabled,
  })
}

export function useCreateInvite() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: CreateInviteInput) => api.post<CreatedInvite>('/invites', input),
    onSuccess: () => void qc.invalidateQueries({ queryKey: INVITES_KEY }),
  })
}

export function useRevokeInvite() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.del(`/invites/${id}`),
    onSuccess: () => void qc.invalidateQueries({ queryKey: INVITES_KEY }),
  })
}

/** 邀请是否仍可用（未使用且未过期）——用于管理端只列出「有效」邀请。 */
export function isInviteActive(inv: Invite, now: number = Date.now()): boolean {
  if (inv.usedAt) return false
  if (inv.expiresAt && new Date(inv.expiresAt).getTime() <= now) return false
  return true
}

/** 由 token 还原完整接受链接（列表项后端未必回传 acceptUrl 时使用）。 */
export function inviteAcceptUrl(token: string, origin: string): string {
  return `${origin}/invite/${token}`
}
