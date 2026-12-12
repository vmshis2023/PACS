import type { ReactNode } from 'react'
import type { MangXaHoi } from '@/core/config/thongTinDonVi'
import { useThongTinDonVi } from '@/presentation/providers/ThongTinDonViContext'
import {
  ClockIcon,
  FacebookIcon,
  GlobeIcon,
  HeadsetIcon,
  InstagramIcon,
  LifeBuoyIcon,
  MailIcon,
  MapPinIcon,
  PhoneIcon,
  StethoscopeIcon,
  TikTokIcon,
  YouTubeIcon,
  ZaloIcon,
} from './ContactIcons'
import { DonViLogo } from './DonViLogo'
import './ThongTinLienHe.css'

/** "033.758.6226" → "tel:0337586226". Số mẫu còn chữ "x" thì không tạo link gọi. */
const telHref = (so: string) => (!/x/i.test(so) && /\d{3,}/.test(so) ? `tel:${so.replace(/[^\d+]/g, '')}` : undefined)
const webHref = (w: string) => (/^https?:\/\//i.test(w) ? w : `https://${w}`)

const MXH: { key: MangXaHoi; label: string; icon: ReactNode }[] = [
  { key: 'facebook', label: 'Facebook', icon: <FacebookIcon /> },
  { key: 'instagram', label: 'Instagram', icon: <InstagramIcon /> },
  { key: 'tiktok', label: 'TikTok', icon: <TikTokIcon /> },
  { key: 'youtube', label: 'YouTube', icon: <YouTubeIcon /> },
  { key: 'zalo', label: 'Zalo', icon: <ZaloIcon /> },
]

interface Row {
  key: string
  icon: ReactNode
  label: string
  value: string
  href?: string
  external?: boolean
}

const InfoRow = ({ r }: { r: Row }) => (
  <li className="lh-row">
    <span className="lh-bubble" aria-hidden>
      {r.icon}
    </span>
    <span className="lh-row__text">
      <span className="lh-row__label">{r.label}</span>
      {r.href ? (
        <a href={r.href} target={r.external ? '_blank' : undefined} rel={r.external ? 'noopener noreferrer' : undefined}>
          {r.value}
        </a>
      ) : (
        <span className="lh-row__value">{r.value}</span>
      )}
    </span>
  </li>
)

/**
 * Thông tin liên hệ đơn vị (thong-tin-don-vi.json); mục trống thì ẩn.
 * - compact: trang đăng nhập
 * - full: chân trang sau đăng nhập, 3 cột (Thông tin chung / Thời gian làm việc / Liên hệ)
 */
export const ThongTinLienHe = ({ variant = 'compact', className }: { variant?: 'compact' | 'full'; className?: string }) => {
  const dv = useThongTinDonVi()

  const rows = [
    dv.diaChi && { key: 'dc', icon: <MapPinIcon />, label: 'Địa chỉ', value: dv.diaChi },
    dv.email && { key: 'em', icon: <MailIcon />, label: 'Email', value: dv.email, href: `mailto:${dv.email}` },
    dv.emailHoTro && { key: 'ht', icon: <LifeBuoyIcon />, label: 'Hỗ trợ', value: dv.emailHoTro, href: `mailto:${dv.emailHoTro}` },
    dv.website && { key: 'web', icon: <GlobeIcon />, label: 'Website', value: dv.website, href: webHref(dv.website), external: true },
    dv.coVanChuyenMon && { key: 'cv', icon: <StethoscopeIcon />, label: 'Cố vấn chuyên môn', value: dv.coVanChuyenMon },
  ].filter(Boolean) as Row[]

  const hotlines = dv.hotline.length > 0 && (
    <div className="lh-hotlines">
      {dv.hotline.map((h) => {
        const href = telHref(h.so)
        const inner = (
          <>
            <span className="lh-hotline__icon" aria-hidden>
              {h.noiBat ? <HeadsetIcon /> : <PhoneIcon />}
            </span>
            <span className="lh-hotline__text">
              <span className="lh-hotline__label">{h.nhan}</span>
              <span className="lh-hotline__number">{h.so}</span>
            </span>
          </>
        )
        return href ? (
          <a key={h.so} href={href} className={`lh-hotline ${h.noiBat ? 'is-hot' : ''}`} aria-label={`Gọi ${h.nhan} ${h.so}`}>
            {inner}
          </a>
        ) : (
          <div key={h.so} className={`lh-hotline ${h.noiBat ? 'is-hot' : ''}`}>
            {inner}
          </div>
        )
      })}
    </div>
  )

  const socials = MXH.filter((m) => dv.mangXaHoi[m.key])
  const firstPhone = dv.hotline.map((h) => telHref(h.so)).find(Boolean)
  // Nút gọi điện tròn chỉ đi kèm hàng mạng xã hội; không có mạng xã hội nào thì ẩn (hotline đã có nút gọi)
  const socialRow = socials.length > 0 && (
    <div className="lh-socials">
      {socials.map((m) => (
        <a key={m.key} href={dv.mangXaHoi[m.key]} target="_blank" rel="noopener noreferrer" className="lh-social" aria-label={m.label} title={m.label}>
          {m.icon}
        </a>
      ))}
      {variant === 'full' && firstPhone && (
        <a href={firstPhone} className="lh-social" aria-label="Gọi điện" title="Gọi điện">
          <PhoneIcon />
        </a>
      )}
    </div>
  )

  if (variant === 'compact') {
    if (!rows.length && !dv.hotline.length && !socials.length) return null
    return (
      <div className={`lh lh--compact ${className ?? ''}`}>
        {hotlines}
        {rows.length > 0 && (
          <ul className="lh-list" aria-label="Thông tin liên hệ">
            {rows.map((r) => (
              <InfoRow key={r.key} r={r} />
            ))}
          </ul>
        )}
        {socialRow}
      </div>
    )
  }

  return (
    <div className={`lh lh--full ${className ?? ''}`}>
      {/* Logo ngang đã có tên bệnh viện + khẩu hiệu; đặt trên khung trắng để logo màu không chìm vào nền đỏ */}
      <div className="lh-brand">
        <span className="lh-brand__card">
          <DonViLogo height={56} />
        </span>
      </div>

      <div className="lh-cols">
        {rows.length > 0 && (
          <section>
            <h3 className="lh-heading">Thông tin chung</h3>
            <ul className="lh-list">
              {rows.map((r) => (
                <InfoRow key={r.key} r={r} />
              ))}
            </ul>
          </section>
        )}

        {dv.thoiGianLamViec.length > 0 && (
          <section>
            <h3 className="lh-heading">Thời gian làm việc</h3>
            <ul className="lh-list">
              {dv.thoiGianLamViec.map((t) => (
                <li key={t} className="lh-row">
                  <span className="lh-bubble" aria-hidden>
                    <ClockIcon />
                  </span>
                  <span className="lh-row__value">{t}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {(dv.hotline.length > 0 || socialRow) && (
          <section>
            <h3 className="lh-heading">Liên hệ</h3>
            {hotlines}
            {socialRow}
          </section>
        )}
      </div>
    </div>
  )
}
