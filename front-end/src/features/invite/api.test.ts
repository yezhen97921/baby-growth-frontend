import { describe, it, expect } from 'vitest'
import { ApiError } from '@/lib/api'
import {
  acceptInviteErrorMessage,
  inviteAcceptUrl,
  inviteRoleLabel,
  isInviteActive,
  isInvitePreviewInvalid,
  type Invite,
} from './api'

describe('inviteRoleLabel', () => {
  it('映射三级角色中文名', () => {
    expect(inviteRoleLabel('admin')).toBe('管理员')
    expect(inviteRoleLabel('guest')).toBe('访客·可编辑')
    expect(inviteRoleLabel('visitor')).toBe('访客·只读')
  })
})

describe('acceptInviteErrorMessage', () => {
  it('404 / NOT_FOUND → 邀请无效或过期', () => {
    expect(acceptInviteErrorMessage(new ApiError('NOT_FOUND', 'x', 404))).toBe('邀请链接无效或已过期')
  })

  it('409 / CONFLICT → 透传后端具体文案（区分邮箱/手机号）', () => {
    expect(acceptInviteErrorMessage(new ApiError('CONFLICT', '该手机号已注册，请直接登录', 409))).toBe(
      '该手机号已注册，请直接登录',
    )
  })

  it('409 无消息 → 兜底文案', () => {
    expect(acceptInviteErrorMessage(new ApiError('CONFLICT', '', 409))).toBe('该账号已注册，请直接登录')
  })

  it('422 → 优先透传后端消息', () => {
    expect(acceptInviteErrorMessage(new ApiError('VALIDATION', '密码太弱', 422))).toBe('密码太弱')
  })

  it('422 无消息 → 兜底文案', () => {
    expect(acceptInviteErrorMessage(new ApiError('VALIDATION', '', 422))).toBe('请检查填写的信息后重试')
  })

  it('网络异常（status 0）→ 网络文案', () => {
    expect(acceptInviteErrorMessage(new ApiError('NETWORK', '', 0))).toBe('网络异常，请检查连接后重试')
  })

  it('非 ApiError → 通用兜底', () => {
    expect(acceptInviteErrorMessage(new Error('boom'))).toBe('接受邀请失败，请重试')
  })
})

describe('isInvitePreviewInvalid', () => {
  it('404 判为失效', () => {
    expect(isInvitePreviewInvalid(new ApiError('NOT_FOUND', 'x', 404))).toBe(true)
  })
  it('500 不判为失效', () => {
    expect(isInvitePreviewInvalid(new ApiError('INTERNAL', 'x', 500))).toBe(false)
  })
  it('非 ApiError 不判为失效', () => {
    expect(isInvitePreviewInvalid(new Error('x'))).toBe(false)
  })
})

describe('isInviteActive', () => {
  const base: Invite = {
    id: 'i1',
    role: 'guest',
    token: 't1',
    note: null,
    expiresAt: null,
    usedAt: null,
    usedByEmail: null,
    createdAt: '2026-07-01T00:00:00Z',
  }
  const now = new Date('2026-07-03T00:00:00Z').getTime()

  it('未使用且无过期 → 有效', () => {
    expect(isInviteActive(base, now)).toBe(true)
  })
  it('已使用 → 无效', () => {
    expect(isInviteActive({ ...base, usedAt: '2026-07-02T00:00:00Z' }, now)).toBe(false)
  })
  it('已过期 → 无效', () => {
    expect(isInviteActive({ ...base, expiresAt: '2026-07-02T00:00:00Z' }, now)).toBe(false)
  })
  it('未到期 → 有效', () => {
    expect(isInviteActive({ ...base, expiresAt: '2026-07-10T00:00:00Z' }, now)).toBe(true)
  })
})

describe('inviteAcceptUrl', () => {
  it('由 origin + token 拼接完整链接', () => {
    expect(inviteAcceptUrl('tok123', 'https://bgp.example.com')).toBe('https://bgp.example.com/invite/tok123')
  })
})
