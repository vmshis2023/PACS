import { Color } from '@tiptap/extension-color'
import { Highlight } from '@tiptap/extension-highlight'
import { Image as TiptapImage } from '@tiptap/extension-image'
import Placeholder from '@tiptap/extension-placeholder'
import { Table } from '@tiptap/extension-table'
import { TableCell } from '@tiptap/extension-table-cell'
import { TableHeader } from '@tiptap/extension-table-header'
import { TableRow } from '@tiptap/extension-table-row'
import { TextAlign } from '@tiptap/extension-text-align'
import { TextStyle } from '@tiptap/extension-text-style'
import StarterKit from '@tiptap/starter-kit'
import { FontFamily } from './font-family'
import { FontSize } from './font-size'

/**
 * Bộ extension của trình soạn thảo (rút gọn từ EMRClient: bỏ các vùng riêng của bệnh án điện tử).
 * StarterKit v3 đã gồm Underline và Link nên không thêm riêng.
 */
export const editorExtensions = (placeholder: string) => [
  Placeholder.configure({ placeholder, emptyEditorClass: 'is-editor-empty', emptyNodeClass: 'is-empty', showOnlyCurrent: true }),
  StarterKit,
  TextStyle,
  FontFamily.configure({ types: ['textStyle'] }),
  FontSize,
  Color.configure({ types: ['textStyle'] }),
  Highlight.configure({ multicolor: true }),
  TiptapImage.configure({ allowBase64: true }),
  TextAlign.configure({ types: ['heading', 'paragraph'] }),
  Table.configure({ resizable: true }),
  TableRow,
  TableHeader,
  TableCell,
]

export const FONT_FAMILY_OPTIONS = [
  { label: 'Mặc định', value: '' },
  { label: 'Arial', value: 'Arial, sans-serif' },
  { label: 'Times New Roman', value: '"Times New Roman", Times, serif' },
  { label: 'Tahoma', value: 'Tahoma, sans-serif' },
  { label: 'Georgia', value: 'Georgia, serif' },
  { label: 'Courier New', value: '"Courier New", Courier, monospace' },
]

export const FONT_SIZE_OPTIONS = ['', '10px', '11px', '12px', '13px', '14px', '16px', '18px', '20px', '24px', '28px', '32px']
