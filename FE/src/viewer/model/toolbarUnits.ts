/** Các nút trên thanh công cụ mà người dùng có thể gom nhóm. Thứ tự ở đây là thứ tự hiển thị mặc định. */
export interface ToolbarUnitDef {
  id: string;
  /** Tên hiển thị trong màn hình Tùy chọn. */
  label: string;
  /** Nút luôn hiện ở cuối thanh, không gom nhóm, không bị đẩy vào menu "...". */
  pinned?: boolean;
}

export const TOOLBAR_UNITS: ToolbarUnitDef[] = [
  { id: 'Pointer', label: 'Con trỏ' },
  { id: 'WindowLevel', label: 'Sáng tối / tương phản (W/L)' },
  { id: 'Zoom', label: 'Phóng to / thu nhỏ' },
  { id: 'Pan', label: 'Kéo ảnh' },
  { id: 'Magnify', label: 'Kính lúp' },
  { id: 'PlanarRotate', label: 'Xoay tự do' },
  { id: 'Length', label: 'Đo chiều dài' },
  { id: 'Angle', label: 'Đo góc' },
  { id: 'RectangleROI', label: 'ROI chữ nhật' },
  { id: 'EllipticalROI', label: 'ROI elip' },
  { id: 'Probe', label: 'Điểm đo' },
  { id: 'DeleteSelected', label: 'Xoá phép đo đang chọn' },
  { id: 'ClearAll', label: 'Xoá tất cả phép đo' },
  { id: 'Invert', label: 'Đảo màu' },
  { id: 'FlipH', label: 'Lật ngang' },
  { id: 'FlipV', label: 'Lật dọc' },
  { id: 'Rotate90', label: 'Xoay 90°' },
  { id: 'Reset', label: 'Về mặc định' },
  { id: 'Layout', label: 'Bố cục' },
  { id: 'Sync', label: 'Đồng bộ các ô' },
  { id: 'RefLines', label: 'Đường tham chiếu' },
  { id: 'Cine', label: 'Cine' },
  { id: 'Overlay', label: 'Thông tin 4 góc ảnh' },
  { id: 'Mask', label: 'Ẩn thông tin người bệnh' },
  { id: 'Tags', label: 'Thông tin DICOM (tag)' },
  { id: 'Download', label: 'Tải xuống' },
  { id: 'Print', label: 'In ảnh' },
  { id: 'Fullscreen', label: 'Toàn màn hình' },
  { id: 'Settings', label: 'Tùy chọn', pinned: true },
  { id: 'Open', label: 'Mở thư mục / file', pinned: true },
];

export interface ToolbarGroup {
  id: string;
  name: string;
  /** id icon trong toolbarIcons (mặc định Appstore). */
  icon?: string;
}

/** Cấu hình thanh công cụ cá nhân: nhóm do người dùng đặt tên; nút không có trong placement thì hiện độc lập. */
export interface ToolbarConfig {
  groups: ToolbarGroup[];
  /** id nút -> id nhóm chứa nút đó. */
  placement: Record<string, string>;
}

export const DEFAULT_TOOLBAR: ToolbarConfig = {
  groups: [{ id: 'measure', name: 'Measurement', icon: 'c:Length' }],
  placement: { RectangleROI: 'measure', EllipticalROI: 'measure', Probe: 'measure' },
};
