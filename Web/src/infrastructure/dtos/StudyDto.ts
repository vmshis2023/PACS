/** Khớp PacsViewer.Contracts.Studies.StudyListItem (camelCase). */
export interface StudyDto {
  studyId: number | null
  accessionNumber: string | null
  patientKey: number | null
  patientId: string | null
  patientName: string | null
  gender: string | null
  age: number | null
  birthDate: string | null
  address: string | null
  studyDate: string | null
  description: string | null
  modality: string | null
  machine: string | null
  directory: string | null
  seriesCount: number | null
  imageCount: number | null
  viewed: boolean
  hasDiagnostic: boolean
  createdAt: string | null
}
