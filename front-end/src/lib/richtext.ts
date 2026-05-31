/* Tiptap/ProseMirror JSON → 安全 HTML。
   ⚠️ XSS 防护：family 可写正文，非全可信。任何 JSON→HTML 路径都必须过 DOMPurify，
   且只渲染白名单 node/mark、过滤危险链接协议（产品文档 7 / 指南 5.2）。 */
import DOMPurify from 'dompurify'
import type { TiptapDoc } from './types'

const ALLOWED_TAGS = ['p', 'br', 'strong', 'em', 'u', 's', 'h1', 'h2', 'h3', 'ul', 'ol', 'li', 'blockquote', 'code', 'pre', 'a']
const ALLOWED_ATTR = ['href', 'target', 'rel']

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

interface PMNode {
  type: string
  text?: string
  content?: PMNode[]
  marks?: { type: string; attrs?: Record<string, unknown> }[]
  attrs?: Record<string, unknown>
}

function renderMarks(text: string, marks?: PMNode['marks']): string {
  let html = escapeHtml(text)
  if (!marks) return html
  for (const mark of marks) {
    switch (mark.type) {
      case 'bold':
        html = `<strong>${html}</strong>`
        break
      case 'italic':
        html = `<em>${html}</em>`
        break
      case 'underline':
        html = `<u>${html}</u>`
        break
      case 'strike':
        html = `<s>${html}</s>`
        break
      case 'code':
        html = `<code>${html}</code>`
        break
      // 链接 / 其余 mark 一律丢弃，由 DOMPurify 兜底过滤危险协议
      default:
        break
    }
  }
  return html
}

function renderNode(node: PMNode): string {
  if (node.type === 'text') return renderMarks(node.text || '', node.marks)
  const inner = (node.content || []).map(renderNode).join('')
  switch (node.type) {
    case 'paragraph':
      return `<p>${inner || '<br>'}</p>`
    case 'heading': {
      const level = Math.min(3, Math.max(1, Number(node.attrs?.level) || 1))
      return `<h${level}>${inner}</h${level}>`
    }
    case 'bulletList':
      return `<ul>${inner}</ul>`
    case 'orderedList':
      return `<ol>${inner}</ol>`
    case 'listItem':
      return `<li>${inner}</li>`
    case 'blockquote':
      return `<blockquote>${inner}</blockquote>`
    case 'codeBlock':
      return `<pre><code>${inner}</code></pre>`
    case 'hardBreak':
      return '<br>'
    default:
      return inner
  }
}

/** 把 Tiptap doc 渲染成消毒后的 HTML 字符串。 */
export function tiptapToSafeHtml(doc: TiptapDoc | null | undefined): string {
  if (!doc || !Array.isArray((doc as PMNode).content)) return ''
  const raw = (doc as PMNode).content!.map(renderNode).join('')
  return DOMPurify.sanitize(raw, { ALLOWED_TAGS, ALLOWED_ATTR, ALLOWED_URI_REGEXP: /^https?:\/\//i })
}
