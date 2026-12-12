import dicomParser from 'dicom-parser';
import { dicomImageLoader } from '../core/cornerstone';

/** Một "instance" đã phân giải: 1 ảnh (hoặc 1 frame của ảnh multi-frame) + metadata định vị. */
export interface ParsedInstance {
  imageId: string;
  studyInstanceUID: string;
  seriesInstanceUID: string;
  seriesNumber: number;
  instanceNumber: number;
  modality: string;
  seriesDescription: string;
  protocolName: string;
  studyDescription: string;
  patientName: string;
  patientId: string;
  numberOfFrames: number;
}

// DICOM tags (dicom-parser dùng dạng 'xGGGGEEEE', chữ thường).
const TAG = {
  studyUID: 'x0020000d',
  seriesUID: 'x0020000e',
  seriesNumber: 'x00200011',
  instanceNumber: 'x00200013',
  modality: 'x00080060',
  seriesDescription: 'x0008103e',
  protocolName: 'x00181030',
  studyDescription: 'x00081030',
  patientName: 'x00100010',
  patientId: 'x00100020',
  numberOfFrames: 'x00280008',
} as const;

/** imageId gốc (bỏ ?frame=) -> File, để sau này đọc lại toàn bộ tag DICOM. */
const fileByImageId = new Map<string, File>();

/** Lấy File tương ứng một imageId (kể cả imageId có ?frame=N). Null nếu không có. */
export function getDicomFileForImageId(imageId: string): File | null {
  const base = imageId.split('?')[0];
  return fileByImageId.get(base) ?? null;
}

function readInt(ds: dicomParser.DataSet, tag: string, fallback = 0): number {
  const raw = ds.string(tag);
  if (!raw) return fallback;
  const n = parseInt(raw, 10);
  return Number.isFinite(n) ? n : fallback;
}

/**
 * Đọc nhanh metadata định vị của từng file (dừng trước Pixel Data cho nhẹ),
 * đồng thời đăng ký file vào fileManager của loader để lấy imageId `dicomfile:`.
 * File không phải DICOM (vd thumbnail .jpg) sẽ bị bỏ qua.
 */
/** Đọc phần header của file (không đọc pixel): thử lát nhỏ trước, thiếu thì mở rộng dần. */
async function parseHeader(file: File): Promise<dicomParser.DataSet> {
  for (const size of [64 * 1024, 1024 * 1024]) {
    if (file.size <= size) break;
    try {
      const buf = new Uint8Array(await file.slice(0, size).arrayBuffer());
      return dicomParser.parseDicom(buf, { untilTag: 'x7fe00010' });
    } catch {
      /* header dài hơn lát đọc -> thử lát lớn hơn */
    }
  }
  const buf = new Uint8Array(await file.arrayBuffer());
  return dicomParser.parseDicom(buf, { untilTag: 'x7fe00010' });
}

const PARSE_CONCURRENCY = 8;
const BATCH_EVERY = 24;

export async function parseDicomFiles(
  files: File[],
  onProgress?: (done: number, total: number) => void,
  /** Gọi định kỳ với toàn bộ instance đã đọc được -> UI hiện thumbnail dần, không phải đợi hết. */
  onBatch?: (instances: ParsedInstance[]) => void,
): Promise<ParsedInstance[]> {
  const result: ParsedInstance[] = [];
  let next = 0;
  let done = 0;

  const parseOne = async (i: number) => {
    const file = files[i];
    try {
      const ds = await parseHeader(file);

      const baseImageId: string = dicomImageLoader.wadouri.fileManager.add(file);
      fileByImageId.set(baseImageId, file);
      const numberOfFrames = readInt(ds, TAG.numberOfFrames, 1) || 1;

      const common = {
        studyInstanceUID: ds.string(TAG.studyUID) || 'UNKNOWN_STUDY',
        seriesInstanceUID: ds.string(TAG.seriesUID) || 'UNKNOWN_SERIES',
        seriesNumber: readInt(ds, TAG.seriesNumber, 0),
        modality: ds.string(TAG.modality) || '',
        seriesDescription: ds.string(TAG.seriesDescription) || '',
        protocolName: ds.string(TAG.protocolName) || '',
        studyDescription: ds.string(TAG.studyDescription) || '',
        patientName: (ds.string(TAG.patientName) || '').replace(/\^/g, ' ').trim(),
        patientId: (ds.string(TAG.patientId) || '').trim(),
        numberOfFrames,
      };

      if (numberOfFrames > 1) {
        // multi-frame (US/XA...): mỗi frame là 1 ảnh trong stack.
        for (let f = 0; f < numberOfFrames; f++) {
          result.push({
            ...common,
            imageId: `${baseImageId}?frame=${f}`,
            instanceNumber: f + 1,
          });
        }
      } else {
        result.push({
          ...common,
          imageId: baseImageId,
          instanceNumber: readInt(ds, TAG.instanceNumber, i + 1),
        });
      }
    } catch {
      // không phải DICOM hợp lệ -> bỏ qua.
    }
    done++;
    onProgress?.(done, files.length);
    if (onBatch && done % BATCH_EVERY === 0 && done < files.length) onBatch(result.slice());
  };

  const worker = async () => {
    while (next < files.length) await parseOne(next++);
  };
  await Promise.all(Array.from({ length: Math.min(PARSE_CONCURRENCY, files.length) }, worker));

  return result;
}
