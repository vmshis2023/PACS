// Cấu hình phím tắt: định nghĩa action, phím mặc định, chuẩn hoá phím và lưu localStorage.

export type HotkeyAction =
  | 'tool:WindowLevel'
  | 'tool:Zoom'
  | 'tool:Pan'
  | 'tool:Magnify'
  | 'tool:PlanarRotate'
  | 'tool:Length'
  | 'tool:Angle'
  | 'tool:RectangleROI'
  | 'tool:EllipticalROI'
  | 'tool:Probe'
  | 'invert'
  | 'flipH'
  | 'flipV'
  | 'rotate90'
  | 'fit'
  | 'reset'
  | 'deleteSelected'
  | 'clear'
  | 'cine'
  | 'sync'
  | 'refLines'
  | 'overlay'
  | 'tags'
  | 'fullscreen'
  | 'nextImage'
  | 'prevImage'
  | 'firstImage'
  | 'lastImage'
  | 'layout1x1'
  | 'layout2x2'
  | 'preferences';

export interface HotkeyDef {
  action: HotkeyAction;
  label: string;
  defaultKey: string;
  group: 'tool' | 'action' | 'nav';
}

/** Chỉ gồm các tính năng đã có trong app (không bịa 3D/ref-line...). */
export const HOTKEY_DEFS: HotkeyDef[] = [
  { action: 'tool:WindowLevel', label: 'Sáng / Tối (W/L)', defaultKey: 'W', group: 'tool' },
  { action: 'tool:Zoom', label: 'Zoom', defaultKey: 'Z', group: 'tool' },
  { action: 'tool:Pan', label: 'Di chuyển (Pan)', defaultKey: 'P', group: 'tool' },
  { action: 'tool:Magnify', label: 'Kính lúp', defaultKey: 'M', group: 'tool' },
  { action: 'tool:PlanarRotate', label: 'Xoay tự do', defaultKey: 'O', group: 'tool' },
  { action: 'tool:Length', label: 'Thước kẻ (đo dài)', defaultKey: 'L', group: 'tool' },
  { action: 'tool:Angle', label: 'Đo góc', defaultKey: 'A', group: 'tool' },
  { action: 'tool:RectangleROI', label: 'ROI chữ nhật', defaultKey: 'B', group: 'tool' },
  { action: 'tool:EllipticalROI', label: 'ROI elip', defaultKey: 'E', group: 'tool' },
  { action: 'tool:Probe', label: 'Điểm đo (HU)', defaultKey: 'U', group: 'tool' },

  { action: 'invert', label: 'Đảo màu', defaultKey: 'I', group: 'action' },
  { action: 'flipH', label: 'Lật ngang', defaultKey: 'H', group: 'action' },
  { action: 'flipV', label: 'Lật dọc', defaultKey: 'V', group: 'action' },
  { action: 'rotate90', label: 'Xoay 90°', defaultKey: 'R', group: 'action' },
  { action: 'fit', label: 'Vừa khung', defaultKey: '=', group: 'action' },
  { action: 'reset', label: 'Reset', defaultKey: 'Space', group: 'action' },
  { action: 'deleteSelected', label: 'Xoá phép đo đang chọn', defaultKey: 'Delete', group: 'action' },
  { action: 'clear', label: 'Xoá tất cả phép đo', defaultKey: 'Shift+Delete', group: 'action' },
  { action: 'cine', label: 'Cine', defaultKey: 'C', group: 'action' },
  { action: 'sync', label: 'Đồng bộ các ô', defaultKey: 'Y', group: 'action' },
  { action: 'refLines', label: 'Đường tham chiếu', defaultKey: 'X', group: 'action' },
  { action: 'overlay', label: 'Hiện/ẩn thông tin 4 góc', defaultKey: 'T', group: 'action' },
  { action: 'tags', label: 'DICOM tags', defaultKey: 'G', group: 'action' },
  { action: 'fullscreen', label: 'Toàn màn hình', defaultKey: 'F', group: 'action' },

  { action: 'nextImage', label: 'Ảnh sau', defaultKey: 'ArrowDown', group: 'nav' },
  { action: 'prevImage', label: 'Ảnh trước', defaultKey: 'ArrowUp', group: 'nav' },
  { action: 'firstImage', label: 'Ảnh đầu', defaultKey: 'Home', group: 'nav' },
  { action: 'lastImage', label: 'Ảnh cuối', defaultKey: 'End', group: 'nav' },
  { action: 'layout1x1', label: 'Bố cục 1×1', defaultKey: '1', group: 'nav' },
  { action: 'layout2x2', label: 'Bố cục 2×2', defaultKey: '2', group: 'nav' },
  { action: 'preferences', label: 'Tùy chọn', defaultKey: 'Ctrl+,', group: 'nav' },
];

export type HotkeyMap = Record<HotkeyAction, string>;

export const DEFAULT_HOTKEYS: HotkeyMap = Object.fromEntries(
  HOTKEY_DEFS.map((d) => [d.action, d.defaultKey]),
) as HotkeyMap;

/** Chuẩn hoá một KeyboardEvent thành chuỗi phím, vd 'W', 'Ctrl+,', 'ArrowDown', 'Space'. */
export function eventToHotkey(e: KeyboardEvent): string {
  if (['Control', 'Alt', 'Shift', 'Meta'].includes(e.key)) return '';
  const parts: string[] = [];
  if (e.ctrlKey) parts.push('Ctrl');
  if (e.altKey) parts.push('Alt');
  if (e.shiftKey) parts.push('Shift');
  let key = e.key;
  if (key === ' ') key = 'Space';
  else if (key.length === 1) key = key.toUpperCase();
  parts.push(key);
  return parts.join('+');
}

const STORAGE_KEY = 'pacs.hotkeys';

export function loadHotkeys(): HotkeyMap {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_HOTKEYS };
    const saved = JSON.parse(raw) as Partial<HotkeyMap>;
    return { ...DEFAULT_HOTKEYS, ...saved };
  } catch {
    return { ...DEFAULT_HOTKEYS };
  }
}

let onSaved: ((map: HotkeyMap) => void) | null = null;
/** Được gọi mỗi khi lưu phím tắt, để đẩy lên BE. */
export const onHotkeysSaved = (fn: ((map: HotkeyMap) => void) | null) => {
  onSaved = fn;
};
export const hasLocalHotkeys = () => localStorage.getItem(STORAGE_KEY) !== null;

export function saveHotkeys(map: HotkeyMap, remote = true) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch {
    /* localStorage bị chặn -> bỏ qua */
  }
  if (remote) onSaved?.(map);
}

/** Map ngược phím -> action để handler toàn cục tra nhanh. */
export function buildReverseMap(map: HotkeyMap): Record<string, HotkeyAction> {
  const rev: Record<string, HotkeyAction> = {};
  for (const action of Object.keys(map) as HotkeyAction[]) {
    const key = map[action];
    if (key) rev[key] = action;
  }
  return rev;
}
