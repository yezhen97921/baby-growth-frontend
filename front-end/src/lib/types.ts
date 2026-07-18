/* 领域类型 —— 与后端 camelCase 契约对齐（见 back-end/app/schemas）。 */

export type Role = 'admin' | 'guest' | 'visitor' // guest=访客·可编辑，visitor=访客·只读
export type UserStatus = 'pending' | 'active' | 'disabled'
export type DiaryType = 'text' | 'image' | 'video' | 'audio'
/** 日记可见范围：all 所有成员（默认）/ private 仅作者 / specific 仅指定成员（+作者）。 */
export type DiaryVisibility = 'all' | 'private' | 'specific'
export type MediaType = 'image' | 'video' | 'audio'
export type TranscodeStatus = 'pending' | 'done' | 'failed'
export type PlanStatus = 'not_started' | 'active' | 'done'
export type GrowthMetric = 'height' | 'weight' | 'head'
export type ReportType = 'monthly' | 'yearly'

/** Tiptap / ProseMirror 文档 JSON（结构不强约束）。 */
export type TiptapDoc = { type: string; content?: unknown[] } & Record<string, unknown>

export interface User {
  id: string
  email: string | null
  phone?: string | null
  name: string | null
  role: Role
  status: UserStatus
  createdAt?: string
  approvedAt?: string | null
}

export interface Baby {
  id: string
  name: string
  nickname: string | null
  birthday: string
  avatarUrl: string | null
  createdAt: string
}

export interface Tag {
  id: string
  name: string
  color?: string
}

export interface Media {
  id: string
  type: MediaType
  /** 短时效签名 URL（后端绝不返回原始 storage_key）。 */
  url: string
  width: number | null
  height: number | null
  duration: number | null
  transcodeStatus: TranscodeStatus
}

export interface Diary {
  id: string
  babyId: string
  type: DiaryType
  content: TiptapDoc | null
  contentText: string | null
  recordedAt: string
  unlockAt: string | null
  createdBy: string | null
  createdAt: string
  tagIds: string[]
  media: Media[]
  visibility: DiaryVisibility
  /** 可见成员 id 列表；仅作者 / editor+ / admin 能拿到完整名单，其余可见者为空数组。 */
  visibleTo: string[]
  /** 互动摘要（心疼 / 留言）。reactedByMe 按当前登录用户计。 */
  reactionCount: number
  reactedByMe: boolean
  commentCount: number
}

/** 日记留言（评论）。authorName 来自后端 join user，可能为空。 */
export interface DiaryComment {
  id: string
  diaryId: string
  userId: string
  authorName: string | null
  body: string
  createdAt: string
}

/** 成员名录（最小披露，来自 GET /members）——用于「仅某某可见」成员选择。 */
export interface Member {
  id: string
  name: string | null
  role: Role
}

export interface Milestone {
  id: string
  babyId: string
  title: string
  happenedAt: string
  ageMonths: number | null
  isCustom: boolean
  /** 后端 MilestoneOut 当前不返回 media；保留为可选，运行时按 undefined 防御。 */
  media?: Media[]
}

export interface PlanTask {
  id: string
  title: string
  isDone: boolean
  doneAt: string | null
}

export interface Plan {
  id: string
  babyId: string
  title: string
  sub?: string | null
  startAgeMonths: number | null
  endAgeMonths: number | null
  status: PlanStatus
  reviewNote: string | null
  tasks: PlanTask[]
}

export interface GrowthRecord {
  id: string
  babyId: string
  type: GrowthMetric
  value: number
  measureDate: string
}

export interface Vaccine {
  id: string
  babyId: string
  name: string
  dueDate: string
  isDone: boolean
}

export interface ReportStat {
  k: string
  v: number | string
  unit?: string
}

export interface ReportHighlight {
  caption: string
  date: string
  mediaUrl?: string
}

export interface Report {
  id: string
  babyId: string
  type: ReportType
  period: string
  status: TranscodeStatus
  content: {
    narrative?: string
    babyAge?: string
    stats?: ReportStat[]
    highlights?: ReportHighlight[]
    milestones?: string[]
    words?: string[]
    coverUrl?: string
  } | null
}

export interface Letter {
  id: string
  to: string
  occasion: string
  by: string
  createdAt: string
  unlockAt: string
  /** 仅未加锁或已解锁时后端才返回正文。 */
  body: string | null
  preview?: string | null
}
