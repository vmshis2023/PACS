/** Nạp ca chụp từ BE PACS: lấy cây series/ảnh rồi tải từng file .dcm về dạng File để đưa vào viewer. */

const API_URL = (import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:5290';
/** Origin của app Web được phép gửi token/ca chụp sang viewer qua postMessage. */
const WEB_ORIGINS = ((import.meta.env.VITE_WEB_ORIGINS as string | undefined) ?? 'http://localhost:5174').split(',');

export interface OpenStudyMessage {
  type: 'pacs-open-study';
  studyId: number;
  token: string;
}

interface ViewerImage { sopUid: string; imageNumber: number; numberOfFrames: number }
interface ViewerSeries { seriesUid: string; images: ViewerImage[] }
interface ViewerStudy { studyUid: string; patientName: string; series: ViewerSeries[] }

const auth = (token: string) => ({ headers: { Authorization: `Bearer ${token}` } });

async function fetchJson<T>(path: string, token: string): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, auth(token));
  if (!res.ok) {
    let msg = `Lỗi ${res.status}`;
    try { msg = ((await res.json()) as { title?: string }).title ?? msg; } catch { /* không phải JSON */ }
    throw new Error(msg);
  }
  return ((await res.json()) as { data: T }).data;
}

/** Tải toàn bộ ảnh của ca chụp (song song có giới hạn). onProgress(đã tải, tổng). */
export async function loadStudyFiles(
  studyId: number,
  token: string,
  onProgress?: (done: number, total: number) => void,
): Promise<File[]> {
  const study = await fetchJson<ViewerStudy>(`/api/studies/${studyId}/viewer`, token);
  const images = study.series.flatMap((s) => s.images);
  const files: File[] = new Array(images.length);
  let next = 0;
  let done = 0;
  const worker = async () => {
    while (next < images.length) {
      const i = next++;
      const res = await fetch(`${API_URL}/api/images/${encodeURIComponent(images[i].sopUid)}/file`, auth(token));
      if (!res.ok) throw new Error(`Không tải được ảnh ${images[i].sopUid} (${res.status})`);
      files[i] = new File([await res.blob()], `${images[i].sopUid}.dcm`, { type: 'application/dicom' });
      onProgress?.(++done, images.length);
    }
  };
  await Promise.all(Array.from({ length: Math.min(4, images.length) }, worker));
  return files;
}

/**
 * Viewer mở bằng window.open từ app Web: báo "sẵn sàng" cho opener rồi chờ lệnh mở ca chụp.
 * Token đi qua postMessage (đúng origin) chứ không để trên URL.
 */
export function listenForOpenStudy(onOpen: (m: OpenStudyMessage) => void): () => void {
  const handler = (e: MessageEvent) => {
    if (!WEB_ORIGINS.includes(e.origin)) return;
    const m = e.data as OpenStudyMessage;
    if (m?.type === 'pacs-open-study' && typeof m.token === 'string' && Number.isInteger(m.studyId)) onOpen(m);
  };
  window.addEventListener('message', handler);
  window.opener?.postMessage({ type: 'pacs-viewer-ready' }, '*');
  return () => window.removeEventListener('message', handler);
}
