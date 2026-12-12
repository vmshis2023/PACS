import { useState } from 'react'

interface Props {
  onPick: (rows: number, cols: number) => void
  rows?: number
  cols?: number
}

/** Lưới chọn số dòng x cột khi chèn bảng (rê chuột rồi bấm), giống Word. */
export const TableGridPicker = ({ onPick, rows = 8, cols = 8 }: Props) => {
  const [hover, setHover] = useState<[number, number]>([0, 0])
  return (
    <div>
      <div className="rte-grid" onMouseLeave={() => setHover([0, 0])}>
        {Array.from({ length: rows * cols }, (_, i) => {
          const r = Math.floor(i / cols) + 1
          const c = (i % cols) + 1
          const on = r <= hover[0] && c <= hover[1]
          return <div key={i} className={`rte-grid__cell${on ? ' rte-grid__cell--on' : ''}`} onMouseEnter={() => setHover([r, c])} onClick={() => onPick(r, c)} />
        })}
      </div>
      <div style={{ marginTop: 6, textAlign: 'center', fontSize: 12 }}>{hover[0] ? `${hover[0]} dòng x ${hover[1]} cột` : 'Chọn kích thước bảng'}</div>
    </div>
  )
}
