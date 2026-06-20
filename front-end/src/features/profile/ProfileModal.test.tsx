import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest'
import { render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react'

const { apiMock, ApiError } = vi.hoisted(() => {
  class ApiError extends Error {
    code: string
    status: number
    constructor(code: string, message: string, status = 400) {
      super(message)
      this.code = code
      this.status = status
    }
  }
  return { apiMock: { patch: vi.fn(), post: vi.fn() }, ApiError }
})

vi.mock('@/lib/api', () => ({ api: apiMock, ApiError }))
vi.mock('@/lib/auth', () => ({
  useAuth: () => ({ user: { name: 'daddy', email: 'a@b.com' }, refresh: vi.fn() }),
}))
vi.mock('@/components/ui/Toast', () => ({ useToast: () => vi.fn() }))

import { ProfileModal } from './ProfileModal'

afterEach(cleanup)
beforeEach(() => vi.clearAllMocks())

function fill(placeholder: string, value: string) {
  fireEvent.change(screen.getByPlaceholderText(placeholder), { target: { value } })
}

describe('ProfileModal 改密', () => {
  it('三个密码框留空时只保存称呼，不调改密接口', async () => {
    apiMock.patch.mockResolvedValue(undefined)
    render(<ProfileModal onClose={vi.fn()} />)
    fill('你的称呼（如：奶奶 / 小姨）', '妈妈')
    fireEvent.click(screen.getByText('保存'))
    await waitFor(() => expect(apiMock.patch).toHaveBeenCalledWith('/users/me', { name: '妈妈' }))
    expect(apiMock.post).not.toHaveBeenCalled()
  })

  it('新密码不足 8 位时报错且不提交', async () => {
    render(<ProfileModal onClose={vi.fn()} />)
    fill('输入当前密码以验证身份', 'old-pw-123')
    fill('至少 8 位', 'short')
    fill('再次输入新密码', 'short')
    fireEvent.click(screen.getByText('保存'))
    expect(await screen.findByText('新密码至少 8 位')).toBeInTheDocument()
    expect(apiMock.post).not.toHaveBeenCalled()
  })

  it('两次新密码不一致时报错且不提交', async () => {
    render(<ProfileModal onClose={vi.fn()} />)
    fill('输入当前密码以验证身份', 'old-pw-123')
    fill('至少 8 位', 'new-pw-987654')
    fill('再次输入新密码', 'new-pw-000000')
    fireEvent.click(screen.getByText('保存'))
    expect(await screen.findByText('两次输入的新密码不一致')).toBeInTheDocument()
    expect(apiMock.post).not.toHaveBeenCalled()
  })

  it('校验通过时以 camelCase 载荷调用改密接口', async () => {
    apiMock.post.mockResolvedValue(undefined)
    const onClose = vi.fn()
    render(<ProfileModal onClose={onClose} />)
    fill('输入当前密码以验证身份', 'old-pw-123')
    fill('至少 8 位', 'new-pw-987654')
    fill('再次输入新密码', 'new-pw-987654')
    fireEvent.click(screen.getByText('保存'))
    await waitFor(() =>
      expect(apiMock.post).toHaveBeenCalledWith('/users/me/change-password', {
        currentPassword: 'old-pw-123',
        newPassword: 'new-pw-987654',
      }),
    )
    // 称呼未改 → 不调 patch
    expect(apiMock.patch).not.toHaveBeenCalled()
    await waitFor(() => expect(onClose).toHaveBeenCalled())
  })

  it('后端返回 INVALID_PASSWORD 时展示错误信息', async () => {
    apiMock.post.mockRejectedValue(new ApiError('INVALID_PASSWORD', '当前密码不正确'))
    render(<ProfileModal onClose={vi.fn()} />)
    fill('输入当前密码以验证身份', 'wrong-pw')
    fill('至少 8 位', 'new-pw-987654')
    fill('再次输入新密码', 'new-pw-987654')
    fireEvent.click(screen.getByText('保存'))
    expect(await screen.findByText('当前密码不正确')).toBeInTheDocument()
  })
})
