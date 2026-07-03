/* 写给未来的信（移植自设计稿 features.jsx LettersModal）。 */
import { useState } from 'react'
import type { ReactNode } from 'react'
import dayjs from 'dayjs'
import { Button, DatePicker, Input } from '@/components/ui'
import { Modal } from '@/components/ui/Modal'
import { Icon } from '@/components/ui/Icon'
import { useToast } from '@/components/ui/Toast'
import { useAuth } from '@/lib/auth'
import { useCurrentBaby } from '@/lib/baby'
import { untilLabel, ymd } from '@/lib/format'
import type { Letter } from '@/lib/types'
import { useLetters, useCreateLetter, LETTER_OCCASIONS, type LetterOccasion } from '@/features/letters/api'

type View = 'list' | 'read' | 'compose'

export function LettersModal({ onClose }: { onClose: () => void }) {
  const { user } = useAuth()
  const role = user?.role
  const canWrite = role !== 'visitor'
  const showToast = useToast()
  const { baby } = useCurrentBaby()
  const { data: lettersData } = useLetters(baby?.id)
  const letters: Letter[] = lettersData ?? []
  const createLetter = useCreateLetter(baby?.id)

  const [view, setView] = useState<View>('list')
  const [sel, setSel] = useState<Letter | null>(null)
  const [revealed, setRevealed] = useState(false)
  const [text, setText] = useState('')
  const [occ, setOcc] = useState<LetterOccasion>(LETTER_OCCASIONS[2])
  // 自定义解锁时刻：isCustom 时以 customDate（YYYY-MM-DD，须晚于今天）为准
  const [isCustom, setIsCustom] = useState(false)
  const [customDate, setCustomDate] = useState('')

  const tomorrow = dayjs().add(1, 'day')
  const customValid = !!customDate && dayjs(customDate).isAfter(dayjs(), 'day')
  const unlockDate = isCustom ? customDate : occ.date
  const unlockLabel = isCustom ? '自定义时刻' : occ.label
  const canSubmit = !!text.trim() && (!isCustom || customValid)

  const open = (l: Letter) => {
    setSel(l)
    setRevealed(false)
    setView('read')
  }

  const submit = () => {
    if (!canSubmit || !baby) return
    createLetter.mutate({
      babyId: baby.id,
      to: isCustom ? '未来的进一' : occ.label + '的进一',
      occasion: isCustom ? '自定义 · ' + customDate : occ.age + ' · ' + occ.label,
      unlockAt: unlockDate + 'T00:00:00',
      body: text.trim(),
    })
    setText('')
    setView('list')
    showToast('已封存一封信 · ' + unlockLabel + '解锁')
  }

  let body: ReactNode
  if (view === 'compose') {
    body = (
      <Modal
        title="封存一封信"
        icon={<Icon name="mail" size={17} />}
        onClose={onClose}
        maxWidth={620}
        foot={
          <>
            <Button onClick={() => setView('list')}>返回</Button>
            <Button type="primary" onClick={submit} disabled={!canSubmit} icon={<Icon name="lock" size={15} />}>
              封存这封信
            </Button>
          </>
        }
      >
        <div className="field">
          <label>在哪一刻解锁?</label>
          <div className="occ-pick">
            {LETTER_OCCASIONS.map((o) => (
              <button
                key={o.key}
                className={'occ-opt' + (!isCustom && occ.key === o.key ? ' on' : '')}
                onClick={() => {
                  setIsCustom(false)
                  setOcc(o)
                }}
              >
                {o.label}{' '}
                <span className="faint num" style={{ fontSize: 11 }}>
                  · {o.date.slice(0, 4)}
                </span>
              </button>
            ))}
            <button className={'occ-opt' + (isCustom ? ' on' : '')} onClick={() => setIsCustom(true)}>
              自定义时刻
            </button>
          </div>
          {isCustom && (
            <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <DatePicker
                value={customDate ? dayjs(customDate) : null}
                minDate={tomorrow}
                onChange={(_, ds) => setCustomDate(ds)}
                style={{ maxWidth: 200 }}
              />
              {!!customDate && !customValid && (
                <span className="muted" style={{ fontSize: 12.5, color: 'var(--danger, #FF3A5C)' }}>
                  解锁时刻必须晚于今天
                </span>
              )}
            </div>
          )}
        </div>
        <div className="field">
          <label>写给{isCustom ? '未来' : occ.age}的进一</label>
          <Input.TextArea
            style={{ minHeight: 180 }}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={'此刻你还……\n等你读到这封信时……'}
          />
        </div>
        <div className="letter-sealed-note">
          <Icon name="lock" size={16} style={{ flex: '0 0 auto', marginTop: 1 }} />
          <span>
            封存后,这封信在 <b className="num">{unlockDate || '（请先选择解锁日期）'}</b>{' '}
            之前对所有人（包括你自己与管理员）不可见,到期自动解锁。
          </span>
        </div>
      </Modal>
    )
  } else if (view === 'read' && sel) {
    const u = untilLabel(sel.unlockAt)
    const showBody = sel.body !== null && (u.open || revealed)
    body = (
      <Modal
        title={sel.to}
        icon={<Icon name="mail" size={17} />}
        onClose={onClose}
        maxWidth={640}
        foot={
          <Button onClick={() => setView('list')} icon={<Icon name="arrowback" size={15} />}>
            返回信箱
          </Button>
        }
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14, flexWrap: 'wrap' }}>
          <span
            className="badge"
            style={{ background: 'var(--primary-soft)', color: 'color-mix(in oklab, var(--primary) 75%, var(--ink))' }}
          >
            {sel.occasion}
          </span>
          <span className="muted" style={{ fontSize: 12.5 }}>
            由家人写于 {ymd(sel.createdAt)}
          </span>
          <span className="countdown" style={{ marginLeft: 'auto' }}>
            <Icon name={u.open ? 'mail' : 'lock'} size={14} />{' '}
            {u.open ? '已解锁 · ' + ymd(sel.unlockAt) : u.text + ' · ' + ymd(sel.unlockAt)}
          </span>
        </div>
        {showBody ? (
          <div className={'letter-paper' + (revealed && !u.open ? ' unseal' : '')}>
            <div className="l-body">{sel.body}</div>
          </div>
        ) : (
          <div>
            <div
              className="letter-paper"
              style={{
                display: 'grid',
                placeItems: 'center',
                minHeight: 200,
                background: 'var(--surface-2)',
                backgroundImage: 'none',
              }}
            >
              <div style={{ textAlign: 'center', color: 'var(--ink-faint)' }}>
                <div className="wax" style={{ position: 'static', margin: '0 auto 14px', width: 56, height: 56 }}>
                  <Icon name="lock" size={22} />
                </div>
                <div className="serif" style={{ fontSize: 16, color: 'var(--ink-soft)' }}>
                  这封信尚未到解锁时间
                </div>
                <div className="num" style={{ fontSize: 13, marginTop: 4 }}>
                  {u.text} · {ymd(sel.unlockAt)}
                </div>
              </div>
            </div>
            <div className="letter-sealed-note" style={{ marginTop: 14 }}>
              <Icon name="lock" size={16} style={{ flex: '0 0 auto', marginTop: 1 }} />
              <span>
                真实系统中,加锁内容到期前对任何角色都不可见。下面是给你（演示用）的<b>预览解锁效果</b>:
              </span>
            </div>
            <Button style={{ marginTop: 12 }} onClick={() => setRevealed(true)} icon={<Icon name="sparkle" size={15} />}>
              预览解锁效果
            </Button>
          </div>
        )}
      </Modal>
    )
  } else {
    body = (
      <Modal
        title="写给未来的信"
        icon={<Icon name="mail" size={17} />}
        onClose={onClose}
        maxWidth={680}
        foot={
          canWrite ? (
            <Button type="primary" onClick={() => setView('compose')} icon={<Icon name="plus" size={15} />}>
              写一封新信
            </Button>
          ) : null
        }
      >
        <div className="letter-intro">
          <span className="entry-type-icon" style={{ width: 40, height: 40 }}>
            <Icon name="mail" size={20} />
          </span>
          <div style={{ fontSize: 13.5, lineHeight: 1.6 }} className="muted">
            把此刻想对未来的进一说的话封存起来,设定一个解锁时刻——上学、十岁、十八岁成人礼……到期才会自动开启。
          </div>
        </div>
        <div className="letter-grid">
          {letters.map((l) => {
            const u = untilLabel(l.unlockAt)
            return (
              <div key={l.id} className={'envelope' + (u.open ? ' unlocked' : '')} onClick={() => open(l)}>
                <div className="wax">
                  <Icon name={u.open ? 'mail' : 'lock'} size={16} />
                </div>
                <div className="env-body">
                  <div className="env-to">致 {l.to}</div>
                  <div className="env-occ">{l.occasion}</div>
                </div>
                <div className="env-foot">
                  <span className="countdown">
                    <Icon name="clock" size={13} /> {u.open ? ymd(l.unlockAt) : u.text}
                  </span>
                  <span className={'env-status ' + (u.open ? 'open' : 'sealed')}>
                    {u.open ? '可开启' : '已封存'}
                  </span>
                </div>
              </div>
            )
          })}
        </div>
      </Modal>
    )
  }
  return body
}
