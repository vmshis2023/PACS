import { createContext, useContext } from 'react'
import { THONG_TIN_MAC_DINH, type ThongTinDonVi } from '@/core/config/thongTinDonVi'

export const ThongTinDonViContext = createContext<ThongTinDonVi>(THONG_TIN_MAC_DINH)

/** Thông tin đơn vị (tên BV, liên hệ, hỗ trợ...) từ thong-tin-don-vi.json. */
export const useThongTinDonVi = () => useContext(ThongTinDonViContext)
