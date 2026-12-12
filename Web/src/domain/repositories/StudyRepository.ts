import type { Study, StudyFilter } from '@/domain/entities'

export interface StudyRepository {
  /** Danh sách ca chụp (thủ tục Web_GetStudyList trên DB RIS). */
  list(filter: StudyFilter): Promise<Study[]>
}
