import { useState } from 'react'
import { MedicineBoxOutlined } from '@ant-design/icons'
import { ASSET_URL } from '@/core/config/thongTinDonVi'

interface Props {
  /** Chiều cao logo (px). Chiều rộng tự tính theo tỉ lệ ảnh → logo vuông hay logo ngang đều đúng. */
  height?: number
  /** Chiều rộng tối đa (px hoặc %), mặc định 100% khung chứa */
  maxWidth?: number | string
  className?: string
}

/** Logo đơn vị (assets/images/Logo.png); chưa có file thì hiện icon thay thế. */
export const DonViLogo = ({ height = 56, maxWidth = '100%', className }: Props) => {
  const [loi, setLoi] = useState(false)

  if (loi)
    return (
      <span
        className={className}
        style={{ display: 'inline-grid', placeItems: 'center', width: height, height, fontSize: height * 0.6, color: 'var(--app-primary)' }}
        aria-hidden
      >
        <MedicineBoxOutlined />
      </span>
    )

  return (
    <img
      src={ASSET_URL.logo}
      alt="Logo đơn vị"
      className={className}
      style={{ display: 'block', height, width: 'auto', maxWidth, objectFit: 'contain' }}
      onError={() => setLoi(true)}
      draggable={false}
    />
  )
}
