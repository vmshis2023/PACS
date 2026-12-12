import { imageLoader } from '@cornerstonejs/core';

export interface SeriesProgress {
  done: number;
  total: number;
}

// Mỗi series chỉ nạp 1 lần; nạp xong ảnh nằm trong cache của Cornerstone (RAM) -> cuộn lát mượt.
const started = new Map<string, Promise<void>>();

// Tiến trình nằm ngoài React state: cập nhật liên tục KHÔNG làm render lại cả trang
// (render cả trang ~100ms/lần -> giật + tranh CPU với việc giải mã ảnh).
// Chỉ SeriesPanel đăng ký (useSyncExternalStore), tối đa ~8 lần/giây.
let snapshot: Record<string, SeriesProgress> = {};
const live: Record<string, SeriesProgress> = {};
const listeners = new Set<() => void>();
let notifyTimer = 0;

function scheduleNotify(immediate = false) {
  if (notifyTimer && !immediate) return;
  window.clearTimeout(notifyTimer);
  notifyTimer = window.setTimeout(() => {
    notifyTimer = 0;
    snapshot = { ...live };
    listeners.forEach((fn) => fn());
  }, immediate ? 0 : 120);
}

export const subscribeProgress = (fn: () => void) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
export const getProgressSnapshot = () => snapshot;

const CONCURRENCY = 4;

/**
 * Nạp trước toàn bộ ảnh của series vào cache (decode ở worker), báo tiến trình qua onProgress.
 * Gọi lại cho series đã/đang nạp sẽ không nạp lại (trả cùng promise).
 */
export function prefetchSeries(
  seriesUID: string,
  imageIds: string[],
): Promise<void> {
  // khoá gồm số ảnh: series được thêm ảnh (thả thêm file) thì nạp lại phần mới
  const key = `${seriesUID}:${imageIds.length}`;
  const existing = started.get(key);
  if (existing) return existing;

  const total = imageIds.length;
  let done = 0;
  let next = 0;
  live[seriesUID] = { done, total };
  scheduleNotify(true);

  const worker = async () => {
    while (next < total) {
      const id = imageIds[next++];
      try {
        await imageLoader.loadAndCacheImage(id);
      } catch {
        /* ảnh lỗi -> bỏ qua, vẫn tính là đã xử lý để thanh tiến trình chạy hết */
      }
      done++;
      // giảm tần suất cập nhật UI khi series có hàng trăm ảnh
      live[seriesUID] = { done, total };
      scheduleNotify(done === total);
    }
  };

  const promise = Promise.all(Array.from({ length: Math.min(CONCURRENCY, total) }, worker)).then(() => undefined);
  started.set(key, promise);
  return promise;
}

/** Quên trạng thái nạp (gọi khi nạp thư mục/ca mới). */
export function resetSeriesLoader() {
  started.clear();
  for (const k of Object.keys(live)) delete live[k];
  scheduleNotify(true);
}
