import type { Study } from '@/domain/entities'
import type { StudyDto } from '@/infrastructure/dtos/StudyDto'

export const toStudy = (d: StudyDto): Study => ({
  studyId: d.studyId,
  accessionNumber: d.accessionNumber?.trim() ?? '',
  patientId: d.patientId?.trim() ?? '',
  patientName: d.patientName?.trim() ?? '',
  gender: d.gender?.trim() ?? '',
  age: d.age,
  birthDate: d.birthDate ?? '',
  address: d.address?.trim() ?? '',
  studyDate: d.studyDate ?? '',
  description: d.description?.trim() ?? '',
  modality: d.modality?.trim() ?? '',
  machine: d.machine?.trim() ?? '',
  viewed: d.viewed,
  hasDiagnostic: d.hasDiagnostic,
})
