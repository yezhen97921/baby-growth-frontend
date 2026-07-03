import { describe, it, expect, beforeEach, vi } from 'vitest'
import {
  clearQueuedDiaries,
  enqueueDiary,
  getQueuedDiaries,
  newClientId,
  queuedDiaryCount,
  removeQueuedDiary,
  replayQueuedDiaries,
  type OfflineDiaryDraft,
} from './offlineQueue'

type DraftInput = Omit<OfflineDiaryDraft, 'queuedAt'>

function draft(overrides: Partial<DraftInput> = {}): DraftInput {
  return {
    clientId: 'c1',
    babyId: 'b1',
    content: null,
    contentText: '今天很开心',
    recordedAt: '2026-07-03T08:00:00.000Z',
    unlockAt: null,
    tagIds: [],
    visibility: 'all',
    visibleTo: [],
    ...overrides,
  }
}

describe('offlineQueue', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('enqueue 后可读回，且带上 queuedAt', () => {
    const entry = enqueueDiary(draft())
    expect(entry.queuedAt).toBeTruthy()
    const list = getQueuedDiaries()
    expect(list).toHaveLength(1)
    expect(list[0].clientId).toBe('c1')
    expect(list[0].contentText).toBe('今天很开心')
  })

  it('同 clientId 覆盖去重（幂等），不会重复堆积', () => {
    enqueueDiary(draft({ contentText: '旧' }))
    enqueueDiary(draft({ contentText: '新' }))
    const list = getQueuedDiaries()
    expect(list).toHaveLength(1)
    expect(list[0].contentText).toBe('新')
  })

  it('removeQueuedDiary 按 clientId 出队', () => {
    enqueueDiary(draft({ clientId: 'a' }))
    enqueueDiary(draft({ clientId: 'b' }))
    expect(queuedDiaryCount()).toBe(2)
    removeQueuedDiary('a')
    const list = getQueuedDiaries()
    expect(list).toHaveLength(1)
    expect(list[0].clientId).toBe('b')
  })

  it('localStorage 内容损坏时降级为空队列，不抛出', () => {
    localStorage.setItem('bgp-offline-diary-queue', '{not-json')
    expect(getQueuedDiaries()).toEqual([])
  })

  it('newClientId 生成非空且互异', () => {
    const a = newClientId()
    const b = newClientId()
    expect(a).toBeTruthy()
    expect(a).not.toBe(b)
  })

  it('replay 全部成功：逐条出队，返回成功计数', async () => {
    enqueueDiary(draft({ clientId: 'a' }))
    enqueueDiary(draft({ clientId: 'b' }))
    const post = vi.fn().mockResolvedValue(undefined)
    const res = await replayQueuedDiaries(post)
    expect(post).toHaveBeenCalledTimes(2)
    expect(res).toEqual({ attempted: 2, succeeded: 2, failed: 0 })
    expect(queuedDiaryCount()).toBe(0)
  })

  it('replay 首条失败即中止本轮，保留全部剩余待下次', async () => {
    enqueueDiary(draft({ clientId: 'a' }))
    enqueueDiary(draft({ clientId: 'b' }))
    const post = vi.fn().mockRejectedValue(new Error('offline'))
    const res = await replayQueuedDiaries(post)
    expect(post).toHaveBeenCalledTimes(1)
    expect(res).toEqual({ attempted: 2, succeeded: 0, failed: 1 })
    expect(queuedDiaryCount()).toBe(2)
  })

  it('replay 部分成功：成功者出队，失败处中止保留剩余', async () => {
    enqueueDiary(draft({ clientId: 'a' }))
    enqueueDiary(draft({ clientId: 'b' }))
    const post = vi
      .fn()
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(new Error('offline'))
    const res = await replayQueuedDiaries(post)
    expect(res).toEqual({ attempted: 2, succeeded: 1, failed: 1 })
    const list = getQueuedDiaries()
    expect(list).toHaveLength(1)
    expect(list[0].clientId).toBe('b')
  })

  it('clearQueuedDiaries 清空', () => {
    enqueueDiary(draft())
    clearQueuedDiaries()
    expect(queuedDiaryCount()).toBe(0)
  })
})
