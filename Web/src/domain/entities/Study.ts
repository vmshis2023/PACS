/** Một ca chụp (study) trong RIS. */
export interface Study {
  studyId: number | null
  accessionNumber: string
  patientId: string
  patientName: string
  gender: string
  age: number | null
  birthDate: string
  address: string
  /** dd/MM/yyyy */
  studyDate: string
  description: string
  modality: string
  machine: string
  viewed: boolean
  hasDiagnostic: boolean
}

export interface StudyFilter {
  fromDate: Date
  toDate: Date
  patientId?: string
  patientName?: string
  accessionNumber?: string
  /** Chọn nhiều loại thiết bị; rỗng = tất cả. */
  modalities?: string[]
}
