/* 邀请管理区块（嵌入用户管理页，仅 admin）。
   选角色 + 有效天数生成邀请链接 → 展示可复制的完整 acceptUrl；
   列出未使用/未过期的邀请并支持撤销。视觉沿用 Halo 卡片/按钮/Toast。 */
import { useState } from 'react'
import { Button, Input, Loading, Select } from '@/components/ui'
import { Icon } from '@/components/ui/Icon'
import { useToast } from '@/components/ui/Toast'
import { ApiError } from '@/lib/api'
import { ymd } from '@/lib/format'
import {
  INVITE_ROLE_KEYS,
  inviteAcceptUrl,
  inviteRoleLabel,
  isInviteActive,
  useCreateInvite,
  useInvites,
  useRevokeInvite,
  type CreatedInvite,
  type InviteRole,
} from './api'

/** 有效期预设：值即天数，null=永久（后端 expiresInDays=null 时 expires_at 置空）。
    上限 365 与后端 InviteCreate 的 Field(le=365) 对齐。 */
const EXPIRE_PRESETS: ReadonlyArray<{ key: string; label: string; days: number | null }> = [
  { key: '7', label: '一周', days: 7 },
  { key: '30', label: '一个月', days: 30 },
  { key: '90', label: '三个月', days: 90 },
  { key: '180', label: '半年', days: 180 },
  { key: '365', label: '一年', days: 365 },
  { key: 'permanent', label: '永久', days: null },
]

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

export function InviteManager() {
  const showToast = useToast()
  const { data, isLoading } = useInvites()
  const createInvite = useCreateInvite()
  const revokeInvite = useRevokeInvite()

  const [role, setRole] = useState<InviteRole>('guest')
  const [expireKey, setExpireKey] = useState<string>('30')  // 默认一个月
  const [note, setNote] = useState('')
  const [created, setCreated] = useState<CreatedInvite | null>(null)

  const onError = (e: unknown) => showToast(e instanceof ApiError ? e.message : '操作失败')

  const generate = () => {
    if (createInvite.isPending) return
    const preset = EXPIRE_PRESETS.find((p) => p.key === expireKey) ?? EXPIRE_PRESETS[1]
    createInvite.mutate(
      {
        role,
        expiresInDays: preset.days,  // null=永久，显式下发（不省略，否则后端回退默认 7 天）
        note: note.trim() || undefined,
      },
      {
        onSuccess: (inv) => {
          setCreated(inv)
          setNote('')
          showToast('邀请链接已生成 · ' + inviteRoleLabel(inv.role))
        },
        onError,
      },
    )
  }

  const active = (data ?? []).filter((inv) => isInviteActive(inv))

  return (
    <div className="card card-pad" style={{ marginBottom: 20 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
        <span className="entry-type-icon">
          <Icon name="mail" size={16} />
        </span>
        <div className="h-title" style={{ fontSize: 18 }}>
          邀请加入
        </div>
        <span className="muted" style={{ marginLeft: 'auto', fontSize: 13 }}>
          持链接注册即激活，无需再审批
        </span>
      </div>

      {/* 生成表单 */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'flex-end' }}>
        <div className="field" style={{ margin: 0, minWidth: 150 }}>
          <label>角色</label>
          <Select<InviteRole>
            value={role}
            onChange={setRole}
            options={INVITE_ROLE_KEYS.map((r) => ({ value: r, label: inviteRoleLabel(r) }))}
          />
        </div>
        <div className="field" style={{ margin: 0, minWidth: 130 }}>
          <label>有效期</label>
          <Select<string>
            value={expireKey}
            onChange={setExpireKey}
            options={EXPIRE_PRESETS.map((p) => ({ value: p.key, label: p.label }))}
          />
        </div>
        <div className="field" style={{ margin: 0, flex: 1, minWidth: 160 }}>
          <label>备注（可选）</label>
          <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="如：给外婆" maxLength={40} />
        </div>
        <Button
          type="primary"
          onClick={generate}
          loading={createInvite.isPending}
          icon={<Icon name="plus" size={15} />}
        >
          生成邀请链接
        </Button>
      </div>

      {/* 刚生成的链接：突出展示 + 复制 */}
      {created && (
        <div
          className="card"
          style={{
            marginTop: 14,
            padding: '12px 14px',
            background: 'var(--surface-2)',
            boxShadow: 'none',
            borderColor: 'var(--primary)',
          }}
        >
          <div className="faint" style={{ fontSize: 12.5, marginBottom: 6 }}>
            {inviteRoleLabel(created.role)} · {created.expiresAt ? `${ymd(created.expiresAt)} 前有效` : '长期有效'}
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <Input readOnly value={(created.acceptUrl || inviteAcceptUrl(created.token, window.location.origin))} style={{ flex: 1, minWidth: 0 }} />
            <Button
              onClick={() =>
                void copyText((created.acceptUrl || inviteAcceptUrl(created.token, window.location.origin))).then((ok) =>
                  showToast(ok ? '链接已复制' : '复制失败，请手动选择复制'),
                )
              }
            >
              复制
            </Button>
          </div>
        </div>
      )}

      {/* 有效邀请列表 */}
      <div style={{ marginTop: 18 }}>
        <div className="h-title" style={{ fontSize: 15, marginBottom: 10 }}>
          有效邀请 · {active.length}
        </div>
        {isLoading ? (
          <Loading />
        ) : active.length === 0 ? (
          <div className="faint" style={{ fontSize: 13 }}>
            暂无有效邀请
          </div>
        ) : (
          active.map((inv) => (
            <div className="user-row" key={inv.id}>
              <span className="entry-type-icon" style={{ background: 'var(--surface-2)' }}>
                <Icon name="mail" size={15} />
              </span>
              <div className="user-meta">
                <div className="nm">
                  {inviteRoleLabel(inv.role)}
                  {inv.note && (
                    <span className="faint" style={{ fontSize: 12, marginLeft: 6 }}>
                      · {inv.note}
                    </span>
                  )}
                </div>
                <div className="em">
                  {inv.expiresAt ? `${ymd(inv.expiresAt)} 前有效` : '长期有效'} · 创建于 {ymd(inv.createdAt)}
                </div>
              </div>
              <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
                <Button
                  size="small"
                  onClick={() =>
                    void copyText(inviteAcceptUrl(inv.token, window.location.origin)).then((ok) =>
                      showToast(ok ? '链接已复制' : '复制失败，请手动复制'),
                    )
                  }
                >
                  复制链接
                </Button>
                <Button
                  danger
                  size="small"
                  loading={revokeInvite.isPending && revokeInvite.variables === inv.id}
                  onClick={() =>
                    revokeInvite.mutate(inv.id, {
                      onSuccess: () => showToast('已撤销邀请'),
                      onError,
                    })
                  }
                >
                  撤销
                </Button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
