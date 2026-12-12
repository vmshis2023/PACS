import { DEFAULT_TOOLBAR, type ToolbarConfig } from './toolbarUnits';
import { DEFAULT_LAYOUT_CONFIG, type DefaultLayoutConfig } from './layout';

/** Các mục đồng bộ giữa các ô (người dùng tick chọn, lưu cá nhân hoá). */
export interface SyncOptions {
  /** Sáng tối - tương phản (W/L) */
  voi: boolean;
  zoom: boolean;
  /** Kéo (pan) */
  pan: boolean;
  /** Xoay + lật */
  rotate: boolean;
  /** Cuộn lát theo cùng vị trí giải phẫu giữa các series */
  scroll: boolean;
}

export const SYNC_ALL: SyncOptions = { voi: true, zoom: true, pan: true, rotate: true, scroll: true };
export const SYNC_NONE: SyncOptions = { voi: false, zoom: false, pan: false, rotate: false, scroll: false };
export const anySync = (o: SyncOptions) => o.voi || o.zoom || o.pan || o.rotate || o.scroll;

/**
 * Cấu hình viewer có thể cho người dùng/triển khai chỉnh.
 * Giữ ở 1 chỗ để sau này nạp từ localStorage / query / API dễ dàng.
 */
export interface ViewerConfig {
  /** Layout mặc định theo nhóm modality (XQ 1x1, CT/MR 2x2...). */
  defaultLayout: DefaultLayoutConfig;
  /** Màu mặc định cho phép đo/annotation (mặc định vàng). */
  annotationColor: string;
  /** Hiện thanh tiến trình nạp theo series. */
  showSeriesProgress: boolean;
  /** Các mục đồng bộ giữa ô đang bật. */
  sync: SyncOptions;
  /** Ngôn ngữ giao diện: 'vi' | 'en'. */
  language: string;
  /** Thả 1 ảnh vào ô đang có ảnh khác: hỏi trước khi thay. */
  confirmReplaceOnDrop: boolean;
  /** Tốc độ cine (ảnh/giây). */
  cineFps: number;
  /** Màu chữ thông tin ở 4 góc viewport. */
  overlayColor: string;
  /** Độ rộng thumbnail series (px). */
  thumbWidth: number;
  /** Hiện số series ở thẻ bệnh nhân. */
  showSeriesCount: boolean;
  /** Hiện mô tả series (vd CHEST PA) dưới thumbnail. */
  showSeriesDesc: boolean;
  /** Sau khi ngừng đổi kích thước cửa sổ bao lâu (ms) thì ảnh mới vẽ lại. */
  resizeDelayMs: number;
  /** Kích thước nút trên thanh công cụ (px, vuông). */
  toolbarButtonSize: number;
  /** Gom nhóm nút trên thanh công cụ. */
  toolbar: ToolbarConfig;
}

export const DEFAULT_CONFIG: ViewerConfig = {
  defaultLayout: DEFAULT_LAYOUT_CONFIG,
  annotationColor: '#ffff00', // vàng - mặc định, dễ nhìn trên nền đen/xám
  showSeriesProgress: true,
  sync: SYNC_ALL,
  language: 'vi',
  confirmReplaceOnDrop: true,
  cineFps: 20,
  overlayColor: '#e6e6e6',
  thumbWidth: 130,
  showSeriesCount: true,
  showSeriesDesc: true,
  resizeDelayMs: 200,
  toolbarButtonSize: 38,
  toolbar: DEFAULT_TOOLBAR,
};

const CONFIG_STORAGE_KEY = 'pacs.userConfig.v2';

/** Gộp cấu hình đã lưu (có thể thiếu trường) lên bản gốc. */
export function mergeConfig(base: ViewerConfig, saved: Partial<ViewerConfig>): ViewerConfig {
  return {
    ...base,
    ...saved,
    defaultLayout: { ...base.defaultLayout, ...saved.defaultLayout },
    sync: { ...base.sync, ...saved.sync },
    toolbar: saved.toolbar ?? structuredClone(base.toolbar),
  };
}

/** Mặc định cấp hệ thống do quản trị đặt (nạp từ BE sau khi đăng nhập). */
let systemDefaults: Partial<ViewerConfig> | null = null;
export const setSystemDefaults = (p: Partial<ViewerConfig> | null) => {
  systemDefaults = p;
};
export const getSystemDefaults = () => systemDefaults;

/** Cấu hình gốc = mặc định trong code, chồng mặc định hệ thống. Cấu hình cá nhân chồng lên bản này. */
export function baseConfig(): ViewerConfig {
  return mergeConfig(structuredClone(DEFAULT_CONFIG), systemDefaults ?? {});
}

export const hasLocalConfig = () => localStorage.getItem(CONFIG_STORAGE_KEY) !== null;

/** Đọc cấu hình cá nhân từ localStorage (bản lưu đệm; bản chính ở BE). Thiếu trường nào thì dùng cấu hình gốc. */
export function loadConfig(): ViewerConfig {
  try {
    const raw = localStorage.getItem(CONFIG_STORAGE_KEY);
    if (!raw) return baseConfig();
    return mergeConfig(baseConfig(), JSON.parse(raw) as Partial<ViewerConfig>);
  } catch {
    return baseConfig();
  }
}

/** Được gọi mỗi khi lưu cấu hình, để đẩy lên BE (đăng ký ở DicomViewerPage). */
let onSaved: ((cfg: ViewerConfig) => void) | null = null;
export const onConfigSaved = (fn: ((cfg: ViewerConfig) => void) | null) => {
  onSaved = fn;
};

export function saveConfig(cfg: ViewerConfig, remote = true) {
  try {
    localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(cfg));
  } catch {
    /* localStorage bị chặn -> bỏ qua */
  }
  if (remote) onSaved?.(cfg);
}

/** '#rrggbb' -> 'rgb(r, g, b)' cho annotation style của Cornerstone. */
export function hexToRgb(hex: string): string {
  const m = hex.replace('#', '');
  const full = m.length === 3 ? m.split('').map((c) => c + c).join('') : m;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgb(${r}, ${g}, ${b})`;
}
