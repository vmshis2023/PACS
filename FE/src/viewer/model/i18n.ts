/**
 * i18n nhẹ: khoá = câu tiếng Việt gốc, bảng EN là bản dịch. Thiếu bản dịch thì giữ nguyên tiếng Việt.
 * Ngôn ngữ hiện tại do trang gọi setLanguage() mỗi lần render, nên mọi component con tự đổi theo.
 */
export type Language = 'vi' | 'en';

let current: Language = 'vi';

export const setLanguage = (l: string) => {
  current = l === 'en' ? 'en' : 'vi';
};
export const getLanguage = () => current;

const EN: Record<string, string> = {
  // Toolbar - công cụ
  'Con trỏ (chỉ chọn, không tác động ảnh)': 'Pointer (select only, does not change the image)',
  'Sáng tối / tương phản (W/L)': 'Brightness / contrast (W/L)',
  'Phóng to / thu nhỏ': 'Zoom in / out',
  'Kéo ảnh': 'Pan',
  'Kính lúp': 'Magnifier',
  'Xoay tự do (kéo chuột)': 'Free rotate (drag)',
  'Đo chiều dài': 'Length',
  'Đo góc': 'Angle',
  'ROI chữ nhật': 'Rectangle ROI',
  'ROI elip': 'Ellipse ROI',
  'Điểm đo (HU / giá trị)': 'Probe (HU / value)',
  // Toolbar - khác
  'Đồng bộ sáng tối - tương phản': 'Sync brightness / contrast',
  'Đồng bộ zoom': 'Sync zoom',
  'Đồng bộ xoay': 'Sync rotation',
  'Đồng bộ kéo thả': 'Sync pan',
  'Đồng bộ cuộn ảnh (theo vị trí lát)': 'Sync scrolling (by slice position)',
  'Đồng bộ tất': 'Sync all',
  'Hủy đồng bộ tất': 'Unsync all',
  'Đồng bộ giữa các ô': 'Sync between cells',
  'Đồng bộ các ô': 'Sync cells',
  'Đường tham chiếu giữa các series': 'Reference lines between series',
  'Bố cục': 'Layout',
  'Bố cục (layout)': 'Layout',
  'Mở thư mục': 'Open folder',
  'Chọn file': 'Choose files',
  'Nạp ảnh DICOM từ máy': 'Load DICOM images from this computer',
  'Đảo màu (âm bản)': 'Invert',
  'Hiện/ẩn thông tin 4 góc ảnh': 'Show/hide corner information',
  'Hiện thông tin người bệnh': 'Show patient information',
  'Ẩn thông tin người bệnh (*****)': 'Hide patient information (*****)',
  'Các file này đã có trong danh sách hoặc không phải DICOM.': 'These files are already loaded or are not DICOM.',
  'Thay ảnh đang xem?': 'Replace the current image?',
  'Ô này đang xem một series khác. Thay bằng ảnh vừa thả?': 'This cell is showing another series. Replace it with the dropped image?',
  'Thay': 'Replace',
  'Giữ nguyên': 'Keep',
  'Thả file / thư mục DICOM vào đây': 'Drop DICOM files / folders here',
  'Hỏi trước khi thay ảnh đang xem khi kéo-thả ảnh vào ô': 'Ask before replacing the current image when dropping an image into a cell',
  'Tốc độ cine': 'Cine speed',
  'Cine: chạy/dừng và tốc độ': 'Cine: play/stop and speed',
  'ảnh/giây': 'fps',
  'Màu chữ thông tin ở 4 góc ảnh': 'Corner information text color',
  'Mặc định': 'Default',
  'Lật ngang': 'Flip horizontal',
  'Lật dọc': 'Flip vertical',
  'Xoá phép đo đang chọn (bấm vào phép đo để chọn)': 'Delete selected measurement (click a measurement to select)',
  'Xoá tất cả phép đo': 'Delete all measurements',
  'Dừng cine': 'Stop cine',
  'Chạy cine': 'Play cine',
  'Đảo chiều': 'Reverse',
  'Thông tin DICOM (tag)': 'DICOM information (tags)',
  'Toàn màn hình': 'Fullscreen',
  'Về mặc định (ô đang chọn)': 'Reset (selected cell)',
  'Tùy chọn (phím tắt)': 'Preferences (hotkeys)',
  'Ảnh đang xem (PNG)': 'Current image (PNG, as displayed)',
  'Ảnh đang xem (DICOM gốc)': 'Current image (original DICOM)',
  'Cả series (DICOM, .zip)': 'Whole series (DICOM, .zip)',
  'In ảnh đang chọn': 'Print selected image',
  // Trang / panel
  'Không tìm thấy file DICOM hợp lệ trong lựa chọn.': 'No valid DICOM file found in the selection.',
  'Bấm "Mở thư mục" hoặc "Chọn file" để nạp ảnh DICOM từ máy.': 'Click "Open folder" or "Choose files" to load DICOM images.',
  'Đang khởi tạo Cornerstone3D...': 'Initializing Cornerstone3D...',
  'Kéo series vào đây': 'Drop a series here',
  'Bấm để xem ở ô đang chọn, hoặc kéo-thả vào 1 ô': 'Click to view in the selected cell, or drag it into a cell',
  'Không rõ tên': 'Unknown name',
  // Tag modal
  'Lọc theo tag / tên / giá trị...': 'Filter by tag / name / value...',
  'Tên': 'Name',
  'Giá trị': 'Value',
  'Không tìm thấy file nguồn của ảnh này.': 'Source file of this image was not found.',
  // Preferences
  'Tùy chọn': 'Preferences',
  'Cá nhân': 'Personal',
  'Phím tắt': 'Hotkeys',
  'Cấu hình riêng cho bạn, lưu trên trình duyệt này.': 'Your own settings, stored in this browser.',
  'Phép đo': 'Measurements',
  'Màu phép đo mặc định': 'Default measurement color',
  'Mặc định (vàng)': 'Default (yellow)',
  'Hiện thanh tiến trình nạp ảnh theo series': 'Show per-series loading progress bar',
  'Bố cục mặc định khi mở ca': 'Default layout when opening a case',
  'X-quang / Siêu âm / Nội soi': 'X-ray / Ultrasound / Endoscopy',
  'Loại khác': 'Other',
  'Ngôn ngữ': 'Language',
  'Ngôn ngữ giao diện': 'Interface language',
  'Bấm vào ô phím rồi nhấn tổ hợp mong muốn (Esc để huỷ).': 'Click a key box, then press the desired combination (Esc to cancel).',
  'Phím bị trùng với chức năng khác': 'This key is used by another function',
  'Khôi phục mặc định': 'Restore defaults',
  'Huỷ': 'Cancel',
  'Lưu': 'Save',
  // Phím tắt
  'Sáng / Tối (W/L)': 'Brightness / contrast (W/L)',
  'Zoom': 'Zoom',
  'Di chuyển (Pan)': 'Pan',
  'Xoay tự do': 'Free rotate',
  'Thước kẻ (đo dài)': 'Ruler (length)',
  'Điểm đo (HU)': 'Probe (HU)',
  'Đảo màu': 'Invert',
  'Xoay 90°': 'Rotate 90°',
  'Vừa khung': 'Fit to window',
  'Xoá phép đo đang chọn': 'Delete selected measurement',
  'Đường tham chiếu': 'Reference lines',
  'Hiện/ẩn thông tin 4 góc': 'Show/hide corner info',
  'Ảnh sau': 'Next image',
  'Ảnh trước': 'Previous image',
  'Ảnh đầu': 'First image',
  'Ảnh cuối': 'Last image',
  'Bố cục 1×1': 'Layout 1×1',
  'Bố cục 2×2': 'Layout 2×2',
};

/** Dịch 1 câu tiếng Việt gốc theo ngôn ngữ hiện tại. */
export const t = (vi: string): string => (current === 'en' ? (EN[vi] ?? vi) : vi);

/** Câu có tham số: t2('Đã nạp {n} ảnh', {n: 5}). */
const EN_FMT: Record<string, string> = {
  'Đã nạp {n} ảnh / {s} series.': 'Loaded {n} images / {s} series.',
  'Lỗi khi đọc file DICOM: {e}': 'Failed to read DICOM file: {e}',
  'Đang đọc {d}/{t} file': 'Reading {d}/{t} files',
  'Đang nạp {d}/{t} ảnh': 'Loading {d}/{t} images',
  '{n} ảnh': '{n} images',
  '{d}/{t} ảnh': '{d}/{t} images',
  'Lát {i}/{n}': 'Slice {i}/{n}',
  '{n} series': '{n} series',
  'Lỗi đọc tag: {e}': 'Tag read error: {e}',
};
EN_FMT['Đã thêm {n} ảnh.'] = 'Added {n} images.';
EN_FMT['Đang nén {n} file...'] = 'Zipping {n} files...';
export const tf = (vi: string, vars: Record<string, string | number>): string => {
  const tpl = current === 'en' ? (EN_FMT[vi] ?? vi) : vi;
  return tpl.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ''));
};
