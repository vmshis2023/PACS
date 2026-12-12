import type { AxiosInstance } from 'axios'
import type { PrintTemplate, PrintTemplateFilter, PrintTemplateInput, ServiceGroup, SurveyRegion, SurveyRegionFilter, SurveyRegionImportRow, SurveyRegionInput, ImportResult } from '@/domain/entities'
import type { PrintTemplateRepository, SurveyRegionRepository } from '@/domain/repositories/SurveyRepository'
import type { ApiResponse } from '@/infrastructure/dtos/AuthDto'

interface PrintTemplateDto { id: number; code: string; name: string; order: number; extraInfo: string | null; imageCount: number; active: boolean }
interface SurveyRegionDto {
  id: number; code: string; name: string; serviceGroupId: number | null; serviceGroupName: string | null; imageSize: string | null; technique: string | null
  description: string | null; conclusion: string | null; recommendation: string | null; hisCode: string | null; allowContinuous: boolean; showConclusion: boolean; order: number; active: boolean
  templates: { printTemplateId: number; isDefault: boolean }[]
}

const toTemplate = (d: PrintTemplateDto): PrintTemplate => ({ ...d, extraInfo: d.extraInfo ?? '' })
const toRegion = (d: SurveyRegionDto): SurveyRegion => ({
  ...d, serviceGroupName: d.serviceGroupName ?? '', imageSize: d.imageSize ?? '', technique: d.technique ?? '', description: d.description ?? '',
  conclusion: d.conclusion ?? '', recommendation: d.recommendation ?? '', hisCode: d.hisCode ?? '',
})
const blank = (s: string) => s.trim() || null

export class PrintTemplateApiRepository implements PrintTemplateRepository {
  private readonly http: AxiosInstance
  constructor(http: AxiosInstance) { this.http = http }

  async list(f: PrintTemplateFilter): Promise<PrintTemplate[]> {
    const { data } = await this.http.get<ApiResponse<PrintTemplateDto[]>>('/catalog/print-templates', { params: { keyword: f.keyword || undefined, active: f.active } })
    return data.data.map(toTemplate)
  }
  async create(i: PrintTemplateInput): Promise<number> {
    const { data } = await this.http.post<ApiResponse<number>>('/catalog/print-templates', { ...i, extraInfo: blank(i.extraInfo) })
    return data.data
  }
  async update(id: number, i: PrintTemplateInput): Promise<void> {
    await this.http.put(`/catalog/print-templates/${id}`, { ...i, extraInfo: blank(i.extraInfo) })
  }
  async remove(id: number): Promise<void> {
    await this.http.delete(`/catalog/print-templates/${id}`)
  }
  async import(rows: PrintTemplateInput[]): Promise<ImportResult> {
    const { data } = await this.http.post<ApiResponse<ImportResult>>('/catalog/print-templates/import', { rows: rows.map((r) => ({ ...r, extraInfo: blank(r.extraInfo) })) })
    return data.data
  }
}

export class SurveyRegionApiRepository implements SurveyRegionRepository {
  private readonly http: AxiosInstance
  constructor(http: AxiosInstance) { this.http = http }

  async list(f: SurveyRegionFilter): Promise<SurveyRegion[]> {
    const { data } = await this.http.get<ApiResponse<SurveyRegionDto[]>>('/catalog/survey-regions', {
      params: { keyword: f.keyword || undefined, serviceGroupId: f.serviceGroupId, printTemplateId: f.printTemplateId, active: f.active },
    })
    return data.data.map(toRegion)
  }
  private body(i: SurveyRegionInput) {
    return { ...i, imageSize: blank(i.imageSize), technique: blank(i.technique), description: blank(i.description), conclusion: blank(i.conclusion), recommendation: blank(i.recommendation), hisCode: blank(i.hisCode) }
  }
  async create(i: SurveyRegionInput): Promise<number> {
    const { data } = await this.http.post<ApiResponse<number>>('/catalog/survey-regions', this.body(i))
    return data.data
  }
  async update(id: number, i: SurveyRegionInput): Promise<void> {
    await this.http.put(`/catalog/survey-regions/${id}`, this.body(i))
  }
  async remove(id: number): Promise<void> {
    await this.http.delete(`/catalog/survey-regions/${id}`)
  }
  async import(rows: SurveyRegionImportRow[]): Promise<ImportResult> {
    const { data } = await this.http.post<ApiResponse<ImportResult>>('/catalog/survey-regions/import', {
      rows: rows.map((r) => ({ ...r, serviceGroupCode: blank(r.serviceGroupCode), imageSize: blank(r.imageSize), technique: blank(r.technique), description: blank(r.description),
        conclusion: blank(r.conclusion), recommendation: blank(r.recommendation), templateCodes: blank(r.templateCodes) })),
    })
    return data.data
  }
  async serviceGroups(): Promise<ServiceGroup[]> {
    const { data } = await this.http.get<ApiResponse<ServiceGroup[]>>('/catalog/service-groups')
    return data.data
  }
}
