import { AppError } from '@/core/errors/AppError'
import type { Study, StudyFilter } from '@/domain/entities'
import type { StudyRepository } from '@/domain/repositories/StudyRepository'

export class GetStudiesUseCase {
  private readonly repository: StudyRepository

  constructor(repository: StudyRepository) {
    this.repository = repository
  }

  execute(filter: StudyFilter): Promise<Study[]> {
    if (filter.fromDate.getTime() > filter.toDate.getTime())
      throw new AppError('Từ ngày phải nhỏ hơn hoặc bằng đến ngày', 'VALIDATION')
    return this.repository.list(filter)
  }
}
