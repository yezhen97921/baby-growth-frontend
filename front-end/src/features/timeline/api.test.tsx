import { describe, it, expect, vi, beforeEach } from 'vitest'
import type { ReactNode } from 'react'
import { renderHook, act } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

vi.mock('@/lib/api', () => ({
  api: { post: vi.fn(), del: vi.fn(), get: vi.fn() },
}))

import { api } from '@/lib/api'
import { useToggleReaction, hasPendingMedia } from './api'
import type { Diary, Media } from '@/lib/types'

const KEY = ['diaries', 'b1']

function seedDiary(overrides: Partial<Diary>): Diary {
  return {
    id: 'd1',
    babyId: 'b1',
    type: 'text',
    content: null,
    contentText: 'hi',
    recordedAt: '2025-03-12T08:00:00Z',
    unlockAt: null,
    createdBy: 'u1',
    createdAt: '2025-03-12T08:00:00Z',
    tagIds: [],
    media: [],
    visibility: 'all',
    visibleTo: [],
    reactionCount: 2,
    reactedByMe: false,
    commentCount: 0,
    ...overrides,
  }
}

function makeWrapper(seed: Diary) {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  // useDiaries 缓存的原始形态：infinite query 的分页包
  qc.setQueryData(KEY, { pages: [{ data: [seed] }], pageParams: [1] })
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={qc}>{children}</QueryClientProvider>
  )
  const read = () =>
    (qc.getQueryData(KEY) as { pages: { data: Diary[] }[] }).pages[0].data[0]
  return { qc, wrapper, read }
}

function media(overrides: Partial<Media>): Media {
  return {
    id: 'm1',
    type: 'video',
    url: 'https://oss/x.mp4?sig=1',
    width: null,
    height: null,
    duration: null,
    transcodeStatus: 'done',
    ...overrides,
  }
}

describe('hasPendingMedia', () => {
  it('无分页 / 空数据 → false', () => {
    expect(hasPendingMedia(undefined)).toBe(false)
    expect(hasPendingMedia([{ data: [] }])).toBe(false)
  })

  it('全部 done → false', () => {
    const pages = [{ data: [seedDiary({ media: [media({ transcodeStatus: 'done' })] })] }]
    expect(hasPendingMedia(pages)).toBe(false)
  })

  it('存在 pending 媒体 → true', () => {
    const pages = [
      { data: [seedDiary({ id: 'd1', media: [media({ transcodeStatus: 'done' })] })] },
      { data: [seedDiary({ id: 'd2', media: [media({ transcodeStatus: 'pending' })] })] },
    ]
    expect(hasPendingMedia(pages)).toBe(true)
  })

  it('failed 不触发轮询 → false', () => {
    const pages = [{ data: [seedDiary({ media: [media({ transcodeStatus: 'failed' })] })] }]
    expect(hasPendingMedia(pages)).toBe(false)
  })
})

describe('useToggleReaction', () => {
  beforeEach(() => vi.clearAllMocks())

  it('心疼成功：用服务端权威值对齐计数与本人态', async () => {
    vi.mocked(api.post).mockResolvedValue({ reactionCount: 3, reactedByMe: true })
    const { wrapper, read } = makeWrapper(seedDiary({}))
    const { result } = renderHook(() => useToggleReaction('b1'), { wrapper })

    await act(async () => {
      await result.current.mutateAsync({ id: 'd1', reacted: false })
    })

    expect(api.post).toHaveBeenCalledWith('/diaries/d1/reaction')
    expect(read().reactedByMe).toBe(true)
    expect(read().reactionCount).toBe(3)
  })

  it('取消心疼：调用 DELETE 并对齐为服务端返回', async () => {
    vi.mocked(api.del).mockResolvedValue({ reactionCount: 1, reactedByMe: false })
    const { wrapper, read } = makeWrapper(seedDiary({ reactedByMe: true, reactionCount: 2 }))
    const { result } = renderHook(() => useToggleReaction('b1'), { wrapper })

    await act(async () => {
      await result.current.mutateAsync({ id: 'd1', reacted: true })
    })

    expect(api.del).toHaveBeenCalledWith('/diaries/d1/reaction')
    expect(read().reactedByMe).toBe(false)
    expect(read().reactionCount).toBe(1)
  })

  it('失败回滚：网络错误后缓存恢复原值', async () => {
    vi.mocked(api.post).mockRejectedValue(new Error('boom'))
    const { wrapper, read } = makeWrapper(seedDiary({}))
    const { result } = renderHook(() => useToggleReaction('b1'), { wrapper })

    await act(async () => {
      await result.current.mutateAsync({ id: 'd1', reacted: false }).catch(() => {})
    })

    expect(read().reactedByMe).toBe(false)
    expect(read().reactionCount).toBe(2)
  })
})
