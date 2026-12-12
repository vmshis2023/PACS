import { useRef } from 'react'
import { App, Button } from 'antd'
import { UploadOutlined } from '@ant-design/icons'
import type { ImportResult } from '@/domain/entities'
import { parseCsv } from '@/presentation/utils/csv'

interface Props {
  /** Chuyển các dòng dữ liệu (đã bỏ dòng tiêu đề) thành lời gọi import. */
  onRows: (rows: string[][], header: string[]) => Promise<ImportResult>
}

/** Nút chọn tệp CSV, import rồi báo kết quả (dòng lỗi được liệt kê, dòng đúng vẫn được lưu). */
export const ImportButton = ({ onRows }: Props) => {
  const ref = useRef<HTMLInputElement>(null)
  const { message, modal } = App.useApp()

  const pick = async (file?: File) => {
    if (!file) return
    try {
      const table = parseCsv(await file.text())
      if (table.length < 2) return void message.warning('Tệp không có dòng dữ liệu')
      const r = await onRows(table.slice(1), table[0].map((h) => h.trim()))
      const summary = `Thêm mới ${r.created}, cập nhật ${r.updated}, lỗi ${r.errors.length}`
      if (r.errors.length === 0) message.success(summary)
      else
        modal.warning({
          title: summary,
          content: (
            <div style={{ maxHeight: 260, overflow: 'auto' }}>
              {r.errors.map((e) => (
                <div key={e.row}>
                  Dòng {e.row + 1}: {e.message}
                </div>
              ))}
            </div>
          ),
        })
    } catch (e) {
      message.error((e as Error).message)
    }
  }

  return (
    <>
      <Button icon={<UploadOutlined />} onClick={() => ref.current?.click()}>
        Import
      </Button>
      <input ref={ref} type="file" accept=".csv,text/csv" style={{ display: "none" }} onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = '' }} />
    </>
  )
}
