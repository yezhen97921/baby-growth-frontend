/* 离线日记草稿队列。
   撰写提交遇网络失败时，把「纯文本」日记（含幂等键 clientId）暂存到 localStorage；
   应用启动时与 window 'online' 事件时自动重放。后端 POST /api/diaries 以
   (baby + 作者 + clientId) 幂等，重复重放不会重复入库。
   ⚠️ 含媒体的日记需浏览器直传 OSS，离线无法完成，故不入队（由调用方给出提示）。 */
import type { DiaryVisibility, TiptapDoc } from './types'

/** 入队的离线草稿（纯文本）。字段对齐 DiaryDraft 的可离线子集。 */
export interface OfflineDiaryDraft {
  /** 幂等键：重放与在线补交共用，后端据此去重。 */
  clientId: string
  babyId: string
  content: TiptapDoc | null
  contentText: string
  recordedAt: string
  unlockAt: string | null
  tagIds: string[]
  visibility: DiaryVisibility
  visibleTo: string[]
  /** 入队时间（本地记录，便于排序/展示；后端忽略）。 */
  queuedAt: string
}

const STORAGE_KEY = 'bgp-offline-diary-queue'

function readRaw(): OfflineDiaryDraft[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as OfflineDiaryDraft[]) : []
  } catch {
    // localStorage 不可用或内容损坏：降级为空队列，不抛出。
    return []
  }
}

function writeRaw(list: OfflineDiaryDraft[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list))
  } catch {
    // 隐私模式 / 配额超限：静默降级，避免打断撰写流程。
  }
}

/** 生成幂等 clientId（优先 crypto.randomUUID，降级到时间戳+随机）。 */
export function newClientId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `cid-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

/** 读取当前离线队列。 */
export function getQueuedDiaries(): OfflineDiaryDraft[] {
  return readRaw()
}

/** 队列长度。 */
export function queuedDiaryCount(): number {
  return readRaw().length
}

/** 入队一条离线草稿；同 clientId 覆盖去重，返回落库后的完整条目。 */
export function enqueueDiary(draft: Omit<OfflineDiaryDraft, 'queuedAt'>): OfflineDiaryDraft {
  const entry: OfflineDiaryDraft = { ...draft, queuedAt: new Date().toISOString() }
  const next = [...readRaw().filter((d) => d.clientId !== entry.clientId), entry]
  writeRaw(next)
  return entry
}

/** 从队列移除指定 clientId 的条目。 */
export function removeQueuedDiary(clientId: string): void {
  writeRaw(readRaw().filter((d) => d.clientId !== clientId))
}

/** 清空队列（测试/重置用）。 */
export function clearQueuedDiaries(): void {
  writeRaw([])
}

/** 重放时的提交函数：由调用方注入（通常包装 api.post('/diaries', ...)）。 */
export type DiaryPoster = (entry: OfflineDiaryDraft) => Promise<unknown>

export interface ReplayResult {
  attempted: number
  succeeded: number
  failed: number
}

/** 逐条重放队列：成功即移除；一旦某条失败（网络仍不可用）则中止本轮，保留剩余待下次触发。 */
export async function replayQueuedDiaries(post: DiaryPoster): Promise<ReplayResult> {
  const list = readRaw()
  let succeeded = 0
  let failed = 0
  for (const entry of list) {
    try {
      await post(entry)
      removeQueuedDiary(entry.clientId)
      succeeded++
    } catch {
      failed++
      break
    }
  }
  return { attempted: list.length, succeeded, failed }
}
