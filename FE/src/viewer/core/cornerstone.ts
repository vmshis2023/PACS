import { init as coreInit } from '@cornerstonejs/core';
import { init as toolsInit } from '@cornerstonejs/tools';
import * as dicomImageLoader from '@cornerstonejs/dicom-image-loader';

let initPromise: Promise<void> | null = null;

/**
 * Khởi tạo Cornerstone3D một lần cho cả app:
 * - core: rendering engine, cache, metadata.
 * - tools: bộ công cụ tương tác.
 * - dicom-image-loader: đăng ký loader `wadouri`/`wadors` + web worker giải nén
 *   (JPEG/JPEG2000/JPEG-LS...) chạy ngoài luồng UI.
 *
 * Ở mockup này loader `wadouri` đọc thẳng file local (qua fileManager), chưa cần API.
 */
export function initCornerstone(): Promise<void> {
  if (initPromise) return initPromise;

  initPromise = (async () => {
    await coreInit();
    toolsInit();
    await dicomImageLoader.init({
      // chừa 1 core cho UI; worker lo decode nên cuộn/nạp không khựng.
      maxWebWorkers: Math.max(1, (navigator.hardwareConcurrency ?? 4) - 1),
    });
  })();

  return initPromise;
}

export { dicomImageLoader };
