import { useRef } from 'react'
import { Button, Dropdown, Popover, Select, Tooltip } from 'antd'
import {
  AlignCenterOutlined, AlignLeftOutlined, AlignRightOutlined, BoldOutlined, ClearOutlined, CodeOutlined, DeleteColumnOutlined, DeleteOutlined,
  DeleteRowOutlined, FontColorsOutlined, FullscreenExitOutlined, FullscreenOutlined, HighlightOutlined, InsertRowAboveOutlined, InsertRowBelowOutlined,
  InsertRowLeftOutlined, InsertRowRightOutlined, ItalicOutlined, MenuOutlined, MergeCellsOutlined, OrderedListOutlined, PictureOutlined, RedoOutlined,
  SplitCellsOutlined, StrikethroughOutlined, TableOutlined, UnderlineOutlined, UndoOutlined, UnorderedListOutlined,
} from '@ant-design/icons'
import type { Editor } from '@tiptap/react'
import { useEditorState } from '@tiptap/react'
import { FONT_FAMILY_OPTIONS, FONT_SIZE_OPTIONS } from './extensions'
import { TableGridPicker } from './TableGridPicker'

interface Props {
  editor: Editor
  sourceMode: boolean
  fullscreen: boolean
  onToggleSource: () => void
  onToggleFullscreen: () => void
}

const Btn = ({ title, icon, active, disabled, onClick }: { title: string; icon: React.ReactNode; active?: boolean; disabled?: boolean; onClick: () => void }) => (
  <Tooltip title={title}>
    <Button size="small" type={active ? 'primary' : 'text'} ghost={active} icon={icon} disabled={disabled} onMouseDown={(e) => e.preventDefault()} onClick={onClick} />
  </Tooltip>
)

export const Toolbar = ({ editor, sourceMode, fullscreen, onToggleSource, onToggleFullscreen }: Props) => {
  const fileRef = useRef<HTMLInputElement>(null)
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive('bold'), italic: e.isActive('italic'), underline: e.isActive('underline'), strike: e.isActive('strike'),
      bullet: e.isActive('bulletList'), ordered: e.isActive('orderedList'),
      left: e.isActive({ textAlign: 'left' }), center: e.isActive({ textAlign: 'center' }), right: e.isActive({ textAlign: 'right' }), justify: e.isActive({ textAlign: 'justify' }),
      inTable: e.isActive('table'), canUndo: e.can().undo(), canRedo: e.can().redo(),
      font: (e.getAttributes('textStyle').fontFamily as string | undefined) ?? '', size: (e.getAttributes('textStyle').fontSize as string | undefined) ?? '',
      color: (e.getAttributes('textStyle').color as string | undefined) ?? '#000000',
      heading: e.isActive('heading', { level: 1 }) ? '1' : e.isActive('heading', { level: 2 }) ? '2' : e.isActive('heading', { level: 3 }) ? '3' : '0',
    }),
  })
  const chain = () => editor.chain().focus()
  const disabled = sourceMode

  const insertImage = (file?: File) => {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => chain().setImage({ src: String(reader.result) }).run()
    reader.readAsDataURL(file)
  }

  const tableMenu = [
    { key: 'rowBefore', icon: <InsertRowAboveOutlined />, label: 'Thêm dòng phía trên', onClick: () => chain().addRowBefore().run() },
    { key: 'rowAfter', icon: <InsertRowBelowOutlined />, label: 'Thêm dòng phía dưới', onClick: () => chain().addRowAfter().run() },
    { key: 'colBefore', icon: <InsertRowLeftOutlined />, label: 'Thêm cột bên trái', onClick: () => chain().addColumnBefore().run() },
    { key: 'colAfter', icon: <InsertRowRightOutlined />, label: 'Thêm cột bên phải', onClick: () => chain().addColumnAfter().run() },
    { type: 'divider' as const },
    { key: 'delRow', icon: <DeleteRowOutlined />, label: 'Xoá dòng', onClick: () => chain().deleteRow().run() },
    { key: 'delCol', icon: <DeleteColumnOutlined />, label: 'Xoá cột', onClick: () => chain().deleteColumn().run() },
    { type: 'divider' as const },
    { key: 'merge', icon: <MergeCellsOutlined />, label: 'Gộp ô', onClick: () => chain().mergeCells().run() },
    { key: 'split', icon: <SplitCellsOutlined />, label: 'Tách ô', onClick: () => chain().splitCell().run() },
    { key: 'header', icon: <TableOutlined />, label: 'Bật/tắt dòng tiêu đề', onClick: () => chain().toggleHeaderRow().run() },
    { type: 'divider' as const },
    { key: 'delTable', icon: <DeleteOutlined />, danger: true, label: 'Xoá bảng', onClick: () => chain().deleteTable().run() },
  ]

  return (
    <div className="rte__toolbar">
      <Btn title="Hoàn tác" icon={<UndoOutlined />} disabled={disabled || !s.canUndo} onClick={() => chain().undo().run()} />
      <Btn title="Làm lại" icon={<RedoOutlined />} disabled={disabled || !s.canRedo} onClick={() => chain().redo().run()} />
      <span className="rte__sep" />
      <Select size="small" style={{ width: 130 }} disabled={disabled} value={s.font} options={FONT_FAMILY_OPTIONS}
        onChange={(v) => (v ? chain().setFontFamily(v).run() : chain().unsetFontFamily().run())} />
      <Select size="small" style={{ width: 72 }} disabled={disabled} value={s.size} options={FONT_SIZE_OPTIONS.map((v) => ({ value: v, label: v ? v.replace('px', '') : 'Cỡ' }))}
        onChange={(v) => (v ? chain().setFontSize(v).run() : chain().unsetFontSize().run())} />
      <Select size="small" style={{ width: 110 }} disabled={disabled} value={s.heading}
        options={[{ value: '0', label: 'Đoạn văn' }, { value: '1', label: 'Tiêu đề 1' }, { value: '2', label: 'Tiêu đề 2' }, { value: '3', label: 'Tiêu đề 3' }]}
        onChange={(v) => (v === '0' ? chain().setParagraph().run() : chain().setHeading({ level: Number(v) as 1 | 2 | 3 }).run())} />
      <span className="rte__sep" />
      <Btn title="Đậm" icon={<BoldOutlined />} active={s.bold} disabled={disabled} onClick={() => chain().toggleBold().run()} />
      <Btn title="Nghiêng" icon={<ItalicOutlined />} active={s.italic} disabled={disabled} onClick={() => chain().toggleItalic().run()} />
      <Btn title="Gạch chân" icon={<UnderlineOutlined />} active={s.underline} disabled={disabled} onClick={() => chain().toggleUnderline().run()} />
      <Btn title="Gạch ngang" icon={<StrikethroughOutlined />} active={s.strike} disabled={disabled} onClick={() => chain().toggleStrike().run()} />
      <Tooltip title="Màu chữ">
        <label style={{ display: 'inline-flex', alignItems: 'center', cursor: disabled ? 'not-allowed' : 'pointer', padding: '0 6px' }}>
          <FontColorsOutlined style={{ color: s.color }} />
          <input type="color" value={/^#[0-9a-f]{6}$/i.test(s.color) ? s.color : '#000000'} disabled={disabled}
            onChange={(e) => chain().setColor(e.target.value).run()} style={{ width: 0, height: 0, opacity: 0, position: 'absolute' }} />
        </label>
      </Tooltip>
      <Tooltip title="Tô nền chữ">
        <label style={{ display: 'inline-flex', alignItems: 'center', cursor: disabled ? 'not-allowed' : 'pointer', padding: '0 6px' }}>
          <HighlightOutlined />
          <input type="color" defaultValue="#ffff00" disabled={disabled}
            onChange={(e) => chain().setHighlight({ color: e.target.value }).run()} style={{ width: 0, height: 0, opacity: 0, position: 'absolute' }} />
        </label>
      </Tooltip>
      <Btn title="Xoá định dạng" icon={<ClearOutlined />} disabled={disabled} onClick={() => chain().unsetAllMarks().clearNodes().run()} />
      <span className="rte__sep" />
      <Btn title="Căn trái" icon={<AlignLeftOutlined />} active={s.left} disabled={disabled} onClick={() => chain().setTextAlign('left').run()} />
      <Btn title="Căn giữa" icon={<AlignCenterOutlined />} active={s.center} disabled={disabled} onClick={() => chain().setTextAlign('center').run()} />
      <Btn title="Căn phải" icon={<AlignRightOutlined />} active={s.right} disabled={disabled} onClick={() => chain().setTextAlign('right').run()} />
      <Btn title="Căn đều hai bên" icon={<MenuOutlined />} active={s.justify} disabled={disabled} onClick={() => chain().setTextAlign('justify').run()} />
      <span className="rte__sep" />
      <Btn title="Danh sách gạch đầu dòng" icon={<UnorderedListOutlined />} active={s.bullet} disabled={disabled} onClick={() => chain().toggleBulletList().run()} />
      <Btn title="Danh sách đánh số" icon={<OrderedListOutlined />} active={s.ordered} disabled={disabled} onClick={() => chain().toggleOrderedList().run()} />
      <span className="rte__sep" />
      <Popover trigger="click" placement="bottomLeft" content={<TableGridPicker onPick={(r, c) => chain().insertTable({ rows: r, cols: c, withHeaderRow: false }).run()} />}>
        <Tooltip title="Chèn bảng">
          <Button size="small" type="text" icon={<TableOutlined />} disabled={disabled} onMouseDown={(e) => e.preventDefault()} />
        </Tooltip>
      </Popover>
      <Dropdown trigger={['click']} disabled={disabled || !s.inTable} menu={{ items: tableMenu }}>
        <Button size="small" type="text" disabled={disabled || !s.inTable} onMouseDown={(e) => e.preventDefault()}>
          Thao tác bảng
        </Button>
      </Dropdown>
      <Btn title="Chèn ảnh" icon={<PictureOutlined />} disabled={disabled} onClick={() => fileRef.current?.click()} />
      <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { insertImage(e.target.files?.[0]); e.target.value = '' }} />
      <span className="rte__sep" />
      <Btn title="Xem/sửa mã HTML" icon={<CodeOutlined />} active={sourceMode} onClick={onToggleSource} />
      <Btn title={fullscreen ? 'Thu nhỏ' : 'Toàn màn hình'} icon={fullscreen ? <FullscreenExitOutlined /> : <FullscreenOutlined />} onClick={onToggleFullscreen} />
    </div>
  )
}
