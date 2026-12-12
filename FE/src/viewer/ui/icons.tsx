// Bộ icon SVG kiểu PACS cho các tool y khoa đặc thù (W/L, đo, ROI, probe, layout...).
// Dùng currentColor để ăn theo màu nút antd. Những tool generic (xoay, lật, fullscreen...)
// dùng icon antd ở Toolbar cho nhất quán với app Tra cứu KQ.

interface IconProps {
  size?: number;
}

function Svg({ children, size = 16 }: { children: React.ReactNode; size?: number }) {
  return (
    <span role="img" aria-hidden className="anticon">
      <svg viewBox="0 0 24 24" width={size === 16 ? '1em' : size} height={size === 16 ? '1em' : size}>
        {children}
      </svg>
    </span>
  );
}

const S = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

/** Con trỏ chuột (chỉ chọn/di, không tác động ảnh) */
export const IconCursor = (p: IconProps) => (
  <Svg {...p}>
    <path
      d="M5 2.5 L5 19 L9.2 15 L12 21 L14.4 20 L11.6 14.2 L17 14 Z"
      fill="currentColor"
      stroke="currentColor"
      strokeWidth={1}
      strokeLinejoin="round"
    />
  </Svg>
);

/** Window/Level (sáng/tối – tương phản): mặt trời toả tia, tâm nửa đậm gợi tương phản */
export const IconWindowLevel = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="4.5" fill="none" stroke="currentColor" strokeWidth={2} />
    <path d="M12 7.5a4.5 4.5 0 0 1 0 9z" fill="currentColor" />
    <path
      d="M12 1.6v2.4M12 20v2.4M1.6 12h2.4M20 12h2.4M4.5 4.5l1.7 1.7M17.8 17.8l1.7 1.7M19.5 4.5l-1.7 1.7M6.2 17.8l-1.7 1.7"
      {...S}
    />
  </Svg>
);

/** Đảo màu (âm/dương bản): tròn nửa đen nửa trắng ◐ */
export const IconInvert = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth={2} />
    <path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor" />
  </Svg>
);

/** Thước đo chiều dài: đoạn chéo 2 đầu mút */
export const IconLength = (p: IconProps) => (
  <Svg {...p}>
    <path d="M5 19 19 5" {...S} />
    <path d="M3 17l4 4M17 3l4 4" {...S} />
  </Svg>
);

/** Đo góc: ∠ có cung */
export const IconAngle = (p: IconProps) => (
  <Svg {...p}>
    <path d="M19 4 4 20h17" {...S} />
    <path d="M10 13.6a7 7 0 0 1 3.2 6.4" {...S} />
  </Svg>
);

/** ROI hình chữ nhật có chấm neo */
export const IconRectROI = (p: IconProps) => (
  <Svg {...p}>
    <rect x="4" y="6" width="16" height="12" rx="1" {...S} />
    <circle cx="4" cy="6" r="1.6" fill="currentColor" stroke="none" />
    <circle cx="20" cy="18" r="1.6" fill="currentColor" stroke="none" />
  </Svg>
);

/** ROI elip */
export const IconEllipseROI = (p: IconProps) => (
  <Svg {...p}>
    <ellipse cx="12" cy="12" rx="9" ry="6.5" {...S} />
    <circle cx="12" cy="5.5" r="1.5" fill="currentColor" stroke="none" />
  </Svg>
);

/** Probe: ngắm chữ thập đọc giá trị/HU */
export const IconProbe = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="7" {...S} />
    <path d="M12 2v4M12 18v4M2 12h4M18 12h4" {...S} />
    <circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none" />
  </Svg>
);

/** Kính lúp (loupe): thấu kính có vệt sáng + cán, khác icon Zoom (dấu +) */
export const IconMagnify = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="10" cy="10" r="6.5" {...S} />
    <path d="M7 8.2a3.6 3.6 0 0 1 2.6-1.8" {...S} strokeWidth={1.6} />
    <path d="M15 15 21 21" {...S} strokeWidth={3} />
  </Svg>
);

/** Pan (di chuyển ảnh) */
export const IconPan = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 2v20M2 12h20" {...S} />
    <path d="M12 2 9.5 5M12 2l2.5 3M12 22l-2.5-3M12 22l2.5-3M2 12l3-2.5M2 12l3 2.5M22 12l-3-2.5M22 12l-3 2.5" {...S} />
  </Svg>
);

/** Fit khung */
export const IconFit = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4 9V5a1 1 0 0 1 1-1h4M20 9V5a1 1 0 0 0-1-1h-4M4 15v4a1 1 0 0 0 1 1h4M20 15v4a1 1 0 0 1-1 1h-4" {...S} />
  </Svg>
);

/** Xoá phép đo: thùng rác */
export const IconClear = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" {...S} />
    <path d="M10 11v6M14 11v6" {...S} />
  </Svg>
);

/** Đường tham chiếu: mặt phẳng lát (hình bình hành) bị cắt bởi 1 mặt phẳng khác */
export const IconReferenceLines = (p: IconProps) => (
  <Svg {...p}>
    <path d="M3 15 6.5 6.5h14.5L17.5 15Z" {...S} />
    <path d="M12 3v18" {...S} strokeDasharray="3 2.4" />
    <circle cx="12" cy="10.7" r="1.8" fill="currentColor" stroke="none" />
    <path d="M5 20.5h14" {...S} />
  </Svg>
);

/** DICOM tag: thẻ tag */
export const IconTag = (p: IconProps) => (
  <Svg {...p}>
    <path d="M3 7a2 2 0 0 1 2-2h7l9 9-7 7-9-9V7z" {...S} />
    <circle cx="8" cy="10" r="1.6" fill="currentColor" stroke="none" />
  </Svg>
);

/** Bố cục lưới parametric: đúng cols × rows ô */
export const IconLayout = ({ cols, rows, size }: { cols: number; rows: number; size?: number }) => {
  const gap = cols > 2 || rows > 2 ? 1.5 : 2.5;
  const w = (20 - gap * (cols - 1)) / cols;
  const h = (20 - gap * (rows - 1)) / rows;
  const solid = Math.min(w, h) < 6;
  return (
    <Svg size={size}>
      {Array.from({ length: cols * rows }, (_, k) => (
        <rect
          key={k}
          x={2 + (k % cols) * (w + gap) + (solid ? 0 : 0.8)}
          y={2 + Math.floor(k / cols) * (h + gap) + (solid ? 0 : 0.8)}
          width={w - (solid ? 0 : 1.6)}
          height={h - (solid ? 0 : 1.6)}
          rx={solid ? 0.8 : 1.5}
          fill={solid ? 'currentColor' : 'none'}
          stroke={solid ? 'none' : 'currentColor'}
          strokeWidth={1.6}
        />
      ))}
    </Svg>
  );
};

/** Hiện/ẩn thông tin ở 4 góc viewport: khung có 4 chấm góc */
export const IconOverlay = (p: IconProps) => (
  <Svg {...p}>
    <rect x="3" y="4" width="18" height="16" rx="2" {...S} />
    <path d="M6.5 8h4M13.5 16h4" {...S} />
  </Svg>
);
