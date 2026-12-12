import { useEffect, useState } from 'react'
import { EditorContent, useEditor } from '@tiptap/react'
import { editorExtensions } from './extensions'
import { Toolbar } from './Toolbar'
import './RichTextEditor.css'

interface Props {
  value?: string
  onChange?: (html: string) => void
  placeholder?: string
  minHeight?: number
}

/** Bỏ style/class dính theo khi dán từ Word hoặc web, giữ cấu trúc (bảng, đậm, danh sách). */
const stripPasted = (html: string) => {
  const box = document.createElement('div')
  box.innerHTML = html
  box.querySelectorAll('[style]').forEach((el) => el.removeAttribute('style'))
  box.querySelectorAll('[class]').forEach((el) => el.removeAttribute('class'))
  return box.innerHTML
}

/**
 * Trình soạn thảo kiểu Word dựa trên TipTap (chuyển từ EMRClient, rút gọn, giao diện Ant Design).
 * Dùng được như control của Form: truyền value và onChange(html).
 */
export const RichTextEditor = ({ value = '', onChange, placeholder = 'Nhập nội dung tại đây...', minHeight = 220 }: Props) => {
  const [sourceMode, setSourceMode] = useState(false)
  const [fullscreen, setFullscreen] = useState(false)

  const editor = useEditor({
    extensions: editorExtensions(placeholder),
    content: value,
    editorProps: { transformPastedHTML: stripPasted },
    onUpdate: ({ editor: e }) => onChange?.(e.isEmpty ? '' : e.getHTML()),
  })

  // Đồng bộ khi giá trị đổi từ bên ngoài (mở form khác, đặt lại)
  useEffect(() => {
    if (editor && !editor.isDestroyed && value !== (editor.isEmpty ? '' : editor.getHTML())) editor.commands.setContent(value, { emitUpdate: false })
  }, [value, editor])

  useEffect(() => {
    if (!fullscreen) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setFullscreen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [fullscreen])

  if (!editor) return null

  return (
    <div className={`rte${fullscreen ? ' rte--fullscreen' : ''}`} style={{ ['--rte-min-height' as string]: `${minHeight}px` }}>
      <Toolbar editor={editor} sourceMode={sourceMode} fullscreen={fullscreen} onToggleSource={() => setSourceMode((v) => !v)} onToggleFullscreen={() => setFullscreen((v) => !v)} />
      {sourceMode ? (
        <textarea className="rte__source" spellCheck={false} value={value} onChange={(e) => onChange?.(e.target.value)} />
      ) : (
        <div className="rte__body" onClick={() => editor.chain().focus().run()}>
          <EditorContent editor={editor} />
        </div>
      )}
    </div>
  )
}
