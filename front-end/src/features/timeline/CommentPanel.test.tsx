import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import type { DiaryComment } from '@/lib/types'

vi.mock('./api', () => ({
  useComments: vi.fn(),
  useAddComment: vi.fn(),
  useDeleteComment: vi.fn(),
}))
vi.mock('@/components/ui/Toast', () => ({ useToast: () => vi.fn() }))

import { CommentPanel } from './CommentPanel'
import { useComments, useAddComment, useDeleteComment } from './api'

const comments: DiaryComment[] = [
  { id: 'c1', diaryId: 'd1', userId: 'u1', authorName: '妈妈', body: '好可爱', createdAt: '2025-03-12T08:00:00Z' },
  { id: 'c2', diaryId: 'd1', userId: 'u2', authorName: '爸爸', body: '想他了', createdAt: '2025-03-12T09:00:00Z' },
]

function mockHooks(data: DiaryComment[] | undefined, opts: { isLoading?: boolean; isError?: boolean } = {}) {
  vi.mocked(useComments).mockReturnValue({ data, isLoading: !!opts.isLoading, isError: !!opts.isError } as never)
  vi.mocked(useAddComment).mockReturnValue({ mutate: vi.fn(), isPending: false } as never)
  vi.mocked(useDeleteComment).mockReturnValue({ mutate: vi.fn(), isPending: false } as never)
}

const base = { diaryId: 'd1', babyId: 'b1', canComment: true, canModerate: false }

afterEach(cleanup)
beforeEach(() => vi.clearAllMocks())

describe('CommentPanel', () => {
  it('渲染留言列表（作者名 + 内容）', () => {
    mockHooks(comments)
    render(<CommentPanel {...base} currentUserId="u1" />)
    expect(screen.getByText('好可爱')).toBeInTheDocument()
    expect(screen.getByText('想他了')).toBeInTheDocument()
    expect(screen.getByText('妈妈')).toBeInTheDocument()
  })

  it('删除按钮：仅对自己的留言显示（非管理员）', () => {
    mockHooks(comments)
    render(<CommentPanel {...base} currentUserId="u1" />)
    // u1 只有 c1 是自己的 → 一个删除按钮
    expect(screen.getAllByLabelText('删除留言')).toHaveLength(1)
  })

  it('管理员（editor+）可删除任意留言', () => {
    mockHooks(comments)
    render(<CommentPanel {...base} canModerate currentUserId="u9" />)
    expect(screen.getAllByLabelText('删除留言')).toHaveLength(2)
  })

  it('无发表权限时隐藏输入框', () => {
    mockHooks(comments)
    render(<CommentPanel {...base} canComment={false} currentUserId="u1" />)
    expect(screen.queryByPlaceholderText('写下你的留言…')).not.toBeInTheDocument()
  })

  it('空列表给出占位文案', () => {
    mockHooks([])
    render(<CommentPanel {...base} currentUserId="u1" />)
    expect(screen.getByText('还没有留言，来说点什么吧')).toBeInTheDocument()
  })
})
