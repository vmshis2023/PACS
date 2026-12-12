import type { Study, StudyFilter } from '@/domain/entities'
import type { StudyRepository } from '@/domain/repositories/StudyRepository'

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms))

const SAMPLE: Study[] = [
  { studyId: 1, accessionNumber: 'PX0001', patientId: '260001', patientName: 'NGUYỄN VĂN A', gender: 'Nam', age: 45, birthDate: '01/01/1981', address: 'TP.HCM', studyDate: '05/06/2026', description: 'X-quang ngực thẳng', modality: 'DX', machine: 'DR-01', viewed: true, hasDiagnostic: true },
  { studyId: 2, accessionNumber: 'PX0002', patientId: '260002', patientName: 'TRẦN THỊ B', gender: 'Nữ', age: 32, birthDate: '02/02/1994', address: 'TP.HCM', studyDate: '05/06/2026', description: 'X-quang cột sống thắt lưng', modality: 'DX', machine: 'DR-01', viewed: false, hasDiagnostic: false },
]

export class StudyMockRepository implements StudyRepository {
  async list(filter: StudyFilter): Promise<Study[]> {
    await delay(300)
    const has = (v: string, q?: string) => !q || v.toLowerCase().includes(q.toLowerCase())
    return SAMPLE.filter(
      (s) =>
        has(s.patientId, filter.patientId) &&
        has(s.patientName, filter.patientName) &&
        has(s.accessionNumber, filter.accessionNumber) &&
        (!filter.modalities?.length || filter.modalities.includes(s.modality)),
    )
  }
}
