import { AppError } from '@/core/errors/AppError'
import type { PrintTemplateInput, SurveyRegionInput } from '@/domain/entities'
import type { PrintTemplateRepository, SurveyRegionRepository } from '@/domain/repositories/SurveyRepository'

const fail = (m: string): never => {
  throw new AppError(m, 'VALIDATION')
}

/** Dạng đúng: 100x200 hoặc 100x200;300x400 */
export const IMAGE_SIZES = /^\s*\d{1,5}\s*[xX]\s*\d{1,5}\s*(;\s*\d{1,5}\s*[xX]\s*\d{1,5}\s*)*;?\s*$/

export const validatePrintTemplate = (i: PrintTemplateInput) => {
  if (!i.code.trim()) fail('Mã mẫu là bắt buộc')
  if (!i.name.trim()) fail('Tên mẫu là bắt buộc')
  if (i.extraInfo.trim() && !IMAGE_SIZES.test(i.extraInfo)) fail('Mô tả thêm phải có dạng RộngxCao, nhiều ảnh cách nhau dấu ;  ví dụ 100x200;300x400')
}

export class ListPrintTemplatesUseCase {
  private readonly repo: PrintTemplateRepository
  constructor(repo: PrintTemplateRepository) { this.repo = repo }
  execute(filter: Parameters<PrintTemplateRepository['list']>[0]) { return this.repo.list(filter) }
}

export class SavePrintTemplateUseCase {
  private readonly repo: PrintTemplateRepository
  constructor(repo: PrintTemplateRepository) { this.repo = repo }
  async execute(id: number | null, input: PrintTemplateInput): Promise<void> {
    validatePrintTemplate(input)
    if (id === null) await this.repo.create(input)
    else await this.repo.update(id, input)
  }
  import(rows: PrintTemplateInput[]) {
    return this.repo.import(rows)
  }
}

export class DeletePrintTemplateUseCase {
  private readonly repo: PrintTemplateRepository
  constructor(repo: PrintTemplateRepository) { this.repo = repo }
  execute(id: number) { return this.repo.remove(id) }
}

export class ListSurveyRegionsUseCase {
  private readonly repo: SurveyRegionRepository
  constructor(repo: SurveyRegionRepository) { this.repo = repo }
  execute(filter: Parameters<SurveyRegionRepository['list']>[0]) { return this.repo.list(filter) }
  serviceGroups() { return this.repo.serviceGroups() }
}

export class SaveSurveyRegionUseCase {
  private readonly repo: SurveyRegionRepository
  constructor(repo: SurveyRegionRepository) { this.repo = repo }
  async execute(id: number | null, input: SurveyRegionInput): Promise<void> {
    if (!input.code.trim()) fail('Mã vùng khảo sát là bắt buộc')
    if (!input.name.trim()) fail('Tên vùng khảo sát là bắt buộc')
    if (input.templates.filter((t) => t.isDefault).length > 1) fail('Chỉ được một mẫu in mặc định')
    if (id === null) await this.repo.create(input)
    else await this.repo.update(id, input)
  }
  import(rows: Parameters<SurveyRegionRepository['import']>[0]) {
    return this.repo.import(rows)
  }
}

export class DeleteSurveyRegionUseCase {
  private readonly repo: SurveyRegionRepository
  constructor(repo: SurveyRegionRepository) { this.repo = repo }
  execute(id: number) { return this.repo.remove(id) }
}
