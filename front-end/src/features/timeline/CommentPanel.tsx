/* 单条日记的留言面板：展开后拉取留言列表 + 发表/删除。
   读取所有 active 用户可见（后端 require_active + 可见性裁决）；发表需 family+；
   删除走 can_modify（作者本人 / editor+）。门禁仅镜像，真正裁决在后端。 */
import { useState } from 'react'
import { Button, Input, Loading } from '@/components/ui'
import { Icon } from '@/components/ui/Icon'
import { useToast } from '@/components/ui/Toast'
import { fmtDate, fmtTime } from '@/lib/format'
import { useAddComment, useComments, useDeleteComment } from './api'

interface CommentPanelProps {
  diaryId: string
  babyId: string
  /** 当前用户能否发表/删除自己的留言（family+）。 */
  canComment: boolean
  currentUserId: string | undefined
  /** editor+ 可删除任意留言（镜像后端 can_modify）。 */
  canModerate: boolean
}

export function CommentPanel({ diaryId, babyId, canComment, currentUserId, canModerate }: CommentPanelProps) {
  const { data: comments, isLoading, isError } = useComments(diaryId, true)
  const addComment = useAddComment(babyId, diaryId)
  const deleteComment = useDeleteComment(babyId, diaryId)
  const showToast = useToast()
  const [draft, setDraft] = useState('')

  const submit = () => {
    const body = draft.trim()
    if (!body || addComment.isPending) return
    addComment.mutate(body, {
      onSuccess: () => setDraft(''),
      onError: (e) => showToast(e instanceof Error ? e.message : '留言失败'),
    })
  }

  const remove = (id: string) => {
    if (deleteComment.isPending) return
    deleteComment.mutate(id, {
      onError: (e) => showToast(e instanceof Error ? e.message : '删除失败'),
    })
  }

  return (
    <div className="comment-panel">
      {isLoading ? (
        <div className="comment-empty">
          <Loading />
        </div>
      ) : isError ? (
        <div className="comment-empty faint">留言加载失败</div>
      ) : comments && comments.length > 0 ? (
        <ul className="comment-list">
          {comments.map((c) => {
            const canDelete = canModerate || (!!currentUserId && c.userId === currentUserId)
            return (
              <li key={c.id} className="comment-item">
                <div className="comment-meta">
                  <span className="comment-author">{c.authorName || '家庭成员'}</span>
                  <span className="comment-time num faint">
                    {fmtDate(c.createdAt)} · {fmtTime(c.createdAt)}
                  </span>
                  {canDelete && (
                    <button
                      type="button"
                      className="comment-del"
                      onClick={() => remove(c.id)}
                      disabled={deleteComment.isPending}
                      aria-label="删除留言"
                      title="删除留言"
                    >
                      <Icon name="trash" size={13} />
                    </button>
                  )}
                </div>
                <div className="comment-body">{c.body}</div>
              </li>
            )
          })}
        </ul>
      ) : (
        <div className="comment-empty faint">还没有留言，来说点什么吧</div>
      )}

      {canComment && (
        <div className="comment-compose">
          <Input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onPressEnter={submit}
            placeholder="写下你的留言…"
            maxLength={1000}
            disabled={addComment.isPending}
          />
          <Button
            type="primary"
            size="small"
            onClick={submit}
            loading={addComment.isPending}
            disabled={!draft.trim()}
          >
            发送
          </Button>
        </div>
      )}
    </div>
  )
}
