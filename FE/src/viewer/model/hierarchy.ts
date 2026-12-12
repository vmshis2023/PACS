import type { ParsedInstance } from '../data/dicomFileParser';
import { t } from './i18n';

export interface SeriesEntry {
  seriesInstanceUID: string;
  studyInstanceUID: string;
  /** Lấy từ DICOM tag của chính series này (không dùng chung cho cả cây). */
  patientName: string;
  patientId: string;
  seriesNumber: number;
  modality: string;
  description: string;
  protocolName: string;
  imageIds: string[];
  /** imageId đại diện để làm thumbnail (ảnh đầu). */
  thumbnailImageId: string;
}

/**
 * Nhãn series dễ đọc: ưu tiên ProtocolName (vd "BRAIN CE + 3D") ghép với mô tả series.
 * Nhiều máy (Canon Aquilion...) ghi mã kernel khó hiểu vào Series Description nên cần protocol.
 */
export function seriesLabel(s: SeriesEntry): string {
  const desc = s.description.trim();
  const proto = s.protocolName.trim();
  if (proto && desc && proto !== desc) return `${proto} · ${desc}`;
  return proto || desc || `Series ${s.seriesNumber}`;
}

export interface StudyEntry {
  studyInstanceUID: string;
  studyDescription: string;
  patientName: string;
  patientId: string;
  series: SeriesEntry[];
}

/** Khoá phân biệt bệnh nhân: ưu tiên PatientID, không có thì dùng tên. */
export const patientKey = (p: { patientId: string; patientName: string }) => p.patientId || p.patientName || '?';

/** Nhãn bệnh nhân hiển thị: "TÊN · ID". */
export function patientLabel(p: { patientId: string; patientName: string }): string {
  const name = p.patientName || t('Không rõ tên');
  return p.patientId ? `${name} · ${p.patientId}` : name;
}

/**
 * Gom instances -> cây Study -> Series, sắp lát theo InstanceNumber, sắp series theo SeriesNumber.
 * Đúng tinh thần viewer thật: DB/metadata chỉ cần đủ để định vị + sắp thứ tự.
 */
export function buildHierarchy(instances: ParsedInstance[]): StudyEntry[] {
  const studyMap = new Map<string, StudyEntry>();
  const seriesMap = new Map<string, SeriesEntry & { _instances: ParsedInstance[] }>();

  for (const inst of instances) {
    let study = studyMap.get(inst.studyInstanceUID);
    if (!study) {
      study = {
        studyInstanceUID: inst.studyInstanceUID,
        studyDescription: inst.studyDescription,
        patientName: inst.patientName,
        patientId: inst.patientId,
        series: [],
      };
      studyMap.set(inst.studyInstanceUID, study);
    }

    let series = seriesMap.get(inst.seriesInstanceUID);
    if (!series) {
      series = {
        seriesInstanceUID: inst.seriesInstanceUID,
        studyInstanceUID: inst.studyInstanceUID,
        patientName: inst.patientName,
        patientId: inst.patientId,
        seriesNumber: inst.seriesNumber,
        modality: inst.modality,
        description: inst.seriesDescription,
        protocolName: inst.protocolName,
        imageIds: [],
        thumbnailImageId: '',
        _instances: [],
      };
      seriesMap.set(inst.seriesInstanceUID, series);
      study.series.push(series);
    }
    series._instances.push(inst);
  }

  for (const series of seriesMap.values()) {
    series._instances.sort((a, b) => a.instanceNumber - b.instanceNumber);
    series.imageIds = series._instances.map((i) => i.imageId);
    // ảnh đầu của series: cố định, không đổi khi nạp -> thumbnail không bị vẽ lại/giật
    series.thumbnailImageId = series.imageIds[0];
  }

  const studies = [...studyMap.values()];
  for (const study of studies) {
    study.series.sort((a, b) => a.seriesNumber - b.seriesNumber);
  }
  // Gom các study cùng bệnh nhân cạnh nhau (theo tên) để panel nhóm theo bệnh nhân.
  studies.sort((a, b) =>
    patientLabel(a).localeCompare(patientLabel(b)) || a.studyInstanceUID.localeCompare(b.studyInstanceUID),
  );
  return studies;
}
