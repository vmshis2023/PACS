import { env } from '@/core/config/env'

/** Chú thích (không bắt buộc) cho một ảnh nền AnhNen_* theo tên file. */
export interface ChuThichAnhNen {
  file: string
  tieuDe?: string
  moTa?: string
}

export interface Hotline {
  /** Nhãn hiển thị, vd "Hotline CSKH" */
  nhan: string
  so: string
  /** Tô nổi bật (vd đường dây chăm sóc khách hàng) */
  noiBat?: boolean
}

export type MangXaHoi = 'facebook' | 'instagram' | 'tiktok' | 'youtube' | 'zalo'

/**
 * Thông tin đơn vị, đọc lúc chạy từ public/assets/config/thong-tin-don-vi.json
 * → bệnh viện tự sửa file rồi F5, không cần build lại.
 */
export interface ThongTinDonVi {
  tenDonViCapTren?: string
  tenDonVi?: string
  khauHieu?: string
  tenUngDung: string
  moTaDangNhap?: string
  diaChi?: string
  email?: string
  emailHoTro?: string
  website?: string
  coVanChuyenMon?: string
  thoiGianLamViec: string[]
  hotline: Hotline[]
  mangXaHoi: Partial<Record<MangXaHoi, string>>
  huongDanHoTro?: string
  banQuyen?: string
  /** Màu nhận diện thương hiệu (hex), dùng cho chân trang chuyển màu */
  mauThuongHieu: { tu: string; den: string }
  anhNen: ChuThichAnhNen[]
}

/** Màu mặc định: đỏ thương hiệu Bệnh viện Sài Gòn */
export const MAU_THUONG_HIEU_MAC_DINH = { tu: '#E5484D', den: '#A3262B' }

const BASE = import.meta.env.BASE_URL

export const ASSET_URL = {
  config: `${BASE}assets/config/thong-tin-don-vi.json`,
  logo: `${BASE}assets/images/Logo.png`,
}

const anhNenUrl = (name: string) => `${BASE}assets/images/${encodeURIComponent(name)}`

/**
 * Danh sách ảnh nền AnhNen_* (mọi đuôi ảnh, không giới hạn số lượng).
 * - Chạy dev: vite.config.ts quét FE/public/assets/images.
 * - Bản build: hỏi API quét thư mục assets/images THẬT trên server lúc chạy → mỗi đơn vị chỉ cần chép ảnh
 *   của mình vào, không phụ thuộc ảnh có trên máy build. API lỗi thì dùng tạm danh sách lúc build.
 */
export const taiDanhSachAnhNen = async (): Promise<string[]> => {
  if (import.meta.env.DEV) return __ANH_NEN__.map(anhNenUrl)
  try {
    const res = await fetch(`${env.apiBaseUrl}/giao-dien/anh-nen`, { cache: 'no-store' })
    if (res.ok) {
      const ds: unknown = await res.json()
      if (Array.isArray(ds)) return ds.filter((x): x is string => typeof x === 'string' && x.trim() !== '').map(anhNenUrl)
    }
  } catch {
    // mất kết nối API → dùng danh sách lúc build bên dưới
  }
  return __ANH_NEN__.map(anhNenUrl)
}

export const THONG_TIN_MAC_DINH: ThongTinDonVi = {
  tenUngDung: env.appTitle,
  moTaDangNhap: 'Đăng nhập để xem hình ảnh chẩn đoán',
  thoiGianLamViec: [],
  hotline: [],
  mangXaHoi: {},
  mauThuongHieu: MAU_THUONG_HIEU_MAC_DINH,
  anhNen: [],
}

/** Chỉ nhận mã màu hex (#RGB / #RRGGBB) để không chèn được CSS lạ qua file cấu hình */
const hex = (v: unknown) => {
  const s = str(v)
  return s && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(s) ? s : undefined
}

const MANG_XA_HOI: MangXaHoi[] = ['facebook', 'instagram', 'tiktok', 'youtube', 'zalo']

const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : undefined)
const arr = (v: unknown) => (Array.isArray(v) ? (v as unknown[]) : [])
/** Chỉ nhận link http(s) để không chèn được javascript:... qua file cấu hình */
const url = (v: unknown) => {
  const s = str(v)
  return s && /^https?:\/\//i.test(s) ? s : undefined
}

/** Đọc file cấu hình; lỗi hoặc thiếu trường thì dùng giá trị mặc định, không làm hỏng trang. */
export const loadThongTinDonVi = async (): Promise<ThongTinDonVi> => {
  try {
    // no-cache: luôn hỏi lại máy chủ để thấy ngay nội dung vừa sửa
    const res = await fetch(ASSET_URL.config, { cache: 'no-cache' })
    if (!res.ok) return THONG_TIN_MAC_DINH
    const j = (await res.json()) as Record<string, unknown>

    const hotline: Hotline[] = arr(j.hotline)
      .map((h) => h as Record<string, unknown>)
      .filter((h) => str(h?.so))
      .map((h) => ({ nhan: str(h.nhan) ?? 'Hotline', so: str(h.so)!, noiBat: h.noiBat === true }))
    // Tương thích bản cấu hình cũ: dienThoai / duongDayNong
    if (!hotline.length) {
      if (str(j.dienThoai)) hotline.push({ nhan: 'Điện thoại', so: str(j.dienThoai)! })
      if (str(j.duongDayNong)) hotline.push({ nhan: 'Đường dây nóng', so: str(j.duongDayNong)!, noiBat: true })
    }

    const mxh = (j.mangXaHoi ?? {}) as Record<string, unknown>
    const mangXaHoi = Object.fromEntries(
      MANG_XA_HOI.map((k) => [k, url(mxh[k])] as const).filter(([, v]) => v),
    ) as ThongTinDonVi['mangXaHoi']

    return {
      tenDonViCapTren: str(j.tenDonViCapTren),
      tenDonVi: str(j.tenDonVi),
      khauHieu: str(j.khauHieu),
      tenUngDung: str(j.tenUngDung) ?? THONG_TIN_MAC_DINH.tenUngDung,
      moTaDangNhap: str(j.moTaDangNhap) ?? THONG_TIN_MAC_DINH.moTaDangNhap,
      diaChi: str(j.diaChi),
      email: str(j.email),
      emailHoTro: str(j.emailHoTro),
      website: str(j.website),
      coVanChuyenMon: str(j.coVanChuyenMon),
      thoiGianLamViec: arr(j.thoiGianLamViec).map(str).filter((x): x is string => Boolean(x)),
      hotline,
      mangXaHoi,
      huongDanHoTro: str(j.huongDanHoTro),
      banQuyen: str(j.banQuyen),
      mauThuongHieu: {
        tu: hex((j.mauThuongHieu as Record<string, unknown> | undefined)?.tu) ?? MAU_THUONG_HIEU_MAC_DINH.tu,
        den: hex((j.mauThuongHieu as Record<string, unknown> | undefined)?.den) ?? MAU_THUONG_HIEU_MAC_DINH.den,
      },
      anhNen: arr(j.anhNen)
        .map((x) => x as Record<string, unknown>)
        .filter((x) => str(x?.file))
        .map((x) => ({ file: str(x.file)!, tieuDe: str(x.tieuDe), moTa: str(x.moTa) })),
    }
  } catch {
    return THONG_TIN_MAC_DINH
  }
}
