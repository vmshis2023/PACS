import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { taiDanhSachAnhNen } from '@/core/config/thongTinDonVi'
import { DonViLogo } from '@/presentation/components/DonViLogo'
import { useThongTinDonVi } from '@/presentation/providers/ThongTinDonViContext'
import '../hero-transition.css'

/** Các hiệu ứng chuyển ảnh (giống TOBOard), dùng lần lượt mỗi lần chuyển. */
const HIEU_UNG = [
  'fade', 'push', 'wipe', 'split', 'reveal', 'random-bars', 'iris', 'uncover', 'cover',
  'flash', 'fall-over', 'drape', 'curtains', 'peel', 'page', 'dissolve', 'checkerboard',
  'blinds', 'clock', 'ripple', 'swirl', 'flip', 'cube', 'doors', 'comb', 'zoom',
  'pan', 'rotate', 'window', 'orbit', 'fly-through',
] as const
type HieuUng = (typeof HIEU_UNG)[number]

/** Hiệu ứng cắt ảnh thành ô: [số cột, số hàng] */
const HIEU_UNG_O: Partial<Record<HieuUng, readonly [number, number]>> = {
  'random-bars': [14, 1],
  curtains: [2, 1],
  dissolve: [6, 4],
  checkerboard: [6, 4],
  blinds: [1, 10],
  doors: [2, 1],
  comb: [1, 10],
}

const THOI_GIAN_MOI_ANH = 6000

const AnhDangVao = ({ src, effect, onDone }: { src: string; effect: HieuUng; onDone: () => void }) => {
  const grid = HIEU_UNG_O[effect]
  return (
    <div
      className={`auth-hero__layer login-hero-incoming login-hero-${effect} ${grid ? 'login-hero-tiled' : ''}`}
      onAnimationEnd={(e) => {
        if (e.target === e.currentTarget && !e.nativeEvent.pseudoElement) onDone()
      }}
    >
      {grid ? (
        Array.from({ length: grid[0] * grid[1] }, (_, i) => {
          const [cols, rows] = grid
          const col = i % cols
          const row = Math.floor(i / cols)
          const stagger = effect === 'checkerboard' ? ((row + col) % 2) * 5 : (i * 11) % 13
          const style = {
            '--top': `${(row * 100) / rows}%`,
            '--right': `${((cols - col - 1) * 100) / cols}%`,
            '--bottom': `${((rows - row - 1) * 100) / rows}%`,
            '--left': `${(col * 100) / cols}%`,
            '--half-width': `${50 / cols}%`,
            '--half-height': `${50 / rows}%`,
            '--delay': `${stagger * 22}ms`,
            '--direction': (row + col) % 2 === 0 ? -1 : 1,
          } as CSSProperties
          return <img key={i} src={src} alt="" className="auth-hero__img login-hero-tile" style={style} draggable={false} />
        })
      ) : (
        <img src={src} alt="" className="auth-hero__img" draggable={false} />
      )}
    </div>
  )
}

/**
 * Khối ảnh nền bên trái trang đăng nhập (ẩn trên màn hình nhỏ). Ảnh = mọi file assets/images/AnhNen_* có trên
 * server (quét lúc chạy, mọi đuôi ảnh, không giới hạn số lượng); ảnh nào không tải được thì tự bỏ qua.
 */
export const AuthShowcase = () => {
  const donVi = useThongTinDonVi()
  /** null = đang tải danh sách */
  const [dsAnh, setDsAnh] = useState<string[] | null>(null)
  const [index, setIndex] = useState(0)
  const [effectIndex, setEffectIndex] = useState(0)
  const [loaded, setLoaded] = useState(false)
  const [paused, setPaused] = useState(false)
  const [incoming, setIncoming] = useState<{ index: number; effect: HieuUng } | null>(null)

  useEffect(() => {
    let conDung = true
    void taiDanhSachAnhNen().then((ds) => conDung && setDsAnh(ds))
    return () => {
      conDung = false
    }
  }, [])

  /** Ảnh lỗi (thiếu file, hỏng...) → bỏ khỏi danh sách, chiếu tiếp ảnh khác */
  const boAnh = (src: string) => {
    setDsAnh((ds) => ds?.filter((x) => x !== src) ?? ds)
    setIndex(0)
    setIncoming(null)
    setLoaded(false)
  }

  const chuThich = useMemo(() => {
    const map = new Map(donVi.anhNen.map((x) => [x.file.toLowerCase(), x]))
    return (src: string) => map.get(decodeURIComponent(src.split('/').pop() ?? '').toLowerCase())
  }, [donVi.anhNen])

  /** Tải trước ảnh đích rồi mới chạy hiệu ứng (tránh nháy trắng). */
  const chuyenDen = (next: number) => {
    if (!dsAnh || incoming || next === index) return
    const src = dsAnh[next]
    const img = new Image()
    img.onload = () => {
      setIncoming({ index: next, effect: HIEU_UNG[effectIndex] })
      setEffectIndex((i) => (i + 1) % HIEU_UNG.length)
    }
    img.onerror = () => boAnh(src)
    img.src = src
  }

  useEffect(() => {
    if (!dsAnh || !loaded || incoming || paused || dsAnh.length < 2) return
    const timer = window.setTimeout(() => chuyenDen((index + 1) % dsAnh.length), THOI_GIAN_MOI_ANH)
    return () => window.clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, incoming, paused, index])

  // Đang hỏi danh sách ảnh: giữ khung trống (tránh nháy logo rồi mới ra ảnh)
  if (!dsAnh) return <section className="auth-showcase" aria-label="Giới thiệu" />

  // Không có ảnh AnhNen_* nào → hiện logo + tên đơn vị thay cho ảnh
  if (!dsAnh.length)
    return (
      <section className="auth-showcase" aria-label="Giới thiệu">
        <div className="auth-showcase__inner auth-showcase__inner--brand">
          <DonViLogo height={84} />
          {donVi.tenDonVi && <h2>{donVi.tenDonVi}</h2>}
          <p>{donVi.tenUngDung}</p>
        </div>
      </section>
    )

  const dangHien = incoming?.index ?? index
  const ct = chuThich(dsAnh[dangHien])

  return (
    <section
      className="auth-showcase"
      aria-roledescription="carousel"
      aria-label="Giới thiệu"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="auth-showcase__inner">
        <div className="auth-hero">
          <img
            src={dsAnh[index]}
            alt=""
            className={`auth-hero__img ${incoming ? `login-hero-outgoing login-hero-outgoing-${incoming.effect}` : ''}`}
            draggable={false}
            fetchPriority="high"
            onLoad={() => setLoaded(true)}
            onError={() => boAnh(dsAnh[index])}
          />
          {incoming && (
            <AnhDangVao
              src={dsAnh[incoming.index]}
              effect={incoming.effect}
              onDone={() => {
                setIndex(incoming.index)
                setIncoming(null)
              }}
            />
          )}
        </div>

        {(ct?.tieuDe || ct?.moTa) && (
          <div className="auth-showcase__caption" aria-live="polite">
            {ct.tieuDe && <h2>{ct.tieuDe}</h2>}
            {ct.moTa && <p>{ct.moTa}</p>}
          </div>
        )}

        {dsAnh.length > 1 && (
          <div className="auth-showcase__dots">
            {dsAnh.map((src, i) => (
              <button
                key={src}
                type="button"
                className={i === dangHien ? 'is-active' : undefined}
                aria-label={`Ảnh ${i + 1}`}
                aria-current={i === dangHien}
                onClick={() => chuyenDen(i)}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
