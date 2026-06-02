/* API 客户端：封装 fetch（带 Cookie）、解析统一信封、401 处理。
   后端契约见 back-end/app/core/response.py（success/data/error/meta）。 */

export interface ApiMeta {
  total?: number
  page?: number
  limit?: number
}

interface Envelope<T> {
  success: boolean
  data: T | null
  error: { code: string; message: string; fields?: unknown } | null
  meta?: ApiMeta
}

export class ApiError extends Error {
  code: string
  status: number
  fields?: unknown

  constructor(code: string, message: string, status: number, fields?: unknown) {
    super(message)
    this.name = 'ApiError'
    this.code = code
    this.status = status
    this.fields = fields
  }
}

/** 收到 401 时通知应用跳登录（由 auth 层订阅）。 */
type UnauthorizedHandler = () => void
let onUnauthorized: UnauthorizedHandler | null = null
export function setUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  onUnauthorized = handler
}

const API_PREFIX = '/api'

async function request<T>(path: string, init?: RequestInit): Promise<{ data: T; meta?: ApiMeta }> {
  let res: Response
  try {
    res = await fetch(`${API_PREFIX}${path}`, {
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) },
      ...init,
    })
  } catch {
    throw new ApiError('NETWORK', '网络异常，请检查连接后重试', 0)
  }

  // fastapi-users 的登录等端点可能返回非信封 JSON / 空体，做容错解析。
  let body: Envelope<T> | null = null
  const text = await res.text()
  if (text) {
    try {
      body = JSON.parse(text) as Envelope<T>
    } catch {
      body = null
    }
  }

  if (res.status === 401) {
    onUnauthorized?.()
    throw new ApiError('UNAUTHORIZED', body?.error?.message || '请先登录', 401)
  }

  if (body && typeof body.success === 'boolean') {
    if (!body.success || res.status >= 400) {
      const err = body.error
      throw new ApiError(err?.code || 'INTERNAL', err?.message || '请求失败', res.status, err?.fields)
    }
    return { data: body.data as T, meta: body.meta }
  }

  // 非信封响应（如 fastapi-users 直接返回 204/JSON）
  if (res.ok) return { data: (body as unknown as T) ?? (undefined as unknown as T) }

  // fastapi-users / FastAPI 默认错误体形如 { detail: string | {code,reason} | [{msg,...}] }，
  // 还原真实 code/message，避免一律退化成「请求失败（400）」（如注册重邮、密码太弱）。
  const detail = (body as { detail?: unknown } | null)?.detail
  if (typeof detail === 'string') {
    throw new ApiError(detail, detail, res.status)
  }
  if (Array.isArray(detail)) {
    const msg =
      detail
        .map((e) => (e as { msg?: string })?.msg)
        .filter(Boolean)
        .join('；') || `请求失败（${res.status}）`
    throw new ApiError('VALIDATION', msg, res.status, detail)
  }
  if (detail && typeof detail === 'object') {
    const d = detail as { code?: string; reason?: string }
    throw new ApiError(d.code || 'INTERNAL', d.reason || d.code || `请求失败（${res.status}）`, res.status)
  }
  throw new ApiError('INTERNAL', `请求失败（${res.status}）`, res.status)
}

export const api = {
  get: <T>(path: string) => request<T>(path).then((r) => r.data),
  /** 返回 data + meta（用于分页列表）。 */
  getWithMeta: <T>(path: string) => request<T>(path),
  post: <T>(path: string, payload?: unknown) =>
    request<T>(path, { method: 'POST', body: payload === undefined ? undefined : JSON.stringify(payload) }).then(
      (r) => r.data,
    ),
  put: <T>(path: string, payload?: unknown) =>
    request<T>(path, { method: 'PUT', body: payload === undefined ? undefined : JSON.stringify(payload) }).then(
      (r) => r.data,
    ),
  patch: <T>(path: string, payload?: unknown) =>
    request<T>(path, { method: 'PATCH', body: payload === undefined ? undefined : JSON.stringify(payload) }).then(
      (r) => r.data,
    ),
  del: <T>(path: string) => request<T>(path, { method: 'DELETE' }).then((r) => r.data),
}
