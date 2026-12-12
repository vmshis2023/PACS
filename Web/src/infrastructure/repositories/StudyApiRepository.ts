import type { AxiosInstance } from 'axios'
import type { Study, StudyFilter } from '@/domain/entities'
import type { StudyRepository } from '@/domain/repositories/StudyRepository'
import type { ApiResponse } from '@/infrastructure/dtos/AuthDto'
import type { StudyDto } from '@/infrastructure/dtos/StudyDto'
import { toStudy } from '@/infrastructure/mappers/studyMapper'

/** Ngày gửi dạng yyyy-MM-dd theo giờ địa phương (tránh lệch múi giờ của toISOString). */
const ymd = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export class StudyApiRepository implements StudyRepository {
  private readonly http: AxiosInstance

  constructor(http: AxiosInstance) {
    this.http = http
  }

  async list(filter: StudyFilter): Promise<Study[]> {
    const { data } = await this.http.get<ApiResponse<StudyDto[]>>('/studies', {
      params: {
        fromDate: ymd(filter.fromDate),
        toDate: ymd(filter.toDate),
        patientId: filter.patientId || undefined,
        patientName: filter.patientName || undefined,
        accessionNumber: filter.accessionNumber || undefined,
        modalities: filter.modalities?.length ? filter.modalities : undefined,
      },
      // modalities=DX&modalities=CT (ASP.NET bind mảng theo kiểu lặp khoá)
      paramsSerializer: { indexes: null },
    })
    return data.data.map(toStudy)
  }
}
