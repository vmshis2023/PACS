/**
 * Ảnh không phải DICOM (jpg/png/bmp/gif/webp - kiểu ảnh VNA, ảnh chụp, ảnh nội soi ngoài...).
 * Cách làm: giải mã ảnh -> bọc thành file DICOM Secondary Capture RGB 8-bit (không nén) trong bộ nhớ,
 * rồi cho đi chung luồng DICOM sẵn có (loader wadouri, xem tag, thumbnail, zoom/đo... đều dùng lại).
 */

const IMAGE_EXT = /\.(jpe?g|png|bmp|gif|webp)$/i;

export function isPlainImage(file: File): boolean {
  return file.type.startsWith('image/') || IMAGE_EXT.test(file.name);
}

const enc = new TextEncoder();

/** Sinh UID duy nhất dạng 2.25.<số lớn>. */
function newUid(): string {
  const b = crypto.getRandomValues(new Uint8Array(16));
  let n = 0n;
  for (const x of b) n = (n << 8n) | BigInt(x);
  return `2.25.${n}`;
}

type Part = Uint8Array;

function u16(v: number): Part {
  return new Uint8Array([v & 0xff, (v >> 8) & 0xff]);
}
function u32(v: number): Part {
  return new Uint8Array([v & 0xff, (v >> 8) & 0xff, (v >> 16) & 0xff, (v >>> 24) & 0xff]);
}
function concat(parts: Part[]): Part {
  const out = new Uint8Array(parts.reduce((s, p) => s + p.length, 0));
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}

/** Phần tử explicit VR little endian. */
function el(group: number, elem: number, vr: string, value: Part): Part {
  const pad = value.length % 2;
  const v = pad ? concat([value, new Uint8Array([vr === 'UI' ? 0 : 0x20])]) : value;
  const head = concat([u16(group), u16(elem), enc.encode(vr)]);
  const long = vr === 'OB' || vr === 'OW' || vr === 'UN' || vr === 'UT';
  return concat(long ? [head, u16(0), u32(v.length), v] : [head, u16(v.length), v]);
}
const str = (g: number, e: number, vr: string, s: string) => el(g, e, vr, enc.encode(s));
const us = (g: number, e: number, v: number) => el(g, e, 'US', u16(v));

async function decode(file: File): Promise<{ w: number; h: number; rgb: Uint8Array }> {
  const bmp = await createImageBitmap(file);
  const canvas = document.createElement('canvas');
  canvas.width = bmp.width;
  canvas.height = bmp.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Không tạo được canvas');
  ctx.drawImage(bmp, 0, 0);
  const { data } = ctx.getImageData(0, 0, bmp.width, bmp.height);
  const rgb = new Uint8Array(bmp.width * bmp.height * 3);
  for (let i = 0, j = 0; i < data.length; i += 4, j += 3) {
    rgb[j] = data[i];
    rgb[j + 1] = data[i + 1];
    rgb[j + 2] = data[i + 2];
  }
  const out = { w: bmp.width, h: bmp.height, rgb };
  bmp.close();
  return out;
}

export interface ImageGroupMeta {
  patientName: string;
  patientId: string;
  description: string;
}

/** Chuyển các ảnh thường thành các file DICOM (cùng 1 study + 1 series, theo thứ tự tên file). */
export async function imagesToDicomFiles(files: File[], meta: ImageGroupMeta): Promise<File[]> {
  const sorted = [...files].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
  const studyUid = newUid();
  const seriesUid = newUid();
  const now = new Date();
  const date = now.toISOString().slice(0, 10).replace(/-/g, '');
  const out: File[] = [];

  for (let i = 0; i < sorted.length; i++) {
    const f = sorted[i];
    let img;
    try {
      img = await decode(f);
    } catch {
      continue; // không giải mã được -> bỏ qua
    }
    const sopUid = newUid();
    const sopClass = '1.2.840.10008.5.1.4.1.1.7'; // Secondary Capture

    const body = concat([
      str(0x0008, 0x0016, 'UI', sopClass),
      str(0x0008, 0x0018, 'UI', sopUid),
      str(0x0008, 0x0020, 'DA', date),
      str(0x0008, 0x0060, 'CS', 'OT'),
      str(0x0008, 0x1030, 'LO', meta.description),
      str(0x0008, 0x103e, 'LO', meta.description),
      str(0x0010, 0x0010, 'PN', meta.patientName),
      str(0x0010, 0x0020, 'LO', meta.patientId),
      str(0x0020, 0x000d, 'UI', studyUid),
      str(0x0020, 0x000e, 'UI', seriesUid),
      str(0x0020, 0x0011, 'IS', '9000'),
      str(0x0020, 0x0013, 'IS', String(i + 1)),
      us(0x0028, 0x0002, 3),
      str(0x0028, 0x0004, 'CS', 'RGB'),
      us(0x0028, 0x0006, 0),
      us(0x0028, 0x0010, img.h),
      us(0x0028, 0x0011, img.w),
      us(0x0028, 0x0100, 8),
      us(0x0028, 0x0101, 8),
      us(0x0028, 0x0102, 7),
      us(0x0028, 0x0103, 0),
      el(0x7fe0, 0x0010, 'OB', img.rgb),
    ]);

    const tsUid = '1.2.840.10008.1.2.1'; // Explicit VR Little Endian
    const metaBody = concat([
      el(0x0002, 0x0001, 'OB', new Uint8Array([0, 1])),
      str(0x0002, 0x0002, 'UI', sopClass),
      str(0x0002, 0x0003, 'UI', sopUid),
      str(0x0002, 0x0010, 'UI', tsUid),
      str(0x0002, 0x0012, 'UI', '1.2.826.0.1.3680043.8.498.1'),
    ]);
    const metaGroup = concat([el(0x0002, 0x0000, 'UL', u32(metaBody.length)), metaBody]);

    const dicom = concat([new Uint8Array(128), enc.encode('DICM'), metaGroup, body]);
    // Uint8Array -> Blob: ép kiểu buffer để tương thích TS DOM typings.
    out.push(new File([dicom as BlobPart], `${f.name.replace(/\.[^.]+$/, '')}.dcm`, { type: 'application/dicom' }));
  }
  return out;
}
