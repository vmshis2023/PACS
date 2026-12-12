import dicomParser from 'dicom-parser';

export interface TagRow {
  tag: string; // dạng hiển thị (gggg,eeee)
  name: string;
  vr: string;
  value: string;
}

// Từ điển tên tag thông dụng (đủ dùng cho viewer; tag lạ sẽ hiện mã).
const TAG_NAMES: Record<string, string> = {
  x00080020: 'Study Date',
  x00080030: 'Study Time',
  x00080050: 'Accession Number',
  x00080060: 'Modality',
  x00080070: 'Manufacturer',
  x00080080: 'Institution Name',
  x00081030: 'Study Description',
  x0008103e: 'Series Description',
  x00081090: 'Manufacturer Model',
  x00100010: 'Patient Name',
  x00100020: 'Patient ID',
  x00100030: 'Patient Birth Date',
  x00100040: 'Patient Sex',
  x00101010: 'Patient Age',
  x0018015: 'Body Part',
  x00180050: 'Slice Thickness',
  x00180060: 'KVP',
  x00181030: 'Protocol Name',
  x00181151: 'X-Ray Tube Current',
  x0020000d: 'Study Instance UID',
  x0020000e: 'Series Instance UID',
  x00200011: 'Series Number',
  x00200013: 'Instance Number',
  x00200032: 'Image Position',
  x00200037: 'Image Orientation',
  x00280002: 'Samples Per Pixel',
  x00280004: 'Photometric Interpretation',
  x00280008: 'Number Of Frames',
  x00280010: 'Rows',
  x00280011: 'Columns',
  x00280030: 'Pixel Spacing',
  x00280100: 'Bits Allocated',
  x00280101: 'Bits Stored',
  x00281050: 'Window Center',
  x00281051: 'Window Width',
  x00281052: 'Rescale Intercept',
  x00281053: 'Rescale Slope',
  x00020010: 'Transfer Syntax UID',
};

function tagToDisplay(tag: string): string {
  // 'x00100010' -> '(0010,0010)'
  const h = tag.replace(/^x/, '').padStart(8, '0');
  return `(${h.slice(0, 4)},${h.slice(4, 8)})`;
}

/** Đọc toàn bộ tag (trừ Pixel Data) của 1 file DICOM để hiển thị bảng tag. */
export async function readAllTags(file: File): Promise<TagRow[]> {
  const buffer = new Uint8Array(await file.arrayBuffer());
  const ds = dicomParser.parseDicom(buffer, { untilTag: 'x7fe00010' });
  const rows: TagRow[] = [];

  for (const tag of Object.keys(ds.elements).sort()) {
    const el = ds.elements[tag];
    let value = '';
    if (el.items) {
      value = `(sequence, ${el.items.length} item)`;
    } else if (el.length === 0) {
      value = '';
    } else if (el.length > 256) {
      value = `(${el.length} bytes)`;
    } else {
      try {
        value = ds.string(tag) ?? '(binary)';
      } catch {
        value = '(binary)';
      }
    }
    rows.push({
      tag: tagToDisplay(tag),
      name: TAG_NAMES[tag] ?? '',
      vr: el.vr ?? '',
      value,
    });
  }
  return rows;
}
