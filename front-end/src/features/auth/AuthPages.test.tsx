import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest'
import { render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

const { apiMock, ApiError, registerMock } = vi.hoisted(() => {
  class ApiError extends Error {
    code: string
    status: number
    constructor(code: string, message: string, status = 400) {
      super(message)
      this.code = code
      this.status = status
    }
  }
  return { apiMock: { post: vi.fn() }, ApiError, registerMock: vi.fn() }
})

vi.mock('@/lib/api', () => ({ api: apiMock, ApiError }))
vi.mock('@/lib/auth', () => ({
  useAuth: () => ({ login: vi.fn(), register: registerMock, logout: vi.fn(), refresh: vi.fn() }),
}))

import { ForgotPasswordPage, RegisterPage, ResetPasswordPage } from './AuthPages'

afterEach(cleanup)
beforeEach(() => vi.clearAllMocks())

function renderAt(node: React.ReactNode, path = '/') {
  return render(<MemoryRouter initialEntries={[path]}>{node}</MemoryRouter>)
}

describe('ForgotPasswordPage', () => {
  it('提交后调用 forgot-password 并显示成功提示（不泄露账号存在性）', async () => {
    apiMock.post.mockResolvedValue(undefined)
    renderAt(<ForgotPasswordPage />)
    fireEvent.change(screen.getByPlaceholderText('you@example.com'), { target: { value: 'a@b.com' } })
    fireEvent.click(screen.getByText('发送重置邮件'))
    await waitFor(() =>
      expect(apiMock.post).toHaveBeenCalledWith('/auth/forgot-password', { email: 'a@b.com' }),
    )
    expect(await screen.findByText('邮件已发送')).toBeInTheDocument()
  })
})

describe('RegisterPage', () => {
  it('手机号与邮箱都不填时报错且不提交', async () => {
    registerMock.mockResolvedValue(undefined)
    renderAt(<RegisterPage />)
    fireEvent.change(screen.getByPlaceholderText('至少 8 位'), { target: { value: 'pw-test-123456' } })
    fireEvent.click(screen.getByText('提交注册申请'))
    expect(await screen.findByText('请至少填写手机号或邮箱')).toBeInTheDocument()
    expect(registerMock).not.toHaveBeenCalled()
  })

  it('手机号格式不正确时报错且不提交', async () => {
    registerMock.mockResolvedValue(undefined)
    renderAt(<RegisterPage />)
    fireEvent.change(screen.getByPlaceholderText('11 位手机号'), { target: { value: '12345' } })
    fireEvent.change(screen.getByPlaceholderText('至少 8 位'), { target: { value: 'pw-test-123456' } })
    fireEvent.click(screen.getByText('提交注册申请'))
    expect(await screen.findByText('手机号格式不正确')).toBeInTheDocument()
    expect(registerMock).not.toHaveBeenCalled()
  })

  it('仅填手机号即可提交，只带 phone（不带 email）', async () => {
    registerMock.mockResolvedValue(undefined)
    renderAt(<RegisterPage />)
    fireEvent.change(screen.getByPlaceholderText('你的称呼'), { target: { value: '奶奶' } })
    fireEvent.change(screen.getByPlaceholderText('11 位手机号'), { target: { value: '13800138000' } })
    fireEvent.change(screen.getByPlaceholderText('至少 8 位'), { target: { value: 'pw-test-123456' } })
    fireEvent.click(screen.getByText('提交注册申请'))
    await waitFor(() =>
      expect(registerMock).toHaveBeenCalledWith({
        email: undefined,
        phone: '13800138000',
        password: 'pw-test-123456',
        name: '奶奶',
      }),
    )
    expect(await screen.findByText('申请已提交')).toBeInTheDocument()
  })
})

describe('ResetPasswordPage', () => {
  it('缺少 token 时提示链接无效', () => {
    renderAt(<ResetPasswordPage />, '/reset-password')
    expect(screen.getByText('链接无效')).toBeInTheDocument()
  })

  it('两次密码不一致时报错且不提交', async () => {
    renderAt(<ResetPasswordPage />, '/reset-password?token=abc')
    fireEvent.change(screen.getByPlaceholderText('至少 8 位'), { target: { value: 'new-pw-987654' } })
    fireEvent.change(screen.getByPlaceholderText('再次输入新密码'), { target: { value: 'mismatch-123' } })
    fireEvent.click(screen.getByText('重置密码'))
    expect(await screen.findByText('两次输入的新密码不一致')).toBeInTheDocument()
    expect(apiMock.post).not.toHaveBeenCalled()
  })

  it('成功重置后显示完成提示', async () => {
    apiMock.post.mockResolvedValue(undefined)
    renderAt(<ResetPasswordPage />, '/reset-password?token=abc')
    fireEvent.change(screen.getByPlaceholderText('至少 8 位'), { target: { value: 'new-pw-987654' } })
    fireEvent.change(screen.getByPlaceholderText('再次输入新密码'), { target: { value: 'new-pw-987654' } })
    fireEvent.click(screen.getByText('重置密码'))
    await waitFor(() =>
      expect(apiMock.post).toHaveBeenCalledWith('/auth/reset-password', {
        token: 'abc',
        password: 'new-pw-987654',
      }),
    )
    expect(await screen.findByText('密码已重置')).toBeInTheDocument()
  })

  it('无效 token 错误映射为友好文案', async () => {
    apiMock.post.mockRejectedValue(new ApiError('RESET_PASSWORD_BAD_TOKEN', 'bad token'))
    renderAt(<ResetPasswordPage />, '/reset-password?token=expired')
    fireEvent.change(screen.getByPlaceholderText('至少 8 位'), { target: { value: 'new-pw-987654' } })
    fireEvent.change(screen.getByPlaceholderText('再次输入新密码'), { target: { value: 'new-pw-987654' } })
    fireEvent.click(screen.getByText('重置密码'))
    expect(await screen.findByText('链接无效或已过期，请重新发起找回密码')).toBeInTheDocument()
  })
})
