/* ============================================================
   UsersPage —— 用户管理: 注册审批 + 四级角色 + 权限矩阵
   ============================================================ */
import { useState } from 'react'
import { Icon } from '@/components/ui/Icon'
import { Avatar } from '@/components/ui/primitives'
import { useToast } from '@/components/ui/Toast'
import { useAuth } from '@/lib/auth'
import { ApiError } from '@/lib/api'
import { ymd } from '@/lib/format'
import {
  useUsers,
  useApproveUser,
  useSetUserRole,
  useDisableUser,
  useRejectUser,
} from '@/features/users/api'
import type { Role, User } from '@/lib/types'

interface RoleMetaEntry {
  label: string
  cls: string
  desc: string
}

const ROLE_META: Record<Role, RoleMetaEntry> = {
  admin: { label: '管理员', cls: 'role-admin', desc: '读写全部 + 用户管理 + 导出' },
  editor: { label: '编辑者', cls: 'role-editor', desc: '读写全部内容，不能管用户' },
  family: { label: '家庭成员', cls: 'role-family', desc: '可写日记，只能改自己的' },
  visitor: { label: '访客', cls: 'role-visitor', desc: '仅只读' },
}

const ROLE_KEYS = Object.keys(ROLE_META) as Role[]

const TONES = ['#2f9e60', '#f1812e', '#7088b0', '#b07d96', '#8a9a6b', '#cf8a6a'] as const

function toneFromId(id: string): string {
  let sum = 0
  for (let i = 0; i < id.length; i++) sum += id.charCodeAt(i)
  return TONES[sum % TONES.length]
}

function joinedOf(u: User): string {
  return u.createdAt ? ymd(u.createdAt) : '—'
}

function initialOf(u: User): string {
  const base = (u.name || u.email || '').trim()
  return base ? base[0] : '·'
}

interface RoleSelectProps {
  value: Role
  onChange: (value: Role) => void
  disabled?: boolean
}

function RoleSelect({ value, onChange, disabled }: RoleSelectProps) {
  return (
    <select
      className="select"
      style={{ width: 'auto', padding: '8px 34px 8px 13px', fontSize: 13 }}
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value as Role)}
    >
      {ROLE_KEYS.map((r) => (
        <option key={r} value={r}>
          {ROLE_META[r].label}
        </option>
      ))}
    </select>
  )
}

const MATRIX_ROWS: ReadonlyArray<readonly [string, readonly number[]]> = [
  ['读时光轴/里程碑/成长', [1, 1, 1, 1]],
  ['写日记 / 传媒体', [1, 1, 1, 0]],
  ['改/删他人内容', [1, 1, 0, 0]],
  ['管理计划/里程碑/疫苗', [1, 1, 0, 0]],
  ['用户管理（审批/角色）', [1, 0, 0, 0]],
  ['全量导出', [1, 0, 0, 0]],
]

export function UsersPage() {
  const { user } = useAuth()
  const isAdmin = user?.role === 'admin'
  const showToast = useToast()

  const { data, isLoading } = useUsers()
  const approveUser = useApproveUser()
  const setUserRole = useSetUserRole()
  const disableUser = useDisableUser()
  const rejectUser = useRejectUser()

  const [pendingRole, setPendingRole] = useState<Record<string, Role>>({})

  if (isLoading) return <div className="muted">加载中…</div>

  const users = data ?? []
  const pending = users.filter((u) => u.status === 'pending')
  const active = users.filter((u) => u.status === 'active')
  const disabled = users.filter((u) => u.status === 'disabled')

  const onMutationError = (e: unknown) => showToast(e instanceof ApiError ? e.message : '操作失败')

  if (!isAdmin) {
    return (
      <div>
        <div className="page-head">
          <div className="h-eyebrow">家庭成员</div>
          <h1>谁在记录进一</h1>
          <p>你当前不是管理员，仅能查看成员名单。注册审批、角色调整由管理员完成。</p>
        </div>
        <div className="card card-pad">
          {active.map((u) => (
            <div className="user-row" key={u.id}>
              <Avatar user={{ name: u.name, initial: initialOf(u), tone: toneFromId(u.id) }} size={42} />
              <div className="user-meta">
                <div className="nm">{u.name}</div>
                <div className="em">加入于 {joinedOf(u)}</div>
              </div>
              <span className={'role-badge ' + ROLE_META[u.role].cls} style={{ marginLeft: 'auto' }}>
                {ROLE_META[u.role].label}
              </span>
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="page-head">
        <div className="h-eyebrow">用户管理 · 仅管理员</div>
        <h1>谁能进这个家</h1>
        <p>
          开放注册 + 审批闸门：任何人可注册，但新账号默认 <b>pending</b>，审批赋角色前拿不到任何数据。
        </p>
      </div>

      {/* pending approvals */}
      <div
        className="card card-pad"
        style={{ marginBottom: 20, borderColor: pending.length ? 'var(--primary)' : 'var(--line)' }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: pending.length ? 14 : 0 }}>
          <span className="entry-type-icon">
            <Icon name="bell" size={16} />
          </span>
          <div className="h-title" style={{ fontSize: 18 }}>
            待审批
          </div>
          {pending.length > 0 && (
            <span className="nav-badge" style={{ marginLeft: 4 }}>
              {pending.length}
            </span>
          )}
          <span className="muted" style={{ marginLeft: 'auto', fontSize: 13 }}>
            {pending.length ? '审批通过时需指定角色' : '暂无待审批申请'}
          </span>
        </div>
        {pending.map((u) => (
          <div className="user-row" key={u.id}>
            <Avatar user={{ name: u.name, initial: initialOf(u), tone: toneFromId(u.id) }} size={42} />
            <div className="user-meta">
              <div className="nm">
                {u.name}{' '}
                <span className="role-badge role-pending" style={{ marginLeft: 6 }}>
                  pending
                </span>
              </div>
              <div className="em">
                {u.email} · 申请于 {joinedOf(u)}
              </div>
            </div>
            <div className="user-actions">
              <RoleSelect
                value={pendingRole[u.id] || 'visitor'}
                onChange={(v) => setPendingRole((s) => ({ ...s, [u.id]: v }))}
              />
              <button
                className="btn btn-primary btn-sm"
                disabled={approveUser.isPending && approveUser.variables?.id === u.id}
                onClick={() => {
                  const role = pendingRole[u.id] || 'visitor'
                  approveUser.mutate(
                    { id: u.id, role },
                    {
                      onSuccess: () => showToast(u.name + ' 已通过 · ' + ROLE_META[role].label),
                      onError: onMutationError,
                    },
                  )
                }}
              >
                <Icon name="check" size={15} /> 通过
              </button>
              <button
                className="btn btn-ghost btn-sm"
                disabled={rejectUser.isPending && rejectUser.variables === u.id}
                onClick={() => {
                  rejectUser.mutate(u.id, {
                    onSuccess: () => showToast('已拒绝 ' + u.name),
                    onError: onMutationError,
                  })
                }}
              >
                拒绝
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* active members */}
      <div className="card card-pad" style={{ marginBottom: 20 }}>
        <div className="h-title" style={{ fontSize: 18, marginBottom: 12 }}>
          家庭成员 · {active.length}
        </div>
        {active.map((u) => (
          <div className="user-row" key={u.id}>
            <Avatar user={{ name: u.name, initial: initialOf(u), tone: toneFromId(u.id) }} size={42} />
            <div className="user-meta">
              <div className="nm">
                {u.name}{' '}
                {u.role === 'admin' && (
                  <span className="faint" style={{ fontSize: 12 }}>
                    · 种子账号
                  </span>
                )}
              </div>
              <div className="em">
                {u.email} · 加入于 {joinedOf(u)}
              </div>
            </div>
            <div className="user-actions">
              {u.role === 'admin' ? (
                <span className={'role-badge ' + ROLE_META.admin.cls}>管理员</span>
              ) : (
                <>
                  <RoleSelect
                    value={u.role}
                    disabled={
                      (setUserRole.isPending && setUserRole.variables?.id === u.id) ||
                      (disableUser.isPending && disableUser.variables === u.id)
                    }
                    onChange={(v) => {
                      setUserRole.mutate(
                        { id: u.id, role: v },
                        {
                          onSuccess: () => showToast(u.name + ' → ' + ROLE_META[v].label),
                          onError: onMutationError,
                        },
                      )
                    }}
                  />
                  <button
                    className="btn btn-ghost btn-sm"
                    disabled={disableUser.isPending && disableUser.variables === u.id}
                    onClick={() => {
                      disableUser.mutate(u.id, {
                        onSuccess: () => showToast('已停用 ' + u.name),
                        onError: onMutationError,
                      })
                    }}
                  >
                    停用
                  </button>
                </>
              )}
            </div>
          </div>
        ))}
      </div>

      {disabled.length > 0 && (
        <div className="card card-pad" style={{ marginBottom: 20, opacity: 0.8 }}>
          <div className="h-title" style={{ fontSize: 16, marginBottom: 10 }}>
            已停用 · {disabled.length}
          </div>
          {disabled.map((u) => (
            <div className="user-row" key={u.id}>
              <Avatar user={{ name: u.name, initial: initialOf(u), tone: toneFromId(u.id) }} size={36} />
              <div className="user-meta">
                <div className="nm faint">{u.name}</div>
                <div className="em">{u.email}</div>
              </div>
              <button
                className="btn btn-soft btn-sm"
                style={{ marginLeft: 'auto' }}
                disabled={setUserRole.isPending && setUserRole.variables?.id === u.id}
                onClick={() => {
                  setUserRole.mutate(
                    { id: u.id, status: 'active' },
                    {
                      onSuccess: () => showToast('已恢复 ' + u.name),
                      onError: onMutationError,
                    },
                  )
                }}
              >
                恢复
              </button>
            </div>
          ))}
        </div>
      )}

      {/* permission matrix */}
      <div className="card card-pad">
        <div className="h-title" style={{ fontSize: 18, marginBottom: 4 }}>
          四级角色权限
        </div>
        <p className="muted" style={{ fontSize: 13, marginTop: 0 }}>
          状态与角色判定一律在服务端完成，前端不可绕过。
        </p>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13.5, minWidth: 460 }}>
            <thead>
              <tr style={{ color: 'var(--ink-soft)' }}>
                <th style={{ textAlign: 'left', padding: '8px 6px', fontWeight: 600 }}>操作</th>
                {ROLE_KEYS.map((r) => (
                  <th key={r} style={{ padding: '8px 6px', fontWeight: 600 }}>
                    {ROLE_META[r].label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {MATRIX_ROWS.map(([op, vals], i) => (
                <tr key={i} style={{ borderTop: '1px solid var(--line)' }}>
                  <td style={{ padding: '9px 6px' }}>{op}</td>
                  {vals.map((v, j) => (
                    <td
                      key={j}
                      style={{
                        textAlign: 'center',
                        padding: '9px 6px',
                        color: v ? 'var(--accent)' : 'var(--ink-faint)',
                      }}
                    >
                      {v ? <Icon name="check" size={16} style={{ display: 'inline' }} /> : '—'}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
