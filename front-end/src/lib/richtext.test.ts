import { describe, it, expect } from 'vitest'
import { tiptapToSafeHtml } from './richtext'
import type { TiptapDoc } from './types'

const doc = (content: unknown[]): TiptapDoc => ({ type: 'doc', content })

describe('richtext · Tiptap JSON → 安全 HTML', () => {
  it('渲染段落与基础 marks', () => {
    const html = tiptapToSafeHtml(
      doc([
        {
          type: 'paragraph',
          content: [
            { type: 'text', text: '今天一一' },
            { type: 'text', text: '第一次', marks: [{ type: 'bold' }] },
          ],
        },
      ]),
    )
    expect(html).toContain('<p>')
    expect(html).toContain('<strong>第一次</strong>')
    expect(html).toContain('今天一一')
  })

  it('转义纯文本中的 HTML，杜绝注入', () => {
    const html = tiptapToSafeHtml(doc([{ type: 'paragraph', content: [{ type: 'text', text: '<img src=x onerror=alert(1)>' }] }]))
    expect(html).not.toContain('<img')
    expect(html).toContain('&lt;img')
  })

  it('丢弃链接 mark（含危险协议），不产生可点击脚本链接', () => {
    const html = tiptapToSafeHtml(
      doc([
        {
          type: 'paragraph',
          content: [{ type: 'text', text: '点我', marks: [{ type: 'link', attrs: { href: 'javascript:alert(1)' } }] }],
        },
      ]),
    )
    expect(html.toLowerCase()).not.toContain('javascript:')
    expect(html).not.toContain('<a')
    expect(html).toContain('点我')
  })

  it('空文档返回空串', () => {
    expect(tiptapToSafeHtml(null)).toBe('')
    expect(tiptapToSafeHtml({ type: 'doc' })).toBe('')
  })
})
