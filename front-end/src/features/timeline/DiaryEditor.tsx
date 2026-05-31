/* Tiptap 富文本编辑器（产品文档 3.6）。正文存 content(JSON) + content_text(纯文本)。
   纯 SPA 客户端渲染，无 SSR 水合问题。工具条用设计稿 .rt-bar/.rt-btn 样式。 */
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import type { TiptapDoc } from '@/lib/types'

interface DiaryEditorProps {
  placeholder?: string
  onChange: (json: TiptapDoc, text: string) => void
}

export function DiaryEditor({ placeholder, onChange }: DiaryEditorProps) {
  const editor = useEditor({
    extensions: [StarterKit],
    editorProps: {
      attributes: { class: 'textarea tiptap-content', 'data-placeholder': placeholder ?? '' },
    },
    onUpdate: ({ editor }) => onChange(editor.getJSON() as TiptapDoc, editor.getText()),
  })

  if (!editor) return null

  const btn = (active: boolean, label: string, title: string, action: () => void, style?: React.CSSProperties) => (
    <button
      type="button"
      className="rt-btn"
      title={title}
      style={{ ...style, color: active ? 'var(--primary)' : undefined }}
      onMouseDown={(e) => {
        e.preventDefault()
        action()
      }}
    >
      {label}
    </button>
  )

  return (
    <div>
      <div className="rt-bar">
        {btn(editor.isActive('bold'), 'B', '加粗', () => editor.chain().focus().toggleBold().run(), { fontWeight: 800 })}
        {btn(editor.isActive('italic'), 'i', '斜体', () => editor.chain().focus().toggleItalic().run(), {
          fontStyle: 'italic',
        })}
        {btn(editor.isActive('bulletList'), '≔', '列表', () => editor.chain().focus().toggleBulletList().run())}
        {btn(editor.isActive('heading', { level: 2 }), 'H', '标题', () =>
          editor.chain().focus().toggleHeading({ level: 2 }).run(),
        )}
      </div>
      <EditorContent editor={editor} />
    </div>
  )
}
