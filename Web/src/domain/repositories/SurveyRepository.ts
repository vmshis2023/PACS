import type {
  ImportResult, PrintTemplate, PrintTemplateFilter, PrintTemplateInput, ServiceGroup, SurveyRegion, SurveyRegionFilter, SurveyRegionImportRow, SurveyRegionInput,
} from '@/domain/entities'

export interface PrintTemplateRepository {
  list(filter: PrintTemplateFilter): Promise<PrintTemplate[]>
  create(input: PrintTemplateInput): Promise<number>
  update(id: number, input: PrintTemplateInput): Promise<void>
  remove(id: number): Promise<void>
  import(rows: PrintTemplateInput[]): Promise<ImportResult>
}

export interface SurveyRegionRepository {
  list(filter: SurveyRegionFilter): Promise<SurveyRegion[]>
  create(input: SurveyRegionInput): Promise<number>
  update(id: number, input: SurveyRegionInput): Promise<void>
  remove(id: number): Promise<void>
  import(rows: SurveyRegionImportRow[]): Promise<ImportResult>
  serviceGroups(): Promise<ServiceGroup[]>
}
