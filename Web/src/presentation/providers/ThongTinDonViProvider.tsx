import { useEffect, useState, type PropsWithChildren } from 'react'
import { ASSET_URL, THONG_TIN_MAC_DINH, loadThongTinDonVi, type ThongTinDonVi } from '@/core/config/thongTinDonVi'
import { ThongTinDonViContext } from './ThongTinDonViContext'

/**
 * Nạp thong-tin-don-vi.json một lần khi mở app; trong lúc chờ dùng giá trị mặc định.
 * Không dùng React Query vì đăng xuất sẽ xoá cache query.
 */
export const ThongTinDonViProvider = ({ children }: PropsWithChildren) => {
  const [value, setValue] = useState<ThongTinDonVi>(THONG_TIN_MAC_DINH)

  useEffect(() => {
    let active = true
    void loadThongTinDonVi().then((v) => active && setValue(v))
    return () => {
      active = false
    }
  }, [])

  // Tiêu đề tab theo đơn vị
  useEffect(() => {
    document.title = value.tenDonVi ? `${value.tenUngDung} - ${value.tenDonVi}` : value.tenUngDung
  }, [value.tenUngDung, value.tenDonVi])

  // Màu thương hiệu → biến CSS dùng cho chân trang
  useEffect(() => {
    const root = document.documentElement.style
    root.setProperty('--brand-from', value.mauThuongHieu.tu)
    root.setProperty('--brand-to', value.mauThuongHieu.den)
  }, [value.mauThuongHieu.tu, value.mauThuongHieu.den])

  // Favicon = Logo.png (nếu có file)
  useEffect(() => {
    const img = new Image()
    img.onload = () => {
      let link = document.querySelector<HTMLLinkElement>("link[rel~='icon']")
      if (!link) {
        link = document.createElement('link')
        link.rel = 'icon'
        document.head.appendChild(link)
      }
      link.type = 'image/png'
      link.href = ASSET_URL.logo
    }
    img.src = ASSET_URL.logo
  }, [])

  return <ThongTinDonViContext.Provider value={value}>{children}</ThongTinDonViContext.Provider>
}
